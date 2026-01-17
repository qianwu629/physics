"""
Physis 3 - 主应用入口

FastAPI 应用启动文件
"""

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

print("********** MAIN.PY - IMPORTING WEBSOCKET MODULE **********")
from api.v1 import websocket, scenes, simulations, data, electromagnetic, uniform_acceleration, uniform_motion, projectile_motion, circular_motion, harmonic_motion, collision, pendulum, compound_pendulum, rigid_body_rotation, coupled_pendulum, amplitude_frequency, plane, wave, optics
print("********** MAIN.PY - WEBSOCKET MODULE IMPORTED **********")
from middleware.rate_limit import RateLimitMiddleware
from utils.config import settings
from utils.logging import setup_logging

__version__ = "1.0.0"

# 全局状态管理
class AppState:
    """应用状态"""

    def __init__(self):
        self.active_simulations = {}


app_state = AppState()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # 启动时执行
    setup_logging()

    # 跳过数据库初始化以避免启动卡住
    # # 初始化数据库
    # try:
    #     from database import init_db
    #     await init_db()
    #     print("[OK] MySQL database initialized")
    # except Exception as e:
    #     print(f"[WARN] MySQL database initialization failed: {e}")
    #     print("  Continuing startup, database features may be unavailable")

    # # 初始化 Redis 缓存
    # try:
    #     from services.cache import cache_service
    #     await cache_service.connect()
    # except Exception as e:
    #     print(f"[WARN] Redis cache initialization failed: {e}")
    #     print("  Continuing startup, cache features may be unavailable")

    # # 初始化 MinIO 对象存储
    # try:
    #     from services.storage import storage_service
    #     storage_service.connect()
    # except Exception as e:
    #     print(f"[WARN] MinIO object storage initialization failed: {e}")
    #     print("  Continuing startup, object storage features may be unavailable")

    print("=" * 60)
    print("Physis 3 - 物理仿真器后端服务")
    print(f"Version: {__version__}")
    print(f"Environment: {settings.fastapi_host}:{settings.fastapi_port}")
    print("=" * 60)

    yield

    # 关闭时执行
    print("Shutting down application...")
    # try:
    #     from services.cache import cache_service
    #     await cache_service.disconnect()
    # except Exception as e:
    #     print(f"[WARN] Error closing Redis cache: {e}")

    # try:
    #     from database import close_db
    #     await close_db()
    #     print("[OK] Database connection closed")
    # except Exception as e:
    #     print(f"[WARN] Error closing database connection: {e}")


# 创建 FastAPI 应用
app = FastAPI(
    title="Physis 3 API",
    description="物理仿真器后端服务 API",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# 配置 CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 生产环境需要限制
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 配置请求限流中间件
app.add_middleware(RateLimitMiddleware)

# 注册路由
app.include_router(websocket.router, prefix="/api/v1", tags=["WebSocket"])
app.include_router(scenes.router, prefix="/api/v1", tags=["Scenes"])
app.include_router(simulations.router, prefix="/api/v1", tags=["Simulations"])
app.include_router(data.router, prefix="/api/v1", tags=["Data"])
app.include_router(electromagnetic.router, prefix="/api/v1/electromagnetic", tags=["Electromagnetic"])
app.include_router(uniform_acceleration.router, prefix="/api/v1/uniform-acceleration", tags=["Uniform Acceleration"])
app.include_router(uniform_motion.router, prefix="/api/v1/uniform-motion", tags=["Uniform Motion"])
app.include_router(projectile_motion.router, prefix="/api/v1/projectile-motion", tags=["Projectile Motion"])
app.include_router(circular_motion.router, prefix="/api/v1/circular-motion", tags=["Circular Motion"])
app.include_router(harmonic_motion.router, prefix="/api/v1/harmonic-motion", tags=["Harmonic Motion"])
app.include_router(collision.router, prefix="/api/v1", tags=["Collision"])
app.include_router(pendulum.router, prefix="/api/v1/pendulum", tags=["Pendulum"])
app.include_router(compound_pendulum.router, prefix="/api/v1/compound-pendulum", tags=["Compound Pendulum"])
app.include_router(rigid_body_rotation.router, prefix="/api/v1/rigid-body-rotation", tags=["Rigid Body Rotation"])
app.include_router(coupled_pendulum.router, prefix="/api/v1/coupled-pendulum", tags=["Coupled Pendulum"])
app.include_router(amplitude_frequency.router, prefix="/api/v1/amplitude-frequency", tags=["Amplitude Frequency"])
app.include_router(plane.router, prefix="/api/v1/plane", tags=["Plane"])
app.include_router(wave.router, prefix="/api/v1/wave", tags=["Wave"])
app.include_router(optics.router, prefix="/api/v1/optics", tags=["Optics"])


@app.get("/")
async def root():
    """根路径"""
    return {
        "name": "Physis 3 API",
        "version": "1.0.0",
        "status": "running",
    }


@app.get("/health")
async def health_check():
    """健康检查"""
    return {
        "status": "healthy",
        "active_simulations": len(app_state.active_simulations),
    }


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=settings.fastapi_host,
        port=settings.fastapi_port,
        reload=settings.fastapi_reload,
    )
