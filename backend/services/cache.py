"""
Redis 缓存服务

提供 Redis 缓存操作功能，用于缓存仿真状态、场景数据等。
"""

import json
from typing import Any, Optional, Set, List, Dict
import os
from dotenv import load_dotenv
import redis.asyncio as aioredis
from redis.asyncio.connection import ConnectionPool

# 加载环境变量
load_dotenv()

# Redis 配置
REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", "6379"))
REDIS_PASSWORD = os.getenv("REDIS_PASSWORD", "")
REDIS_DB = int(os.getenv("REDIS_DB", "0"))

# 构建 Redis URL（处理密码为空的情况）
if REDIS_PASSWORD:
    REDIS_URL = os.getenv("REDIS_URL", f"redis://:{REDIS_PASSWORD}@{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB}")
else:
    REDIS_URL = os.getenv("REDIS_URL", f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB}")

# 缓存过期时间（秒）
CACHE_TTL = {
    "simulation_state": 3600,  # 仿真实例状态：1 小时
    "scene_data": 86400,  # 场景数据：24 小时
    "user_session": 7200,  # 用户会话：2 小时
    "preset_config": 604800,  # 预设配置：7 天
}


class RedisCache:
    """Redis 缓存服务类"""

    def __init__(self):
        self._pool: Optional[ConnectionPool] = None
        self._client: Optional[aioredis.Redis] = None

    async def connect(self) -> None:
        """连接 Redis"""
        if self._client is None:
            self._pool = ConnectionPool.from_url(REDIS_URL, decode_responses=True)
            self._client = aioredis.Redis(connection_pool=self._pool)
            await self._client.ping()
            print("[OK] Redis cache service connected")

    async def disconnect(self) -> None:
        """断开 Redis 连接"""
        if self._client:
            await self._client.close()
            if self._pool:
                await self._pool.disconnect()
            self._client = None
            self._pool = None
            print("[OK] Redis cache service disconnected")

    def _get_client(self) -> aioredis.Redis:
        """获取 Redis 客户端"""
        if self._client is None:
            raise RuntimeError("Redis 客户端未初始化，请先调用 connect()")
        return self._client

    # ==================== 字符串操作 ====================

    async def set(
        self,
        key: str,
        value: Any,
        ttl: Optional[int] = None,
    ) -> bool:
        """
        设置缓存值

        Args:
            key: 缓存键
            value: 缓存值（支持 dict, list, str, int, float, bool）
            ttl: 过期时间（秒），None 表示不过期

        Returns:
            是否设置成功
        """
        client = self._get_client()
        try:
            if isinstance(value, (dict, list)):
                value = json.dumps(value, ensure_ascii=False)
            elif not isinstance(value, (str, int, float, bool)):
                value = str(value)

            if ttl:
                await client.setex(key, ttl, value)
            else:
                await client.set(key, value)
            return True
        except Exception as e:
            print(f"[WARN] Redis set 错误: {e}")
            return False

    async def get(self, key: str) -> Optional[Any]:
        """
        获取缓存值

        Args:
            key: 缓存键

        Returns:
            缓存值，不存在返回 None
        """
        client = self._get_client()
        try:
            value = await client.get(key)
            if value is None:
                return None

            # 尝试解析 JSON
            try:
                return json.loads(value)
            except (json.JSONDecodeError, TypeError):
                return value
        except Exception as e:
            print(f"[WARN] Redis get 错误: {e}")
            return None

    async def delete(self, *keys: str) -> int:
        """
        删除缓存

        Args:
            *keys: 要删除的键

        Returns:
            删除的键数量
        """
        client = self._get_client()
        try:
            return await client.delete(*keys)
        except Exception as e:
            print(f"[WARN] Redis delete 错误: {e}")
            return 0

    async def exists(self, *keys: str) -> int:
        """
        检查键是否存在

        Args:
            *keys: 要检查的键

        Returns:
            存在的键数量
        """
        client = self._get_client()
        try:
            return await client.exists(*keys)
        except Exception as e:
            print(f"[WARN] Redis exists 错误: {e}")
            return 0

    async def expire(self, key: str, ttl: int) -> bool:
        """
        设置过期时间

        Args:
            key: 缓存键
            ttl: 过期时间（秒）

        Returns:
            是否设置成功
        """
        client = self._get_client()
        try:
            return await client.expire(key, ttl)
        except Exception as e:
            print(f"[WARN] Redis expire 错误: {e}")
            return False

    # ==================== 哈希操作 ====================

    async def hset(self, name: str, key: str, value: Any) -> bool:
        """设置哈希字段"""
        client = self._get_client()
        try:
            if isinstance(value, (dict, list)):
                value = json.dumps(value, ensure_ascii=False)
            await client.hset(name, key, value)
            return True
        except Exception as e:
            print(f"[WARN] Redis hset 错误: {e}")
            return False

    async def hget(self, name: str, key: str) -> Optional[Any]:
        """获取哈希字段"""
        client = self._get_client()
        try:
            value = await client.hget(name, key)
            if value is None:
                return None

            try:
                return json.loads(value)
            except (json.JSONDecodeError, TypeError):
                return value
        except Exception as e:
            print(f"[WARN] Redis hget 错误: {e}")
            return None

    async def hgetall(self, name: str) -> Dict[str, Any]:
        """获取所有哈希字段"""
        client = self._get_client()
        try:
            value = await client.hgetall(name)
            result = {}
            for k, v in value.items():
                try:
                    result[k] = json.loads(v)
                except (json.JSONDecodeError, TypeError):
                    result[k] = v
            return result
        except Exception as e:
            print(f"[WARN] Redis hgetall 错误: {e}")
            return {}

    async def hdel(self, name: str, *keys: str) -> int:
        """删除哈希字段"""
        client = self._get_client()
        try:
            return await client.hdel(name, *keys)
        except Exception as e:
            print(f"[WARN] Redis hdel 错误: {e}")
            return 0

    # ==================== 列表操作 ====================

    async def lpush(self, name: str, *values: Any) -> int:
        """从左侧推入列表"""
        client = self._get_client()
        try:
            serialized_values = []
            for v in values:
                if isinstance(v, (dict, list)):
                    serialized_values.append(json.dumps(v, ensure_ascii=False))
                else:
                    serialized_values.append(str(v))
            return await client.lpush(name, *serialized_values)
        except Exception as e:
            print(f"[WARN] Redis lpush 错误: {e}")
            return 0

    async def rpop(self, name: str) -> Optional[Any]:
        """从右侧弹出列表元素"""
        client = self._get_client()
        try:
            value = await client.rpop(name)
            if value is None:
                return None

            try:
                return json.loads(value)
            except (json.JSONDecodeError, TypeError):
                return value
        except Exception as e:
            print(f"[WARN] Redis rpop 错误: {e}")
            return None

    async def lrange(self, name: str, start: int = 0, end: int = -1) -> List[Any]:
        """获取列表范围"""
        client = self._get_client()
        try:
            values = await client.lrange(name, start, end)
            result = []
            for v in values:
                try:
                    result.append(json.loads(v))
                except (json.JSONDecodeError, TypeError):
                    result.append(v)
            return result
        except Exception as e:
            print(f"[WARN] Redis lrange 错误: {e}")
            return []

    async def llen(self, name: str) -> int:
        """获取列表长度"""
        client = self._get_client()
        try:
            return await client.llen(name)
        except Exception as e:
            print(f"[WARN] Redis llen 错误: {e}")
            return 0

    # ==================== 集合操作 ====================

    async def sadd(self, name: str, *values: Any) -> int:
        """添加集合元素"""
        client = self._get_client()
        try:
            serialized_values = []
            for v in values:
                if isinstance(v, (dict, list)):
                    serialized_values.append(json.dumps(v, ensure_ascii=False))
                else:
                    serialized_values.append(str(v))
            return await client.sadd(name, *serialized_values)
        except Exception as e:
            print(f"[WARN] Redis sadd 错误: {e}")
            return 0

    async def smembers(self, name: str) -> Set[Any]:
        """获取所有集合元素"""
        client = self._get_client()
        try:
            values = await client.smembers(name)
            result = set()
            for v in values:
                try:
                    result.add(json.loads(v))
                except (json.JSONDecodeError, TypeError):
                    result.add(v)
            return result
        except Exception as e:
            print(f"[WARN] Redis smembers 错误: {e}")
            return set()

    # ==================== 发布订阅 ====================

    async def publish(self, channel: str, message: Any) -> int:
        """发布消息"""
        client = self._get_client()
        try:
            if isinstance(message, (dict, list)):
                message = json.dumps(message, ensure_ascii=False)
            return await client.publish(channel, message)
        except Exception as e:
            print(f"[WARN] Redis publish 错误: {e}")
            return 0

    async def subscribe(self, *channels: str):
        """订阅频道（返回订阅器）"""
        client = self._get_client()
        try:
            return client.pubsub()
        except Exception as e:
            print(f"[WARN] Redis subscribe 错误: {e}")
            return None


# 全局缓存服务实例
cache_service = RedisCache()


async def get_cache() -> RedisCache:
    """获取缓存服务实例（FastAPI 依赖注入）"""
    return cache_service
