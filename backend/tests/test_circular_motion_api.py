"""
圆周运动 API 测试

测试 RESTful API 端点和物理精度
"""

import pytest
import math
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


# ============== 预设场景测试 ==============

def test_get_presets():
    """测试获取预设列表"""
    response = client.get("/api/v1/circular-motion/presets")
    assert response.status_code == 200

    data = response.json()
    assert "presets" in data
    assert len(data["presets"]) == 3

    # 验证预设结构
    preset_ids = [p["preset_id"] for p in data["presets"]]
    assert "cm_slow" in preset_ids
    assert "cm_normal" in preset_ids
    assert "cm_fast" in preset_ids

    # 验证 cm_slow 预设
    cm_slow = next(p for p in data["presets"] if p["preset_id"] == "cm_slow")
    assert cm_slow["name"] == "慢速圆周运动"
    assert cm_slow["config"]["angular_velocity"] == 1.57
    assert cm_slow["config"]["radius"] == 2.0
    assert "theory" in cm_slow


def test_create_scene_from_preset_cm_slow():
    """测试从预设 cm_slow 创建场景"""
    response = client.post("/api/v1/circular-motion/presets/cm_slow")
    assert response.status_code == 200

    data = response.json()
    assert "scene_id" in data
    assert data["type"] == "circular_motion"
    assert data["params"]["angular_velocity"] == 1.57
    assert data["params"]["radius"] == 2.0
    assert data["status"] == "ready"
    assert "theory" in data

    # 验证理论值
    theory = data["theory"]
    assert abs(theory["period"] - 4.0) < 0.1  # T = 2π/ω ≈ 4s
    assert abs(theory["linear_velocity"] - 3.14) < 0.1  # v = ω·r ≈ 3.14 m/s

    # 清理
    client.delete(f'/api/v1/circular-motion/scenes/{data["scene_id"]}')


def test_create_scene_from_preset_cm_normal():
    """测试从预设 cm_normal 创建场景"""
    response = client.post("/api/v1/circular-motion/presets/cm_normal")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["angular_velocity"] == 3.14
    assert data["params"]["radius"] == 1.5

    # 验证理论值
    theory = data["theory"]
    assert abs(theory["period"] - 2.0) < 0.1  # T = 2s
    assert abs(theory["linear_velocity"] - 4.71) < 0.1  # v ≈ 4.71 m/s

    # 清理
    client.delete(f'/api/v1/circular-motion/scenes/{data["scene_id"]}')


def test_create_scene_from_preset_cm_fast():
    """测试从预设 cm_fast 创建场景"""
    response = client.post("/api/v1/circular-motion/presets/cm_fast")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["angular_velocity"] == 6.28
    assert data["params"]["radius"] == 1.0
    assert data["params"]["shape"] == "box"

    # 验证理论值
    theory = data["theory"]
    assert abs(theory["period"] - 1.0) < 0.1  # T = 1s
    assert abs(theory["linear_velocity"] - 6.28) < 0.1  # v = 6.28 m/s

    # 清理
    client.delete(f'/api/v1/circular-motion/scenes/{data["scene_id"]}')


def test_create_scene_from_invalid_preset():
    """测试从不存在的预设创建场景"""
    response = client.post("/api/v1/circular-motion/presets/invalid")
    assert response.status_code == 404


# ============== CRUD 操作测试 ==============

def test_create_custom_scene():
    """测试创建自定义场景"""
    response = client.post(
        "/api/v1/circular-motion/scenes",
        json={
            "name": "测试圆周运动",
            "params": {
                "mass": 2.0,
                "radius": 1.5,
                "angular_velocity": 2.0,
                "shape": "box",
                "color": "#FF5733",
                "object_size": 0.4
            }
        }
    )
    assert response.status_code == 200

    data = response.json()
    assert "scene_id" in data
    assert data["name"] == "测试圆周运动"
    assert data["params"]["mass"] == 2.0
    assert data["params"]["radius"] == 1.5
    assert data["params"]["angular_velocity"] == 2.0
    assert data["params"]["shape"] == "box"
    assert data["params"]["color"] == "#FF5733"

    # 清理
    client.delete(f'/api/v1/circular-motion/scenes/{data["scene_id"]}')


def test_get_scene():
    """测试获取场景详情"""
    # 先创建场景
    create_response = client.post("/api/v1/circular-motion/presets/cm_slow")
    scene_id = create_response.json()["scene_id"]

    # 获取场景详情
    response = client.get(f"/api/v1/circular-motion/scenes/{scene_id}")
    assert response.status_code == 200

    data = response.json()
    assert data["scene_id"] == scene_id
    assert data["type"] == "circular_motion"
    assert data["status"] == "ready"
    assert "params" in data
    assert "created_at" in data

    # 清理
    client.delete(f"/api/v1/circular-motion/scenes/{scene_id}")


