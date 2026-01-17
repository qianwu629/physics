"""
Redis 缓存服务测试

测试 RedisCache 的各种操作。
"""

import pytest
from services.cache import RedisCache, cache_service, CACHE_TTL


@pytest.fixture
async def redis_cache():
    """Redis 缓存测试夹具"""
    cache = RedisCache()
    try:
        await cache.connect()
        yield cache
    finally:
        # 清理测试数据
        await cache.delete("test_key", "test_hash", "test_list", "test_set")
        await cache.disconnect()


class TestRedisCacheStringOps:
    """字符串操作测试"""

    @pytest.mark.asyncio
    async def test_set_and_get(self, redis_cache):
        """测试设置和获取字符串"""
        await redis_cache.set("test_key", "test_value")
        value = await redis_cache.get("test_key")
        assert value == "test_value"

    @pytest.mark.asyncio
    async def test_set_with_dict(self, redis_cache):
        """测试设置字典"""
        test_dict = {"key1": "value1", "key2": 123}
        await redis_cache.set("test_key", test_dict)
        value = await redis_cache.get("test_key")
        assert value == test_dict

    @pytest.mark.asyncio
    async def test_set_with_list(self, redis_cache):
        """测试设置列表"""
        test_list = [1, 2, 3, "four"]
        await redis_cache.set("test_key", test_list)
        value = await redis_cache.get("test_key")
        assert value == test_list

    @pytest.mark.asyncio
    async def test_set_with_ttl(self, redis_cache):
        """测试设置过期时间"""
        await redis_cache.set("test_key", "test_value", ttl=1)
        value = await redis_cache.get("test_key")
        assert value == "test_value"
        # 注意：这里不等待过期，实际测试需要使用 asyncio.sleep(2)

    @pytest.mark.asyncio
    async def test_get_nonexistent(self, redis_cache):
        """测试获取不存在的键"""
        value = await redis_cache.get("nonexistent_key")
        assert value is None

    @pytest.mark.asyncio
    async def test_delete(self, redis_cache):
        """测试删除键"""
        await redis_cache.set("test_key", "test_value")
        deleted = await redis_cache.delete("test_key")
        assert deleted == 1
        # 验证已删除
        value = await redis_cache.get("test_key")
        assert value is None

    @pytest.mark.asyncio
    async def test_exists(self, redis_cache):
        """测试检查键是否存在"""
        await redis_cache.set("test_key", "test_value")
        exists = await redis_cache.exists("test_key")
        assert exists == 1
        not_exists = await redis_cache.exists("nonexistent_key")
        assert not_exists == 0

    @pytest.mark.asyncio
    async def test_expire(self, redis_cache):
        """测试设置过期时间"""
        await redis_cache.set("test_key", "test_value")
        result = await redis_cache.expire("test_key", 3600)
        assert result is True


class TestRedisCacheHashOps:
    """哈希操作测试"""

    @pytest.mark.asyncio
    async def test_hset_and_hget(self, redis_cache):
        """测试哈希字段设置和获取"""
        await redis_cache.hset("test_hash", "field1", "value1")
        value = await redis_cache.hget("test_hash", "field1")
        assert value == "value1"

    @pytest.mark.asyncio
    async def test_hset_with_dict(self, redis_cache):
        """测试哈希字段设置字典"""
        test_dict = {"nested": "value"}
        await redis_cache.hset("test_hash", "field1", test_dict)
        value = await redis_cache.hget("test_hash", "field1")
        assert value == test_dict

    @pytest.mark.asyncio
    async def test_hgetall(self, redis_cache):
        """测试获取所有哈希字段"""
        await redis_cache.hset("test_hash", "field1", "value1")
        await redis_cache.hset("test_hash", "field2", "value2")
        all_fields = await redis_cache.hgetall("test_hash")
        assert all_fields == {"field1": "value1", "field2": "value2"}

    @pytest.mark.asyncio
    async def test_hdel(self, redis_cache):
        """测试删除哈希字段"""
        await redis_cache.hset("test_hash", "field1", "value1")
        await redis_cache.hset("test_hash", "field2", "value2")
        deleted = await redis_cache.hdel("test_hash", "field1")
        assert deleted == 1
        # 验证已删除
        value = await redis_cache.hget("test_hash", "field1")
        assert value is None


class TestRedisCacheListOps:
    """列表操作测试"""

    @pytest.mark.asyncio
    async def test_lpush_and_rpop(self, redis_cache):
        """测试列表推入和弹出"""
        await redis_cache.lpush("test_list", "item1", "item2", "item3")
        value = await redis_cache.rpop("test_list")
        assert value == "item1"

    @pytest.mark.asyncio
    async def test_lrange(self, redis_cache):
        """测试获取列表范围"""
        await redis_cache.lpush("test_list", 1, 2, 3, 4, 5)
        values = await redis_cache.lrange("test_list", 0, 2)
        assert values == [5, 4, 3]

    @pytest.mark.asyncio
    async def test_llen(self, redis_cache):
        """测试获取列表长度"""
        await redis_cache.lpush("test_list", 1, 2, 3)
        length = await redis_cache.llen("test_list")
        assert length == 3


class TestRedisCacheSetOps:
    """集合操作测试"""

    @pytest.mark.asyncio
    async def test_sadd_and_smembers(self, redis_cache):
        """测试集合添加和获取"""
        await redis_cache.sadd("test_set", "member1", "member2", "member3")
        members = await redis_cache.smembers("test_set")
        assert members == {"member1", "member2", "member3"}


class TestRedisCachePubSub:
    """发布订阅测试"""

    @pytest.mark.asyncio
    async def test_publish(self, redis_cache):
        """测试发布消息"""
        published = await redis_cache.publish("test_channel", {"message": "test"})
        # 没有订阅者时返回 0
        assert published >= 0

    @pytest.mark.asyncio
    async def test_subscribe(self, redis_cache):
        """测试订阅频道"""
        pubsub = await redis_cache.subscribe("test_channel")
        assert pubsub is not None
        await pubsub.close()


class TestCacheServiceSingleton:
    """全局缓存服务实例测试"""

    @pytest.mark.asyncio
    async def test_cache_service_singleton(self):
        """测试全局缓存服务实例"""
        from services.cache import cache_service
        assert cache_service is not None
        assert isinstance(cache_service, RedisCache)


if __name__ == "__main__":
    pytest.main([__file__, "-v", "-s"])
