"""
单摆场景 API 测试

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
    response = client.get("/api/v1/pendulum/presets")
    assert response.status_code == 200

    data = response.json()
    assert "presets" in data
    assert len(data["presets"]) == 3  # 3 个预设

    # 验证预设结构
    preset_ids = [p["preset_id"] for p in data["presets"]]
    assert "pendulum_small_angle" in preset_ids
    assert "pendulum_medium_angle" in preset_ids
    assert "pendulum_large_angle" in preset_ids


def test_create_scene_from_preset_small_angle():
    """测试从预设 pendulum_small_angle 创建场景"""
    response = client.post("/api/v1/pendulum/presets/pendulum_small_angle")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["length"] == 2.0
    assert data["params"]["mass"] == 1.0
    assert abs(data["params"]["initial_angle"] - 0.087) < 0.001  # 5°

    # 验证理论值
    theory = data["theory"]
    assert abs(theory["period"] - 2.84) < 0.1  # T = 2π√(l/g)
    assert theory["small_angle_approx"] == True

    client.delete(f'/api/v1/pendulum/scenes/{data["scene_id"]}')


def test_create_scene_from_preset_medium_angle():
    """测试从预设 pendulum_medium_angle 创建场景"""
    response = client.post("/api/v1/pendulum/presets/pendulum_medium_angle")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["initial_angle"] == 0.26  # 15°

    client.delete(f'/api/v1/pendulum/scenes/{data["scene_id"]}')


def test_create_scene_from_preset_large_angle():
    """测试从预设 pendulum_large_angle 创建场景"""
    response = client.post("/api/v1/pendulum/presets/pendulum_large_angle")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["initial_angle"] == 1.05  # 60°

    theory = data["theory"]
    assert theory["small_angle_approx"] == False

    client.delete(f'/api/v1/pendulum/scenes/{data["scene_id"]}')


def test_create_custom_scene():
    """测试创建自定义场景"""
    response = client.post(
        "/api/v1/pendulum/scenes",
        json={
            "name": "自定义单摆",
            "params": {
                "length": 3.0,
                "mass": 2.0,
                "initial_angle": 0.5,  # ~28.6°
                "gravity": 9.81,
                "shape": "box",
                "color": "#FF5733"
            }
        }
    )
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["length"] == 3.0
    assert data["params"]["mass"] == 2.0

    client.delete(f'/api/v1/pendulum/scenes/{data["scene_id"]}')


def test_get_scene():
    """测试获取场景详情"""
    # 先创建场景
    response = client.post("/api/v1/pendulum/presets/pendulum_small_angle")
    scene_id = response.json()["scene_id"]

    # 获取场景详情
    response = client.get(f"/api/v1/pendulum/scenes/{scene_id}")
    assert response.status_code == 200

    data = response.json()
    assert data["scene_id"] == scene_id
    assert data["type"] == "pendulum"
    assert "params" in data

    client.delete(f'/api/v1/pendulum/scenes/{scene_id}')


def test_delete_scene():
    """测试删除场景"""
    # 先创建场景
    response = client.post("/api/v1/pendulum/presets/pendulum_small_angle")
    scene_id = response.json()["scene_id"]

    # 删除场景
    response = client.delete(f"/api/v1/pendulum/scenes/{scene_id}")
    assert response.status_code == 200

    # 验证已删除
    response = client.get(f"/api/v1/pendulum/scenes/{scene_id}")
    assert response.status_code == 404


def test_pendulum_physics_small_angle():
    """测试小角度单摆的物理精度"""
    # 创建小角度单摆场景
    response = client.post("/api/v1/pendulum/presets/pendulum_small_angle")
    scene_id = response.json()["scene_id"]

    # 获取理论周期
    theory = response.json()["theory"]
    expected_period = theory["period"]

    # 模拟运行（这里只测试场景创建，实际物理步进需要 WebSocket）
    # 周期验证：T = 2π√(l/g) = 2π√(2/9.81) ≈ 2.84s
    assert abs(expected_period - 2.84) < 0.1

    client.delete(f'/api/v1/pendulum/scenes/{scene_id}')


def test_pendulum_initial_angle():
    """测试初始角度设置"""
    response = client.post(
        "/api/v1/pendulum/scenes",
        json={
            "name": "测试初始角度",
            "params": {
                "length": 2.0,
                "mass": 1.0,
                "initial_angle": 0.1  # ~5.7°
            }
        }
    )
    assert response.status_code == 200

    data = response.json()
    assert abs(data["params"]["initial_angle"] - 0.1) < 0.001

    client.delete(f'/api/v1/pendulum/scenes/{data["scene_id"]}')


def test_pendulum_trajectory():
    """测试轨迹记录"""
    response = client.post("/api/v1/pendulum/presets/pendulum_small_angle")
    scene_id = response.json()["scene_id"]

    # 获取轨迹（初始为空）
    response = client.get(f"/api/v1/pendulum/scenes/{scene_id}/trajectory")
    assert response.status_code == 200

    data = response.json()
    assert "trajectory" in data
    assert "scene_id" in data

    client.delete(f'/api/v1/pendulum/scenes/{scene_id}')


def test_preset_not_found():
    """测试预设不存在的情况"""
    response = client.post("/api/v1/pendulum/presets/nonexistent_preset")
    assert response.status_code == 404


def test_invalid_angle():
    """测试无效的角度（超出范围）"""
    response = client.post(
        "/api/v1/pendulum/scenes",
        json={
            "name": "无效角度测试",
            "params": {
                "length": 2.0,
                "mass": 1.0,
                "initial_angle": 2.0  # 超出范围 [-1.57, 1.57]
            }
        }
    )
    # 应该返回验证错误
    assert response.status_code == 422


def test_period_formula():
    """测试周期公式 T = 2π√(l/g)"""
    # 测试不同的摆长
    test_cases = [
        (1.0, 2.01),  # l=1m, T≈2.01s
        (2.0, 2.84),  # l=2m, T≈2.84s
        (3.0, 3.48),  # l=3m, T≈3.48s
    ]

    for length, expected_period in test_cases:
        calculated_period = 2 * math.pi * math.sqrt(length / 9.81)
        assert abs(calculated_period - expected_period) < 0.1