def test_get_nonexistent_scene():
    """测试获取不存在的场景"""
    response = client.get("/api/v1/circular-motion/scenes/nonexistent")
    assert response.status_code == 404


def test_delete_scene():
    """测试删除场景"""
    # 先创建场景
    create_response = client.post("/api/v1/circular-motion/presets/cm_slow")
    scene_id = create_response.json()["scene_id"]

    # 删除场景
    response = client.delete(f"/api/v1/circular-motion/scenes/{scene_id}")
    assert response.status_code == 200

    # 验证场景已删除
    get_response = client.get(f"/api/v1/circular-motion/scenes/{scene_id}")
    assert get_response.status_code == 404


def test_delete_nonexistent_scene():
    """测试删除不存在的场景"""
    response = client.delete("/api/v1/circular-motion/scenes/nonexistent")
    assert response.status_code == 404


# ============== 物理精度测试 ==============

def test_circular_motion_physics_slow():
    """测试慢速圆周运动物理精度"""
    # 创建场景
    response = client.post("/api/v1/circular-motion/presets/cm_slow")
    scene_id = response.json()["scene_id"]
    params = response.json()["params"]

    radius = params["radius"]
    angular_velocity = params["angular_velocity"]

    # 导入场景类直接测试物理
    from api.v1.circular_motion import CircularMotionScene, CircularMotionConfig, scenes

    scene = scenes[scene_id]

    # 运行几步物理仿真
    dt = 0.01
    steps = 100

    for _ in range(steps):
        state = scene.step(dt)

    # 验证圆周运动物理公式
    # 1. 周期 T = 2π/ω
    theoretical_period = 2 * math.pi / angular_velocity
    assert abs(theoretical_period - 4.0) < 0.1, "周期应约为 4s"

    # 2. 线速度 v = ω·r
    theoretical_velocity = angular_velocity * radius
    assert abs(theoretical_velocity - 3.14) < 0.1, "线速度应约为 3.14 m/s"

    # 3. 向心加速度 a_c = ω²·r
    theoretical_acc = angular_velocity ** 2 * radius
    assert abs(theoretical_acc - 4.93) < 0.2, "向心加速度应约为 4.93 m/s²"

    # 获取最终位置和速度
    final_pos = scene.rotor.GetPos()
    final_vel = scene.rotor.GetPosDt()

    # 验证物体仍在圆周上 (距离中心半径处)
    distance_from_center = math.sqrt(final_pos.x ** 2 + final_pos.y ** 2 + final_pos.z ** 2)
    assert abs(distance_from_center - radius) < 0.1, "物体应保持在圆周上"

    # 验证速度方向 (切向速度)
    # 速度大小应等于 v = ω·r
    velocity_magnitude = math.sqrt(final_vel.x ** 2 + final_vel.y ** 2 + final_vel.z ** 2)
    expected_velocity = angular_velocity * radius
    assert abs(velocity_magnitude - expected_velocity) < 0.1, "速度大小应等于 ω·r"

    # 清理
    client.delete(f"/api/v1/circular-motion/scenes/{scene_id}")


def test_circular_motion_physics_normal():
    """测试标准速度圆周运动物理精度"""
    response = client.post("/api/v1/circular-motion/presets/cm_normal")
    scene_id = response.json()["scene_id"]
    params = response.json()["params"]

    from api.v1.circular_motion import scenes
    scene = scenes[scene_id]

    radius = params["radius"]
    angular_velocity = params["angular_velocity"]

    dt = 0.01
    for _ in range(100):
        scene.step(dt)

    # 验证: T = 2π/ω = 2s (ω = π)
    theoretical_period = 2 * math.pi / angular_velocity
    assert abs(theoretical_period - 2.0) < 0.1

    # 验证: v = ω·r = π * 1.5 ≈ 4.71 m/s
    final_vel = scene.rotor.GetPosDt()
    velocity_magnitude = math.sqrt(final_vel.x ** 2 + final_vel.y ** 2 + final_vel.z ** 2)
    expected_velocity = angular_velocity * radius
    assert abs(velocity_magnitude - expected_velocity) < 0.1

    # 验证: a_c = ω²·r = π² * 1.5 ≈ 14.8 m/s²
    theoretical_acc = angular_velocity ** 2 * radius
    assert abs(theoretical_acc - 14.8) < 0.3

    client.delete(f"/api/v1/circular-motion/scenes/{scene_id}")


