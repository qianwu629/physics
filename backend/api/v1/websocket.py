"""
WebSocket 端点

处理前端 WebSocket 连接和消息

支持消息压缩以减少网络带宽使用
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status
from typing import Dict, Set, Optional
import json
import time
import asyncio
import math
import random

# MODULE MARKER: This print confirms this websocket.py file is being loaded
print("********** WEBSOCKET.PY MODULE LOADED - VERSION 2025-01-10 08:45 **********")
# Also write to a file to be absolutely sure
with open("D:/cty/my_code/physis3/backend/MODULE_LOADED.txt", "w") as f:
    f.write(f"WEBSOCKET.PY LOADED AT: {time.time()}\n")

from schemas import (
    WebSocketMessage,
    MessageType,
    ErrorPayload,
    StateUpdatePayload,
    BodyState,
    create_error_response,
    create_websocket_message,
    create_error_message,
    create_info_message,
    create_scene_loaded_message,
)
# 向后兼容别名
ClientMessage = WebSocketMessage
ServerMessage = WebSocketMessage
ObjectState = BodyState
from utils.logging import logger
from utils.compression import get_compressor, CompressionConfig

router = APIRouter()


class WebSocketManager:
    """WebSocket 连接管理器（支持消息压缩）"""

    def __init__(self, compression_config: Optional[CompressionConfig] = None):
        """
        初始化 WebSocket 管理器

        Args:
            compression_config: 压缩配置，默认启用 gzip 压缩
        """
        # 客户端 ID -> WebSocket
        self.active_connections: Dict[str, WebSocket] = {}
        # 仿真 ID -> 订阅的客户端 ID 集合
        self.simulation_subscribers: Dict[str, Set[str]] = {}
        # 消息压缩器
        self.compressor = get_compressor()
        if compression_config:
            from utils.compression import set_compressor_config
            set_compressor_config(compression_config)
            logger.info(f"WebSocket 压缩已启用: {compression_config.method}")

    async def connect(self, websocket: WebSocket, client_id: str):
        """建立连接"""
        await websocket.accept()
        self.active_connections[client_id] = websocket
        logger.info(f"WebSocket 连接建立: {client_id}")

    def disconnect(self, client_id: str):
        """断开连接"""
        if client_id in self.active_connections:
            del self.active_connections[client_id]
            # 取消订阅
            for sim_id, subscribers in self.simulation_subscribers.items():
                subscribers.discard(client_id)
            logger.info(f"WebSocket 连接断开: {client_id}")

    async def send_personal_message(self, message: dict, client_id: str, compress: Optional[bool] = None):
        """
        发送个人消息

        Args:
            message: 消息内容（字典）
            client_id: 客户端 ID
            compress: 是否压缩，None 表示使用默认配置（默认不压缩，因为前端不支持解压）
        """
        if client_id not in self.active_connections:
            return

        websocket = self.active_connections[client_id]

        # 判断是否需要压缩（默认不压缩，因为前端不支持解压）
        should_compress = compress if compress is not None else False

        if should_compress:
            # 使用压缩器
            compressed_msg = self.compressor.compress_dict(message)
            await websocket.send_json(compressed_msg)
        else:
            # 不压缩，直接发送
            await websocket.send_json(message)

    async def broadcast(self, message: dict, compress: Optional[bool] = None):
        """
        广播消息

        Args:
            message: 消息内容
            compress: 是否压缩，None 表示使用默认配置
        """
        for client_id in self.active_connections.keys():
            await self.send_personal_message(message, client_id, compress)

    async def send_to_subscribers(self, simulation_id: str, message: dict, compress: Optional[bool] = None):
        """
        发送消息给仿真订阅者

        Args:
            simulation_id: 仿真 ID
            message: 消息内容
            compress: 是否压缩，None 表示使用默认配置
        """
        if simulation_id in self.simulation_subscribers:
            for client_id in self.simulation_subscribers[simulation_id]:
                await self.send_personal_message(message, client_id, compress)

    def get_compression_stats(self) -> dict:
        """获取压缩统计信息"""
        return self.compressor.get_stats()

    def subscribe(self, client_id: str, simulation_id: str):
        """订阅仿真"""
        if simulation_id not in self.simulation_subscribers:
            self.simulation_subscribers[simulation_id] = set()
        self.simulation_subscribers[simulation_id].add(client_id)
        logger.info(f"客户端 {client_id} 订阅仿真 {simulation_id}")

    def unsubscribe(self, client_id: str, simulation_id: str):
        """取消订阅"""
        if simulation_id in self.simulation_subscribers:
            self.simulation_subscribers[simulation_id].discard(client_id)


# 全局 WebSocket 管理器
manager = WebSocketManager()

# 模拟仿真任务控制
simulation_tasks: Dict[str, asyncio.Task] = {}

SCENE_TYPE_MAP = {
    'uniform_motion_basic': ('uniform_motion', 'uniform'),
    'uniform_acceleration_basic': ('uniform_acceleration', 'uniform_acceleration'),
    'projectile_motion_basic': ('projectile_motion', 'projectile'),
    'circular_motion_basic': ('circular_motion', 'circular'),
    'harmonic_motion_basic': ('harmonic_motion', 'harmonic'),
    'em_scene_lorentz': ('electromagnetic', 'electromagnetic'),
}

simulation_running: Dict[str, bool] = {}

# 初始对象状态 (与前端一致)
mock_objects = [
    {"id": 'cube-01', "pos": [0, 0.5, 0], "rot": [0, 0, 0, 1], "color": '#38bdf8'},
    {"id": 'sphere-02', "pos": [2, 1, -1], "rot": [0, 0, 0, 1], "color": '#f472b6'},
    {"id": 'box-03', "pos": [-2, 0.5, 1], "rot": [0, 0.2, 0, 1], "color": '#a78bfa'},
]

async def mock_simulation_loop(simulation_id: str):
    """模拟物理仿真循环"""
    logger.info(f"仿真循环启动: {simulation_id}")
    tick = 0
    start_time = time.time()

    try:
        while simulation_running.get(simulation_id, False):
            current_time = time.time() - start_time
            tick += 1

            # 更新对象位置 (简单的简谐运动)
            bodies_dict = {}
            for obj in mock_objects:
                new_pos = list(obj["pos"])
                new_rot = list(obj["rot"])
                new_vel = [0, 0, 0]  # 默认速度

                # 让每个物体动起来
                if obj["id"] == 'cube-01':
                    new_pos[1] = 0.5 + math.sin(current_time * 2) * 0.5
                    new_rot[1] = math.sin(current_time) * 0.5
                    new_vel = [0, math.cos(current_time * 2), 0]  # 计算速度
                elif obj["id"] == 'sphere-02':
                    new_pos[0] = 2 + math.cos(current_time) * 0.5
                    new_pos[2] = -1 + math.sin(current_time) * 0.5
                    new_vel = [-math.sin(current_time) * 0.5, 0, math.cos(current_time) * 0.5]
                elif obj["id"] == 'box-03':
                    new_rot[2] = current_time * 0.5

                bodies_dict[obj["id"]] = BodyState(
                    position=tuple(new_pos),
                    velocity=tuple(new_vel),
                    rotation=tuple(new_rot) if new_rot else None
                )

            # 发送状态更新
            from schemas import create_state_message
            state_msg = create_state_message(
                simulation_id=simulation_id,
                time=current_time,
                bodies=bodies_dict
            )

            # 广播给所有连接的客户端 (简单起见)
            await manager.broadcast(state_msg)

            # 60 FPS
            await asyncio.sleep(1/60)

    except Exception as e:
        logger.error(f"仿真循环异常: {e}")
    finally:
        logger.info(f"仿真循环结束: {simulation_id}")


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket 端点"""
    client_id = f"client_{time.time_ns()}"

    # CONNECTION MARKER
    with open("D:/cty/my_code/physis3/backend/WS_CONNECTION.txt", "a") as f:
        f.write(f"WS CONNECTED: client_id={client_id} at {time.time()}\n")

    await manager.connect(websocket, client_id)

    try:
        while True:
            # 接收消息
            data = await websocket.receive_text()

            # MESSAGE RECEIVED MARKER
            with open("D:/cty/my_code/physis3/backend/WS_MESSAGE_RECEIVED.txt", "a") as f:
                f.write(f"WS RECEIVED: client_id={client_id}, data={data[:200]} at {time.time()}\n")

            try:
                # 解析消息
                msg_dict = json.loads(data)

                # 处理消息 - 直接传递字典
                await handle_message(client_id, msg_dict)

            except Exception as e:
                logger.error(f"消息处理错误: {e}")
                error_msg = create_error_message(
                    code="MESSAGE_PARSE_ERROR",
                    message=str(e)
                )
                await manager.send_personal_message(error_msg, client_id)

    except WebSocketDisconnect:
        manager.disconnect(client_id)
    except Exception as e:
        logger.error(f"WebSocket 错误: {e}")
        manager.disconnect(client_id)


