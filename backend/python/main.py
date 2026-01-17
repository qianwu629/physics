"""
Physis 3 - Python Physics Engine Service
职责: Chrono 引擎封装、物理仿真计算、提供 HTTP API
"""

import os
import sys
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn

# 添加 Chrono Python 绑定路径
CHRONO_PY_PATH = Path(__file__).parent.parent.parent / "chrono" / "bin" / "pychrono"
if str(CHRONO_PY_PATH) not in sys.path:
    sys.path.insert(0, str(CHRONO_PY_PATH))

# 配置 Chrono 数据路径
os.environ["CHRONO_DATA_DIR"] = os.getenv(
    "CHRONO_DATA_DIR",
    "C:/gitlab/builds/chrono/chrono_install_win64/data/"
)

# 应用配置
class Config:
    """应用配置"""
    HOST: str = os.getenv("PYTHON_ENGINE_HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PYTHON_ENGINE_PORT", "8000"))
    RELOAD: bool = os.getenv("PYTHON_ENGINE_RELOAD", "true").lower() == "true"


# 创建 FastAPI 应用
app = FastAPI(
    title="Physis 3 Physics Engine",
    description="基于 Project Chrono 的物理仿真引擎服务",
    version="1.0.0"
)

# CORS 中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==================== 数据模型 ====================

class SimulationCreateRequest(BaseModel):
    """创建仿真请求"""
    simulation_id: str
    scene_type: str
    params: dict


class SimulationControlRequest(BaseModel):
    """仿真控制请求"""
    action: str  # start, pause, reset, step


class SimulationStateResponse(BaseModel):
    """仿真状态响应"""
    simulation_id: str
    status: str  # created, running, paused, completed
    time: float
    tick: int
    objects: list


# ==================== 仿真存储 ====================

# 内存中的仿真实例存储 (生产环境应使用 Redis)
simulations = {}


# ==================== 路由 ====================

@app.get("/")
async def root():
    """根路径"""
    return {
        "service": "Physis 3 Physics Engine",
        "version": "1.0.0",
        "status": "running"
    }


@app.get("/health")
async def health_check():
    """健康检查"""
    return {"status": "ok"}


@app.post("/api/v1/simulations")
async def create_simulation(request: SimulationCreateRequest):
    """创建仿真"""
    from core.scene_factory import SceneFactory

    try:
        # 创建物理引擎
        engine = SceneFactory.create(request.scene_type, request.params)

        # 存储仿真
        simulations[request.simulation_id] = {
            "engine": engine,
            "status": "created",
            "time": 0.0,
            "tick": 0
        }

        return {
            "simulation_id": request.simulation_id,
            "status": "created",
            "message": "仿真已创建"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"创建仿真失败: {str(e)}")


@app.post("/api/v1/simulations/{simulation_id}/control")
async def control_simulation(simulation_id: str, request: SimulationControlRequest):
    """控制仿真"""
    if simulation_id not in simulations:
        raise HTTPException(status_code=404, detail="仿真不存在")

    sim = simulations[simulation_id]
    engine = sim["engine"]

    if request.action == "start":
        sim["status"] = "running"
    elif request.action == "pause":
        sim["status"] = "paused"
    elif request.action == "reset":
        engine.reset()
        sim["status"] = "created"
        sim["time"] = 0.0
        sim["tick"] = 0
    elif request.action == "step":
        if sim["status"] != "running":
            raise HTTPException(status_code=400, detail="仿真未运行")
        state = engine.step(0.01)
        sim["time"] = state["time"]
        sim["tick"] = state["tick"]
        return state
    else:
        raise HTTPException(status_code=400, detail=f"未知操作: {request.action}")

    return {
        "simulation_id": simulation_id,
        "status": sim["status"],
        "action": request.action
    }


@app.get("/api/v1/simulations/{simulation_id}/state")
async def get_simulation_state(simulation_id: str):
    """获取仿真状态"""
    if simulation_id not in simulations:
        raise HTTPException(status_code=404, detail="仿真不存在")

    sim = simulations[simulation_id]
    engine = sim["engine"]

    state = engine.get_state()
    state["simulation_id"] = simulation_id
    state["status"] = sim["status"]

    return state


@app.delete("/api/v1/simulations/{simulation_id}")
async def delete_simulation(simulation_id: str):
    """删除仿真"""
    if simulation_id not in simulations:
        raise HTTPException(status_code=404, detail="仿真不存在")

    del simulations[simulation_id]

    return {
        "simulation_id": simulation_id,
        "message": "仿真已删除"
    }


# ==================== 启动服务 ====================

def main():
    """启动服务"""
    config = Config()

    print("=" * 60)
    print("🚀 Physis 3 Physics Engine Service")
    print("=" * 60)
    print(f"📡 监听地址: http://{config.HOST}:{config.PORT}")
    print(f"📚 API 文档: http://{config.HOST}:{config.PORT}/docs")
    print(f"🔧 Chrono 路径: {CHRONO_PY_PATH}")
    print(f"💾 数据目录: {os.environ.get('CHRONO_DATA_DIR')}")
    print("=" * 60)

    uvicorn.run(
        "main:app",
        host=config.HOST,
        port=config.PORT,
        reload=config.RELOAD
    )


if __name__ == "__main__":
    main()