def test_circular_motion_physics_fast():
    """测试快速圆周运动物理精度"""
    response = client.post("/api/v1/circular-motion/presets/cm_fast")
    scene_id = response.json()["scene_id"]
    params = response.json()["params"]

    from api.v1.circular_motion import scenes
    scene = scenes[scene_id]

    radius = params["radius"]
    angular_velocity = params["angular_velocity"]

    dt = 0.005  # 更小的时间步长
    for _ in range(200):
        scene.step(dt)

    # 验证: T = 2π/ω = 1s (ω = 2π)
    theoretical_period = 2 * math.pi / angular_velocity
    assert abs(theoretical_period - 1.0) < 0.05

    # 验证: v = ω·r = 2π * 1 ≈ 6.28 m/s
    final_vel = scene.rotor.GetPosDt()
    velocity_magnitude = math.sqrt(final_vel.x ** 2 + final_vel.y ** 2 + final_vel.z ** 2)
    expected_velocity = angular_velocity * radius
    assert abs(velocity_magnitude - expected_velocity) < 0.1

    # 验证: a_c = ω²·r = (2π)² * 1 ≈ 39.5 m/s²
    theoretical_acc = angular_velocity ** 2 * radius
    assert abs(theoretical_acc - 39.5) < 0.5

    client.delete(f"/api/v1/circular-motion/scenes/{scene_id}")


def test_circular_motion_trajectory():
    """测试圆周运动轨迹"""
    response = client.post("/api/v1/circular-motion/presets/cm_slow")
    scene_id = response.json()["scene_id"]

    from api.v1.circular_motion import scenes
    scene = scenes[scene_id]

    dt = 0.01
    steps = 314  # 约一个周期 (4s / 0.01 = 400 步，取 314 步约 0.79 周期)

    for _ in range(steps):
        scene.step(dt)

    # 获取轨迹
    trajectory = scene.get_trajectory()

    assert len(trajectory) == steps

    # 验证轨迹点都在圆周上
    for point in trajectory:
        pos = point["position"]
        distance = math.sqrt(pos[0] ** 2 + pos[1] ** 2 + pos[2] ** 2)
        assert abs(distance - 2.0) < 0.1, "轨迹点应在圆周上"

    client.delete(f"/api/v1/circular-motion/scenes/{scene_id}")


def test_trajectory_api():
    """测试轨迹数据 API"""
    # 创建场景
    response = client.post("/api/v1/circular-motion/presets/cm_slow")
    scene_id = response.json()["scene_id"]

    from api.v1.circular_motion import scenes
    scene = scenes[scene_id]

    # 运行几步
    for _ in range(50):
        scene.step(0.01)

    # 获取轨迹
    response = client.get(f"/api/v1/circular-motion/scenes/{scene_id}/trajectory")
    assert response.status_code == 200

    data = response.json()
    assert "scene_id" in data
    assert "trajectory" in data
    assert len(data["trajectory"]) == 50

    # 测试范围查询
    response = client.get(f"/api/v1/circular-motion/scenes/{scene_id}/trajectory?start_tick=10&end_tick=20")
    assert response.status_code == 200
    data = response.json()
    assert len(data["trajectory"]) == 10  # 20 - 10

    client.delete(f"/api/v1/circular-motion/scenes/{scene_id}")


# ============== 边界情况测试 ==============

def test_negative_angular_velocity():
    """测试负角速度（反向旋转）"""
    response = client.post(
        "/api/v1/circular-motion/scenes",
        json={
            "name": "反向旋转",
            "params": {
                "mass": 1.0,
                "radius": 1.0,
                "angular_velocity": -3.14  # 负角速度
            }
        }
    )
    assert response.status_code == 200

    scene_id = response.json()["scene_id"]

    from api.v1.circular_motion import scenes
    scene = scenes[scene_id]

    dt = 0.01
    for _ in range(100):
        scene.step(dt)

    # 验证物体确实反向旋转
    final_pos = scene.rotor.GetPos()
    # 初始位置在 (r, 0, 0)，反向旋转后 y 应为负值
    assert final_pos.y < 0, "负角速度应导致反向旋转"

    client.delete(f"/api/v1/circular-motion/scenes/{scene_id}")


def test_zero_angular_velocity():
    """测试零角速度"""
    response = client.post(
        "/api/v1/circular-motion/scenes",
        json={
            "name": "静止",
            "params": {
                "mass": 1.0,
                "radius": 1.0,
                "angular_velocity": 0.0
            }
        }
    )
    assert response.status_code == 200

    scene_id = response.json()["scene_id"]

    from api.v1.circular_motion import scenes
    scene = scenes[scene_id]

    dt = 0.01
    for _ in range(100):
        scene.step(dt)

    # 验证物体保持静止
    final_pos = scene.rotor.GetPos()
    assert abs(final_pos.x - 1.0) < 0.01, "物体应保持静止"
    assert abs(final_pos.y) < 0.01

    client.delete(f"/api/v1/circular-motion/scenes/{scene_id}")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