async def handle_message(client_id: str, msg_dict: dict):
    """处理客户端消息"""

    # FUNCTION MARKER: This print confirms handle_message is being called
    print(f"********** HANDLE_MESSAGE CALLED - msg_type={msg_dict.get('type')} **********")
    # Also write to a file
    with open("D:/cty/my_code/physis3/backend/HANDLE_MESSAGE_CALLED.txt", "a") as f:
        f.write(f"HANDLE_MESSAGE CALLED: type={msg_dict.get('type')} at {time.time()}\n")

    msg_type = msg_dict.get("type")
    payload = msg_dict.get("payload", {})

    if msg_type == "PING":
        # 心跳响应
        pong_msg = create_info_message("PONG")
        await manager.send_personal_message(pong_msg, client_id)

    elif msg_type == "CMD_SUBSCRIBE":
        # 订阅仿真
        sim_id = payload.get("simulation_id")
        if sim_id:
            manager.subscribe(client_id, sim_id)

    elif msg_type == "CMD_ADD_OBJECT":
        # 添加物体到仿真
        logger.info(f"========== [VERY EARLY DEBUG] CMD_ADD_OBJECT message received ==========")
        scene_id = payload.get("simulation_id") or "default_sim"
        object_type = payload.get("object_type", "sphere")
        mass = payload.get("mass", 1.0)
        position = payload.get("position", [0, 2, 0])
        velocity = payload.get("velocity", [0, 0, 0])
        radius = payload.get("radius")
        size = payload.get("size")
        height = payload.get("height")

        # 详细调试信息
        logger.info(f"========== [DEBUG] CMD_ADD_OBJECT received: scene_id={scene_id}, type={object_type}, radius={radius}, height={height} ==========")
        print(f"========== DEBUG CMD_ADD_OBJECT ==========")
        print(f"scene_id: {scene_id}")
        print(f"object_type: {object_type}")
        print(f"mass: {mass}")
        print(f"position: {position}")
        print(f"velocity: {velocity}")
        print(f"radius: {radius} (type: {type(radius)})")
        print(f"size: {size} (type: {type(size)})")
        print(f"height: {height} (type: {type(height)})")
        print(f"=========================================")

        logger.info(f"添加物体: scene_id={scene_id}, type={object_type}, mass={mass}")
        
        # 根据场景类型添加物体 - 使用 SCENE_TYPE_MAP 确定场景类型
        scene_type_info = None
        for prefix, info in SCENE_TYPE_MAP.items():
            if scene_id.startswith(prefix.replace('_basic', '').replace('_scene_', '')):
                scene_type_info = info
                break
        
        # 如果没有匹配，使用默认的匀速直线运动
        if not scene_type_info:
            scene_type_info = ('uniform_motion', 'uniform')
        
        module_name = scene_type_info[0]
        
        try:
            # 根据场景类型调用相应的添加物体函数
            if module_name == "uniform_motion":
                from api.v1.uniform_motion import add_object_to_uniform_scene
                body_id = await add_object_to_uniform_scene(
                    scene_id=scene_id,
                    object_type=object_type,
                    mass=mass,
                    position=position,
                    velocity=velocity,
                    radius=radius,
                    size=size,
                    height=height,
                )
            elif module_name == "projectile_motion":
                from api.v1.projectile_motion import add_object_to_projectile_scene
                body_id = await add_object_to_projectile_scene(
                    scene_id=scene_id,
                    object_type=object_type,
                    mass=mass,
                    position=position,
                    velocity=velocity,
                    radius=radius,
                    size=size,
                    height=height,
                )
            else:
                # 其他场景类型暂时使用匀速直线运动的实现
                from api.v1.uniform_motion import add_object_to_uniform_scene
                body_id = await add_object_to_uniform_scene(
                    scene_id=scene_id,
                    object_type=object_type,
                    mass=mass,
                    position=position,
                    velocity=velocity,
                    radius=radius,
                    size=size,
                    height=height,
                )
            
            if body_id:
                info_msg = create_info_message(
                    message=f"物体已添加: {body_id}",
                    level="success"
                )
                await manager.send_personal_message(info_msg, client_id)

                # 立即发送 STATE_UPDATE 消息以更新前端物体列表（支持所有场景类型）
                logger.info(f"[DEBUG] 准备获取场景状态: scene_id={scene_id}, module_name={module_name}")
                try:
                    # 根据场景类型获取场景状态
                    scene_info = None
                    if module_name == "projectile_motion":
                        from api.v1.projectile_motion import get_scene
                        scene_info = await get_scene(scene_id)
                    elif module_name == "uniform_motion":
                        from api.v1.uniform_motion import get_scene
                        scene_info = await get_scene(scene_id)
                        logger.info(f"[DEBUG] uniform_motion get_scene 返回: {scene_info is not None}")
                    elif module_name == "uniform_acceleration":
                        from api.v1.uniform_acceleration import get_scene
                        scene_info = await get_scene(scene_id)
                    elif module_name == "circular_motion":
                        from api.v1.circular_motion import get_scene
                        scene_info = await get_scene(scene_id)
                    elif module_name == "harmonic_motion":
                        from api.v1.harmonic_motion import get_scene
                        scene_info = await get_scene(scene_id)
                    elif module_name == "electromagnetic":
                        from api.v1.electromagnetic import get_scene
                        scene_info = await get_scene(scene_id)

                    logger.info(f"[DEBUG] scene_info 结果: {scene_info is not None if scene_info else 'None'}")

                    # 如果成功获取场景信息，发送 STATE_UPDATE
                    if scene_info and scene_info.get('bodies'):
                        bodies_dict = {}
                        for obj_id, obj_data in scene_info.get('bodies', {}).items():
                            bodies_dict[obj_id] = BodyState(
                                position=tuple(obj_data.get('position', [0, 0, 0])),
                                velocity=tuple(obj_data.get('velocity', [0, 0, 0])),
                                rotation=tuple(obj_data.get('rotation', [0, 0, 0, 1])) if obj_data.get('rotation') else None
                            )

                        # 发送 STATE_UPDATE
                        from schemas import create_state_message
                        state_msg = create_state_message(
                            simulation_id=scene_id,
                            time=scene_info.get('time', 0.0),
                            bodies=bodies_dict
                        )
                        await manager.send_personal_message(state_msg, client_id)
                        logger.info(f"发送状态更新: 物体数 {len(bodies_dict)}")
                except Exception as state_error:
                    logger.warning(f"发送状态更新失败: {state_error}")
            else:
                error_msg = create_error_message(
                    code="SCENE_NOT_FOUND",
                    message=f"场景 {scene_id} 不存在或未启动"
                )
                await manager.send_personal_message(error_msg, client_id)
        except Exception as e:
            logger.error(f"添加物体失败: {e}")
            error_msg = create_error_message(
                code="ADD_OBJECT_ERROR",
                message=f"添加物体失败: {str(e)}"
            )
            await manager.send_personal_message(error_msg, client_id)

    elif msg_type == "CMD_REMOVE_OBJECT":
        # 从仿真中删除物体
        scene_id = payload.get("simulation_id") or "default_sim"
        object_id = payload.get("object_id")

        logger.info(f"删除物体: scene_id={scene_id}, object_id={object_id}")

        try:
            from api.v1.uniform_motion import remove_object_from_uniform_scene
            success = await remove_object_from_uniform_scene(
                scene_id=scene_id,
                object_id=object_id,
            )

            if success:
                info_msg = create_info_message(
                    message=f"物体已删除: {object_id}",
                    level="success"
                )
                await manager.send_personal_message(info_msg, client_id)
            else:
                error_msg = create_error_message(
                    code="OBJECT_NOT_FOUND",
                    message=f"物体 {object_id} 不存在或场景 {scene_id} 未启动"
                )
                await manager.send_personal_message(error_msg, client_id)
        except Exception as e:
            logger.error(f"删除物体失败: {e}")
            error_msg = create_error_message(
                code="REMOVE_OBJECT_ERROR",
                message=f"删除物体失败: {str(e)}"
            )
            await manager.send_personal_message(error_msg, client_id)

    elif msg_type == "CMD_CLEAR_OBJECTS":
        # 清除仿真中的所有物体
        scene_id = payload.get("simulation_id") or "default_sim"

        logger.info(f"清除所有物体: scene_id={scene_id}")

        try:
            from api.v1.uniform_motion import clear_objects_from_uniform_scene
            count = await clear_objects_from_uniform_scene(
                scene_id=scene_id,
            )

            info_msg = create_info_message(
                message=f"已清除 {count} 个物体",
                level="success"
            )
            await manager.send_personal_message(info_msg, client_id)
        except Exception as e:
            logger.error(f"清除物体失败: {e}")
            error_msg = create_error_message(
                code="CLEAR_OBJECTS_ERROR",
                message=f"清除物体失败: {str(e)}"
            )
            await manager.send_personal_message(error_msg, client_id)

    elif msg_type == "CMD_START":
        # 启动仿真 - 根据 scene_id 识别场景类型
        sim_id = payload.get("simulation_id") or "default_sim"
        scene_id = payload.get("scene_id", "")

        logger.info(f"启动仿真: sim_id={sim_id}, scene_id={scene_id}")

        # 根据 scene_id 查找场景类型
        scene_type_info = SCENE_TYPE_MAP.get(scene_id)

        if scene_type_info:
            module_name, _ = scene_type_info

            try:
                # 根据场景类型调用对应的模块
                if module_name == "uniform_motion":
                    from api.v1.uniform_motion import start_uniform_motion_simulation
                    await start_uniform_motion_simulation(scene_id, manager)
                elif module_name == "uniform_acceleration":
                    from api.v1.uniform_acceleration import start_uniform_acceleration_simulation
                    await start_uniform_acceleration_simulation(scene_id, manager)
                elif module_name == "projectile_motion":
                    from api.v1.projectile_motion import start_projectile_motion_simulation
                    await start_projectile_motion_simulation(scene_id, manager)
                elif module_name == "circular_motion":
                    from api.v1.circular_motion import start_circular_motion_simulation
                    await start_circular_motion_simulation(scene_id, manager)
                elif module_name == "harmonic_motion":
                    from api.v1.harmonic_motion import start_harmonic_motion_simulation
                    await start_harmonic_motion_simulation(scene_id, manager)
                elif module_name == "electromagnetic":
                    from api.v1.electromagnetic import start_electromagnetic_simulation
                    await start_electromagnetic_simulation(scene_id, manager)

                logger.info(f"场景 {scene_id} 启动成功")

                # 订阅客户端到场景，以便接收 STATE_UPDATE 消息
                manager.subscribe(client_id, scene_id)
                logger.info(f"客户端 {client_id} 已订阅场景 {scene_id}")

                # 发送 SCENE_LOADED 消息，通知前端更新 simulation_id
                scene_loaded_msg = create_scene_loaded_message(
                    simulation_id=scene_id,
                    scene_id=payload.get("scene_id", scene_id),
                    scene_name="",  # 添加必需参数
                    config={}  # 添加必需参数
                )
                await manager.send_personal_message(scene_loaded_msg, client_id)

            except Exception as e:
                logger.error(f"启动场景 {scene_id} 失败: {e}")
                error_msg = create_error_message(
                    code="SCENE_START_ERROR",
                    message=f"Failed to start scene {scene_id}: {str(e)}"
                )
                await manager.send_personal_message(error_msg, client_id)
        else:
            # 未找到场景，使用默认 mock 仿真
            logger.warning(f"未找到场景 {scene_id}，使用默认 mock 仿真")
            if not simulation_running.get(sim_id, False):
                simulation_running[sim_id] = True
                simulation_tasks[sim_id] = asyncio.create_task(mock_simulation_loop(sim_id))

    elif msg_type == "CMD_PAUSE":
        # 暂停仿真 - 支持电磁场、匀变速直线运动、抛体运动和圆周运动场景
        sim_id = payload.get("simulation_id") if payload.get("simulation_id") else "default_sim"
        logger.info(f"暂停仿真: {sim_id}")

        if sim_id.startswith("em_scene_"):
            # 导入电磁场模块并暂停
            from api.v1.electromagnetic import pause_electromagnetic_simulation
            try:
                await pause_electromagnetic_simulation(sim_id)
            except Exception as e:
                logger.error(f"暂停电磁场仿真失败: {e}")
        elif sim_id.startswith("ua_scene_"):
            # 导入匀变速直线运动模块并暂停
            from api.v1.uniform_acceleration import pause_uniform_acceleration_simulation
            try:
                await pause_uniform_acceleration_simulation(sim_id)
            except Exception as e:
                logger.error(f"暂停匀变速直线运动仿真失败: {e}")
        elif sim_id.startswith("pm_scene_"):
            # 导入抛体运动模块并暂停
            from api.v1.projectile_motion import pause_projectile_motion_simulation
            try:
                pause_projectile_motion_simulation(sim_id)
            except Exception as e:
                logger.error(f"暂停抛体运动仿真失败: {e}")
        elif sim_id.startswith("cm_scene_"):
            # 导入圆周运动模块并暂停
            from api.v1.circular_motion import pause_circular_motion_simulation
            try:
                pause_circular_motion_simulation(sim_id)
            except Exception as e:
                logger.error(f"暂停圆周运动仿真失败: {e}")
        elif sim_id.startswith("hm_scene_"):
            # 导入简谐运动模块并暂停
            from api.v1.harmonic_motion import pause_harmonic_motion_simulation
            try:
                pause_harmonic_motion_simulation(sim_id)
            except Exception as e:
                logger.error(f"暂停简谐运动仿真失败: {e}")
        else:
            simulation_running[sim_id] = False

    elif msg_type == "CMD_RESET":
        # 重置仿真 - 支持电磁场、匀变速直线运动、抛体运动和圆周运动场景
        sim_id = payload.get("simulation_id") if payload.get("simulation_id") else "default_sim"
        logger.info(f"重置仿真: {sim_id}")

        if sim_id.startswith("em_scene_"):
            # 导入电磁场模块并重置
            from api.v1.electromagnetic import reset_electromagnetic_simulation
            try:
                await reset_electromagnetic_simulation(sim_id, manager)
            except Exception as e:
                logger.error(f"重置电磁场仿真失败: {e}")
        elif sim_id.startswith("ua_scene_"):
            # 导入匀变速直线运动模块并重置
            from api.v1.uniform_acceleration import reset_uniform_acceleration_simulation
            try:
                await reset_uniform_acceleration_simulation(sim_id)
            except Exception as e:
                logger.error(f"重置匀变速直线运动仿真失败: {e}")
        elif sim_id.startswith("pm_scene_"):
            # 导入抛体运动模块并重置
            from api.v1.projectile_motion import reset_projectile_motion_simulation
            try:
                reset_projectile_motion_simulation(sim_id)
            except Exception as e:
                logger.error(f"重置抛体运动仿真失败: {e}")
        elif sim_id.startswith("cm_scene_"):
            # 导入圆周运动模块并重置
            from api.v1.circular_motion import reset_circular_motion_simulation
            try:
                reset_circular_motion_simulation(sim_id)
            except Exception as e:
                logger.error(f"重置圆周运动仿真失败: {e}")
        elif sim_id.startswith("hm_scene_"):
            # 导入简谐运动模块并重置
            from api.v1.harmonic_motion import reset_harmonic_motion_simulation
            try:
                reset_harmonic_motion_simulation(sim_id)
            except Exception as e:
                logger.error(f"重置简谐运动仿真失败: {e}")
        else:
            simulation_running[sim_id] = False

    elif msg_type == "CMD_UPDATE_PARAM":
        # 更新参数
        logger.info(f"更新参数: {msg.payload.param_id} = {msg.payload.value}")

    elif msg_type == "CMD_CREATE_SCENE":
        # 创建场景
        logger.info(f"创建场景: {msg.payload.scene_type}")

    else:
        logger.warning(f"未知消息类型: {msg_type}")


# ============== 压缩统计 API 端点 ==============

from fastapi import HTTPException


@router.get("/compression/stats")
async def get_compression_stats():
    """获取压缩统计信息"""
    try:
        stats = manager.get_compression_stats()
        return {
            "success": True,
            "data": stats
        }
    except Exception as e:
        logger.error(f"获取压缩统计失败: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to get compression stats: {str(e)}"
        )


@router.post("/compression/reset-stats")
async def reset_compression_stats():
    """重置压缩统计信息"""
    try:
        from utils.compression import reset_compressor_stats
        reset_compressor_stats()
        return {
            "success": True,
            "data": {"message": "压缩统计已重置"}
        }
    except Exception as e:
        logger.error(f"重置压缩统计失败: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to reset compression stats: {str(e)}"
        )
