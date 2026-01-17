"""
MinIO 对象存储服务

提供 MinIO 对象存储操作功能，用于存储仿真数据、截图、视频等大文件。
"""

import os
from io import BytesIO
from typing import Optional, BinaryIO, List, Dict, Union
from datetime import timedelta
from dotenv import load_dotenv
from minio import Minio
from minio.error import S3Error

# 加载环境变量
load_dotenv()

# MinIO 配置
MINIO_ENDPOINT = os.getenv("MINIO_ENDPOINT", "localhost:9000")
MINIO_ACCESS_KEY = os.getenv("MINIO_ACCESS_KEY", "minioadmin")
MINIO_SECRET_KEY = os.getenv("MINIO_SECRET_KEY", "minioadmin")
MINIO_BUCKET = os.getenv("MINIO_BUCKET", "physis3-data")
MINIO_SECURE = os.getenv("MINIO_SECURE", "False").lower() == "true"

# URL 过期时间（秒）
PRESIGNED_URL_EXPIRY = 7 * 24 * 60 * 60  # 7 天


class MinioStorage:
    """MinIO 对象存储服务类"""

    def __init__(self):
        self._client: Optional[Minio] = None
        self._bucket = MINIO_BUCKET

    def connect(self) -> None:
        """连接 MinIO"""
        if self._client is None:
            self._client = Minio(
                MINIO_ENDPOINT,
                access_key=MINIO_ACCESS_KEY,
                secret_key=MINIO_SECRET_KEY,
                secure=MINIO_SECURE,
            )
            # 检查连接是否正常
            try:
                self._client.list_buckets()
            except S3Error as e:
                print(f"[WARN] MinIO 连接失败: {e}")
                raise

            # 确保存储桶存在
            self._ensure_bucket()
            print(f"[OK] MinIO 对象存储服务已连接 (bucket: {self._bucket})")

    def _ensure_bucket(self) -> None:
        """确保存储桶存在"""
        if self._client is None:
            raise RuntimeError("MinIO 客户端未初始化")

        try:
            if not self._client.bucket_exists(self._bucket):
                self._client.make_bucket(self._bucket)
                print(f"[OK] MinIO 存储桶 '{self._bucket}' 已创建")
        except S3Error as e:
            print(f"[WARN] MinIO 存储桶操作失败: {e}")
            raise

    def disconnect(self) -> None:
        """断开 MinIO 连接（MinIO 客户端无需显式关闭）"""
        self._client = None
        print("[OK] MinIO 对象存储服务已断开")

    def _get_client(self) -> Minio:
        """获取 MinIO 客户端"""
        if self._client is None:
            raise RuntimeError("MinIO 客户端未初始化，请先调用 connect()")
        return self._client

    # ==================== 对象操作 ====================

    def put_object(
        self,
        object_name: str,
        data: Union[bytes, BinaryIO],
        length: Optional[int] = None,
        content_type: str = "application/octet-stream",
    ) -> bool:
        """
        上传对象

        Args:
            object_name: 对象名称（键）
            data: 对象数据（bytes 或文件对象）
            length: 数据长度（bytes）
            content_type: MIME 类型

        Returns:
            是否上传成功
        """
        client = self._get_client()
        try:
            if isinstance(data, bytes):
                length = len(data)
                data = BytesIO(data)

            if length is None:
                # 对于 BytesIO 或其他文件对象，尝试获取长度
                if hasattr(data, 'getvalue'):
                    length = len(data.getvalue())
                elif hasattr(data, 'seek') and hasattr(data, 'tell'):
                    data.seek(0, 2)  # 移到末尾
                    length = data.tell()
                    data.seek(0)  # 移回开头
                else:
                    raise ValueError("无法确定数据长度，请提供 length 参数")

            client.put_object(
                self._bucket,
                object_name,
                data,
                length=length,
                content_type=content_type,
            )
            return True
        except S3Error as e:
            print(f"[WARN] MinIO put_object 错误: {e}")
            return False
        except Exception as e:
            print(f"[WARN] MinIO put_object 未知错误: {e}")
            return False

    def get_object(self, object_name: str) -> Optional[bytes]:
        """
        获取对象

        Args:
            object_name: 对象名称（键）

        Returns:
            对象数据，不存在返回 None
        """
        client = self._get_client()
        try:
            response = client.get_object(self._bucket, object_name)
            data = response.read()
            response.close()
            response.release_conn()
            return data
        except S3Error as e:
            if e.code == "NoSuchKey":
                return None
            print(f"[WARN] MinIO get_object 错误: {e}")
            return None

    def delete_object(self, *object_names: str) -> int:
        """
        删除对象

        Args:
            *object_names: 要删除的对象名称

        Returns:
            删除的对象数量
        """
        client = self._get_client()
        try:
            errors = client.remove_objects(self._bucket, object_names)
            count = sum(1 for _ in errors)
            return len(object_names) - count
        except S3Error as e:
            print(f"[WARN] MinIO delete_object 错误: {e}")
            return 0

    def object_exists(self, object_name: str) -> bool:
        """
        检查对象是否存在

        Args:
            object_name: 对象名称（键）

        Returns:
            对象是否存在
        """
        client = self._get_client()
        try:
            client.stat_object(self._bucket, object_name)
            return True
        except S3Error as e:
            if e.code == "NoSuchKey":
                return False
            print(f"[WARN] MinIO object_exists 错误: {e}")
            return False

    def list_objects(
        self,
        prefix: str = "",
        recursive: bool = False,
        limit: Optional[int] = None,
    ) -> List[Dict]:
        """
        列出对象

        Args:
            prefix: 对象名称前缀
            recursive: 是否递归列出子目录
            limit: 最多返回的对象数量

        Returns:
            对象列表（每个对象包含 name, size, last_modified）
        """
        client = self._get_client()
        try:
            objects = client.list_objects(
                self._bucket,
                prefix=prefix,
                recursive=recursive,
            )
            result = []
            for obj in objects:
                result.append({
                    "name": obj.object_name,
                    "size": obj.size,
                    "last_modified": obj.last_modified,
                })
                if limit and len(result) >= limit:
                    break
            return result
        except S3Error as e:
            print(f"[WARN] MinIO list_objects 错误: {e}")
            return []

    # ==================== 预签名 URL ====================

    def presigned_get_object(
        self,
        object_name: str,
        expires: int = PRESIGNED_URL_EXPIRY,
    ) -> Optional[str]:
        """
        生成预签名下载 URL

        Args:
            object_name: 对象名称（键）
            expires: URL 过期时间（秒）

        Returns:
            预签名 URL，失败返回 None
        """
        client = self._get_client()
        try:
            url = client.presigned_get_object(
                self._bucket,
                object_name,
                expires=timedelta(seconds=expires),
            )
            return url
        except S3Error as e:
            print(f"[WARN] MinIO presigned_get_object 错误: {e}")
            return None

    def presigned_put_object(
        self,
        object_name: str,
        expires: int = PRESIGNED_URL_EXPIRY,
    ) -> Optional[str]:
        """
        生成预签名上传 URL

        Args:
            object_name: 对象名称（键）
            expires: URL 过期时间（秒）

        Returns:
            预签名 URL，失败返回 None
        """
        client = self._get_client()
        try:
            url = client.presigned_put_object(
                self._bucket,
                object_name,
                expires=timedelta(seconds=expires),
            )
            return url
        except S3Error as e:
            print(f"[WARN] MinIO presigned_put_object 错误: {e}")
            return None

    # ==================== 存储桶操作 ====================

    def get_bucket_policy(self) -> Optional[dict]:
        """获取存储桶策略"""
        client = self._get_client()
        try:
            policy = client.get_bucket_policy(self._bucket)
            return policy
        except S3Error as e:
            if e.code == "NoSuchBucketPolicy":
                return {}
            print(f"[WARN] MinIO get_bucket_policy 错误: {e}")
            return None

    def set_bucket_public(self) -> bool:
        """设置存储桶为公共可读"""
        client = self._get_client()
        try:
            policy = {
                "Version": "2012-10-17",
                "Statement": [
                    {
                        "Effect": "Allow",
                        "Principal": {"AWS": "*"},
                        "Action": ["s3:GetObject"],
                        "Resource": [f"arn:aws:s3:::{self._bucket}/*"],
                    }
                ],
            }
            import json
            client.set_bucket_policy(self._bucket, json.dumps(policy))
            return True
        except S3Error as e:
            print(f"[WARN] MinIO set_bucket_public 错误: {e}")
            return False


# 全局存储服务实例
storage_service = MinioStorage()


def get_storage() -> MinioStorage:
    """获取存储服务实例（FastAPI 依赖注入）"""
    return storage_service
