"""
REST API 请求限流中间件

使用滑动窗口算法实现基于 IP 的请求限流
防止 API 滥用和 DDoS 攻击
"""

from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
from typing import Dict, Optional
import time
import asyncio
from collections import deque
from loguru import logger


class RateLimiter:
    """
    滑动窗口限流器

    使用双端队列实现滑动窗口，跟踪每个 IP 的请求时间戳
    """

    def __init__(
        self,
        requests_per_minute: int = 60,
        requests_per_hour: int = 1000,
        burst_size: int = 10,
    ):
        """
        初始化限流器

        Args:
            requests_per_minute: 每分钟最大请求数
            requests_per_hour: 每小时最大请求数
            burst_size: 突发请求容量（短时间内的最大请求数）
        """
        self.requests_per_minute = requests_per_minute
        self.requests_per_hour = requests_per_hour
        self.burst_size = burst_size

        # 存储: {ip: deque([timestamp1, timestamp2, ...])}
        self.request_history: Dict[str, deque] = {}

        # 清理锁
        self._lock = asyncio.Lock()

        # 清理间隔（秒）
        self._cleanup_interval = 300  # 5 分钟

        # 最后清理时间
        self._last_cleanup = time.time()

    async def is_allowed(self, ip: str) -> tuple[bool, Optional[str]]:
        """
        检查请求是否允许

        Args:
            ip: 客户端 IP 地址

        Returns:
            (是否允许, 拒绝原因)
        """
        current_time = time.time()

        # 定期清理过期数据
        await self._cleanup_expired_data(current_time)

        # 获取或创建该 IP 的请求历史
        if ip not in self.request_history:
            self.request_history[ip] = deque()
            return True, None

        history = self.request_history[ip]

        # 1. 检查突发限制（防止短时间内大量请求）
        # 获取最近 1 秒的请求
        recent_1s = [ts for ts in history if current_time - ts < 1.0]
        if len(recent_1s) >= self.burst_size:
            return False, f"突发请求限制: 每秒最多 {self.burst_size} 个请求"

        # 2. 检查每分钟限制
        # 移除超过 1 分钟的旧记录
        minute_ago = current_time - 60
        while history and history[0] < minute_ago:
            history.popleft()

        if len(history) >= self.requests_per_minute:
            return False, f"每分钟限制: 最多 {self.requests_per_minute} 个请求"

        # 3. 检查每小时限制
        hour_ago = current_time - 3600
        hour_requests = [ts for ts in history if ts > hour_ago]
        if len(hour_requests) >= self.requests_per_hour:
            return False, f"每小时限制: 最多 {self.requests_per_hour} 个请求"

        # 记录本次请求
        history.append(current_time)

        return True, None

    async def _cleanup_expired_data(self, current_time: float):
        """清理过期的请求历史数据"""
        # 距离上次清理超过间隔时间才执行
        if current_time - self._last_cleanup < self._cleanup_interval:
            return

        async with self._lock:
            # 双重检查
            if current_time - self._last_cleanup < self._cleanup_interval:
                return

            hour_ago = current_time - 3600

            # 清理每个 IP 的过期数据
            for ip in list(self.request_history.keys()):
                history = self.request_history[ip]

                # 移除超过 1 小时的记录
                while history and history[0] < hour_ago:
                    history.popleft()

                # 如果队列为空，删除该 IP 的记录
                if not history:
                    del self.request_history[ip]

            self._last_cleanup = current_time

            logger.debug(f"清理过期限流数据完成，当前跟踪 IP 数: {len(self.request_history)}")

    def get_stats(self) -> dict:
        """获取限流统计信息"""
        current_time = time.time()
        total_requests = sum(len(history) for history in self.request_history.values())

        # 计算最近 1 分钟的请求数
        minute_ago = current_time - 60
        recent_minute = sum(
            len([ts for ts in history if ts > minute_ago])
            for history in self.request_history.values()
        )

        return {
            "tracked_ips": len(self.request_history),
            "total_tracked_requests": total_requests,
            "requests_last_minute": recent_minute,
            "requests_per_minute_limit": self.requests_per_minute,
            "requests_per_hour_limit": self.requests_per_hour,
        }


