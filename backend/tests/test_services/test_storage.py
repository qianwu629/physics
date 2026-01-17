"""
MinIO 对象存储服务测试

测试 MinioStorage 的各种操作。
"""

import pytest
from io import BytesIO
from services.storage import MinioStorage, storage_service, MINIO_BUCKET


@pytest.fixture
def minio_storage():
    """MinIO 存储测试夹具"""
    storage = MinioStorage()
    try:
        storage.connect()
        yield storage
    finally:
        # 清理测试对象
        storage.delete_object("test_object.txt", "test_object.json", "test_object.bin")
        storage.disconnect()


class TestMinioStorageObjectOps:
    """对象操作测试"""

    def test_put_and_get_object_bytes(self, minio_storage):
        """测试上传和获取字节对象"""
        data = b"test data for MinIO"
        # 上传
        uploaded = minio_storage.put_object("test_object.txt", data, content_type="text/plain")
        assert uploaded is True
        # 下载
        retrieved = minio_storage.get_object("test_object.txt")
        assert retrieved == data

    def test_put_and_get_object_file(self, minio_storage):
        """测试上传和获取文件对象"""
        data = b'{"test": "json data"}'
        file_obj = BytesIO(data)
        # 上传
        uploaded = minio_storage.put_object("test_object.json", file_obj, content_type="application/json")
        assert uploaded is True
        # 下载
        retrieved = minio_storage.get_object("test_object.json")
        assert retrieved == data

    def test_object_exists(self, minio_storage):
        """测试检查对象是否存在"""
        data = b"test data"
        minio_storage.put_object("test_object.bin", data, content_type="application/octet-stream")
        # 存在的对象
        exists = minio_storage.object_exists("test_object.bin")
        assert exists is True
        # 不存在的对象
        not_exists = minio_storage.object_exists("nonexistent_object")
        assert not_exists is False

    def test_delete_object(self, minio_storage):
        """测试删除对象"""
        data = b"test data to delete"
        minio_storage.put_object("test_delete.txt", data)
        # 删除
        deleted = minio_storage.delete_object("test_delete.txt")
        assert deleted == 1
        # 验证已删除
        exists = minio_storage.object_exists("test_delete.txt")
        assert exists is False

    def test_delete_multiple_objects(self, minio_storage):
        """测试批量删除对象"""
        minio_storage.put_object("obj1.txt", b"data1")
        minio_storage.put_object("obj2.txt", b"data2")
        minio_storage.put_object("obj3.txt", b"data3")
        # 批量删除
        deleted = minio_storage.delete_object("obj1.txt", "obj2.txt", "obj3.txt")
        assert deleted == 3

    def test_list_objects(self, minio_storage):
        """测试列出对象"""
        minio_storage.put_object("test/list/a.txt", b"data1")
        minio_storage.put_object("test/list/b.txt", b"data2")
        minio_storage.put_object("test/list/sub/c.txt", b"data3")
        # 列出所有对象
        all_objects = minio_storage.list_objects("test/list/", recursive=True)
        object_names = [obj["name"] for obj in all_objects]
        assert len(object_names) >= 3
        # 非递归列出
        non_recursive = minio_storage.list_objects("test/list/", recursive=False)
        assert len(non_recursive) >= 2  # a.txt 和 b.txt

    def test_list_objects_with_limit(self, minio_storage):
        """测试限制列出数量"""
        for i in range(10):
            minio_storage.put_object(f"test/limit/obj{i}.txt", f"data{i}".encode())
        # 限制返回 3 个
        objects = minio_storage.list_objects("test/limit/", recursive=True, limit=3)
        assert len(objects) == 3


class TestMinioStoragePresignedUrl:
    """预签名 URL 测试"""

    def test_presigned_get_object(self, minio_storage):
        """测试生成预签名下载 URL"""
        minio_storage.put_object("test_presigned.txt", b"test data")
        url = minio_storage.presigned_get_object("test_presigned.txt", expires=3600)
        assert url is not None
        assert "test_presigned.txt" in url
        assert "X-Amz-Expires=3600" in url or "X-Amz-Credential" in url

    def test_presigned_put_object(self, minio_storage):
        """测试生成预签名上传 URL"""
        url = minio_storage.presigned_put_object("test_upload.txt", expires=3600)
        assert url is not None
        assert "test_upload.txt" in url


class TestMinioStorageBucketOps:
    """存储桶操作测试"""

    def test_get_bucket_policy(self, minio_storage):
        """测试获取存储桶策略"""
        policy = minio_storage.get_bucket_policy()
        # 可能没有策略，返回空字典
        assert policy is not None
        assert isinstance(policy, dict)

    def test_set_bucket_public(self, minio_storage):
        """测试设置存储桶为公共可读"""
        result = minio_storage.set_bucket_public()
        assert result is True
        # 验证策略已设置
        policy = minio_storage.get_bucket_policy()
        assert "Statement" in policy


class TestStorageServiceSingleton:
    """全局存储服务实例测试"""

    def test_storage_service_singleton(self):
        """测试全局存储服务实例"""
        from services.storage import storage_service
        assert storage_service is not None
        assert isinstance(storage_service, MinioStorage)


if __name__ == "__main__":
    pytest.main([__file__, "-v", "-s"])