# 全局限流器实例
rate_limiter = RateLimiter(
    requests_per_minute=60,   # 每分钟 60 个请求
    requests_per_hour=1000,   # 每小时 1000 个请求
    burst_size=10,            # 突发 10 个请求
)


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    请求限流中间件

    基于 IP 地址进行限流
    """

    # 白名单路径（不限流）
    WHITELIST_PATHS = {
        "/",
        "/health",
        "/docs",
        "/redoc",
        "/openapi.json",
    }

    # 白名单前缀（不限流）
    WHITELIST_PREFIXES = {
        "/api/v1/ws",  # WebSocket 端点
    }

    async def dispatch(self, request: Request, call_next) -> Response:
        # 跳过 WebSocket 和白名单路径
        if self._should_skip_rate_limit(request):
            return await call_next(request)

        # 获取客户端 IP
        ip = self._get_client_ip(request)

        # 检查是否允许请求
        allowed, reason = await rate_limiter.is_allowed(ip)

        if not allowed:
            logger.warning(f"限流触发: IP={ip}, 原因={reason}, 路径={request.url.path}")

            return JSONResponse(
                status_code=429,
                content={
                    "success": False,
                    "error": "请求过于频繁",
                    "message": reason,
                    "retry_after": 60,  # 建议客户端 60 秒后重试
                },
                headers={
                    "Retry-After": "60",
                    "X-RateLimit-Limit": str(rate_limiter.requests_per_minute),
                    "X-RateLimit-Remaining": "0",
                    "X-RateLimit-Reset": str(int(time.time()) + 60),
                },
            )

        # 添加限流信息到响应头
        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(rate_limiter.requests_per_minute)
        response.headers["X-RateLimit-Remaining"] = str(
            max(0, rate_limiter.requests_per_minute - len(rate_limiter.request_history.get(ip, [])))
        )
        response.headers["X-RateLimit-Reset"] = str(int(time.time()) + 60)

        return response

    def _should_skip_rate_limit(self, request: Request) -> bool:
        """检查是否应该跳过限流"""
        path = request.url.path

        # 检查白名单路径
        if path in self.WHITELIST_PATHS:
            return True

        # 检查白名单前缀
        for prefix in self.WHITELIST_PREFIXES:
            if path.startswith(prefix):
                return True

        return False

    def _get_client_ip(self, request: Request) -> str:
        """获取客户端 IP 地址"""
        # 检查代理头部
        forwarded_for = request.headers.get("X-Forwarded-For")
        if forwarded_for:
            return forwarded_for.split(",")[0].strip()

        real_ip = request.headers.get("X-Real-IP")
        if real_ip:
            return real_ip.strip()

        # 回退到客户端地址
        if request.client:
            return request.client.host

        return "unknown"


# ============================================================================
# 辅助函数
# ============================================================================

def get_rate_limit_stats() -> dict:
    """获取限流统计信息"""
    return rate_limiter.get_stats()


def reset_rate_limit_for_ip(ip: str):
    """重置指定 IP 的限流记录"""
    if ip in rate_limiter.request_history:
        del rate_limiter.request_history[ip]
        logger.info(f"已重置 IP {ip} 的限流记录")


def set_rate_limits(
    requests_per_minute: Optional[int] = None,
    requests_per_hour: Optional[int] = None,
    burst_size: Optional[int] = None,
):
    """动态调整限流参数"""
    if requests_per_minute is not None:
        rate_limiter.requests_per_minute = requests_per_minute
    if requests_per_hour is not None:
        rate_limiter.requests_per_hour = requests_per_hour
    if burst_size is not None:
        rate_limiter.burst_size = burst_size

    logger.info(f"限流参数已调整: minute={requests_per_minute}, hour={requests_per_hour}, burst={burst_size}")
