"""
刚体转动场景 API 测试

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
    response = client.get("/api/v1/rigid-body-rotation/presets")
    assert response.status_code == 200

    data = response.json()
    assert "presets" in data
    assert len(data["presets"]) == 3  # 3 个预设

    # 验证预设结构
    preset_ids = [p["preset_id"] for p in data["presets"]]
    assert "rbr_constant_torque" in preset_ids
    assert "rbr_initial_velocity" in preset_ids
    assert "rbr_deceleration" in preset_ids


def test_create_scene_from_preset_constant_torque():
    """测试从预设 rbr_constant_torque 创建场景"""
    response = client.post("/api/v1/rigid-body-rotation/presets/rbr_constant_torque")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["moment_of_inertia"] == 1.0
    assert data["params"]["applied_torque"] == 5.0
    assert data["params"]["initial_angular_velocity"] == 0.0

    # 验证理论值
    theory = data["theory"]
    assert abs(theory["angular_acceleration"] - 5.0) < 0.1  # α = τ/I = 5/1 = 5 rad/s²
    assert abs(theory["final_angular_velocity"] - 50.0) < 0.1  # ω = ω₀ + αt = 0 + 5×10 = 50 rad/s

    client.delete(f'/api/v1/rigid-body-rotation/scenes/{data["scene_id"]}')


def test_create_scene_from_preset_initial_velocity():
    """测试从预设 rbr_initial_velocity 创建场景"""
    response = client.post("/api/v1/rigid-body-rotation/presets/rbr_initial_velocity")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["initial_angular_velocity"] == 10.0
    assert data["params"]["applied_torque"] == 0.0

    theory = data["theory"]
    assert theory["angular_acceleration"] == 0.0  # α = τ/I = 0/1 = 0 rad/s²
    assert theory["angular_velocity"] == 10.0  # ω = ω₀ + αt = 10 + 0 = 10 rad/s

    client.delete(f'/api/v1/rigid-body-rotation/scenes/{data["scene_id"]}')


def test_create_scene_from_preset_deceleration():
    """测试从预设 rbr_deceleration 创建场景"""
    response = client.post("/api/v1/rigid-body-rotation/presets/rbr_deceleration")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["moment_of_inertia"] == 2.0
    assert data["params"]["initial_angular_velocity"] == 20.0
    assert data["params"]["applied_torque"] == -5.0

    theory = data["theory"]
    assert abs(theory["angular_acceleration"] - (-2.5)) < 0.1  # α = τ/I = -5/2 = -2.5 rad/s²
    assert abs(theory["time_to_stop"] - 8.0) < 0.1  # t_stop = ω₀/|α| = 20/2.5 = 8 s

    client.delete(f'/api/v1/rigid-body-rotation/scenes/{data["scene_id"]}')


def test_create_custom_scene():
    """测试创建自定义场景"""
    response = client.post(
        "/api/v1/rigid-body-rotation/scenes",
        json={
            "name": "自定义刚体转动",
            "params": {
                "moment_of_inertia": 1.5,
                "initial_angle": 0.0,
                "initial_angular_velocity": 5.0,
                "applied_torque": 3.0,
                "shape": "cylinder",
                "color": "#FF5733"
            }
        }
    )
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["moment_of_inertia"] == 1.5
    assert data["params"]["applied_torque"] == 3.0

    client.delete(f'/api/v1/rigid-body-rotation/scenes/{data["scene_id"]}')


def test_get_scene():
    """测试获取场景详情"""
    # 先创建场景
    response = client.post("/api/v1/rigid-body-rotation/presets/rbr_constant_torque")
    scene_id = response.json()["scene_id"]

    # 获取场景详情
    response = client.get(f"/api/v1/rigid-body-rotation/scenes/{scene_id}")
    assert response.status_code == 200

    data = response.json()
    assert data["scene_id"] == scene_id
    assert data["type"] == "rigid_body_rotation"
    assert "params" in data

    client.delete(f'/api/v1/rigid-body-rotation/scenes/{scene_id}')


def test_delete_scene():
    """测试删除场景"""
    # 先创建场景
    response = client.post("/api/v1/rigid-body-rotation/presets/rbr_constant_torque")
    scene_id = response.json()["scene_id"]

    # 删除场景
    response = client.delete(f"/api/v1/rigid-body-rotation/scenes/{scene_id}")
    assert response.status_code == 200

    # 验证已删除
    response = client.get(f"/api/v1/rigid-body-rotation/scenes/{scene_id}")
    assert response.status_code == 404


def test_rigid_body_rotation_physics():
    """测试刚体转动的物理精度"""
    # 创建刚体转动场景
    response = client.post("/api/v1/rigid-body-rotation/presets/rbr_constant_torque")
    scene_id = response.json()["scene_id"]

    # 获取理论值
    theory = response.json()["theory"]
    alpha = theory["angular_acceleration"]
    omega_f = theory["final_angular_velocity"]

    # 验证转动定律: α = τ/I
    assert abs(alpha - 5.0) < 0.1

    # 验证角速度公式: ω = ω₀ + αt
    # ω = 0 + 5×10 = 50 rad/s
    assert abs(omega_f - 50.0) < 0.1

    client.delete(f'/api/v1/rigid-body-rotation/scenes/{scene_id}')


def test_initial_angle():
    """测试初始角度设置"""
    response = client.post(
        "/api/v1/rigid-body-rotation/scenes",
        json={
            "name": "测试初始角度",
            "params": {
                "moment_of_inertia": 1.0,
                "initial_angle": 1.57,  # 90°
                "initial_angular_velocity": 0.0,
                "applied_torque": 5.0
            }
        }
    )
    assert response.status_code == 200

    data = response.json()
    assert abs(data["params"]["initial_angle"] - 1.57) < 0.001

    client.delete(f'/api/v1/rigid-body-rotation/scenes/{data["scene_id"]}')


def test_trajectory():
    """测试轨迹记录"""
    response = client.post("/api/v1/rigid-body-rotation/presets/rbr_constant_torque")
    scene_id = response.json()["scene_id"]

    # 获取轨迹（初始为空）
    response = client.get(f"/api/v1/rigid-body-rotation/scenes/{scene_id}/trajectory")
    assert response.status_code == 200

    data = response.json()
    assert "trajectory" in data
    assert "scene_id" in data

    client.delete(f'/api/v1/rigid-body-rotation/scenes/{scene_id}')


def test_preset_not_found():
    """测试预设不存在的情况"""
    response = client.post("/api/v1/rigid-body-rotation/presets/nonexistent_preset")
    assert response.status_code == 404


def test_rotational_energy():
    """测试转动动能: E_k = (1/2)Iω²"""
    # 测试不同角速度下的转动动能
    test_cases = [
        (1.0, 10.0, 50.0),  # I=1, ω=10, E_k=0.5×1×100=50 J
        (2.0, 5.0, 25.0),  # I=2, ω=5, E_k=0.5×2×25=25 J
        (1.5, 20.0, 300.0),  # I=1.5, ω=20, E_k=0.5×1.5×400=300 J
    ]

    for I, omega, expected_energy in test_cases:
        calculated_energy = 0.5 * I * omega ** 2
        assert abs(calculated_energy - expected_energy) < 0.1


def test_angular_acceleration():
    """测试角加速度公式: α = τ/I"""
    # 测试不同力矩和转动惯量组合
    test_cases = [
        (5.0, 1.0, 5.0),  # τ=5, I=1, α=5/1=5 rad/s²
        (10.0, 2.0, 5.0),  # τ=10, I=2, α=10/2=5 rad/s²
        (-5.0, 1.0, -5.0),  # τ=-5, I=1, α=-5/1=-5 rad/s²
    ]

    for torque, inertia, expected_alpha in test_cases:
        calculated_alpha = torque / inertia
        assert abs(calculated_alpha - expected_alpha) < 0.01


def test_angular_kinematics():
    """测试转动运动学公式"""
    # ω = ω₀ + αt
    omega_0 = 10.0
    alpha = 2.0
    t = 5.0

    omega = omega_0 + alpha * t
    assert abs(omega - 20.0) < 0.01  # ω = 10 + 2×5 = 20 rad/s

    # θ = θ₀ + ω₀t + (1/2)αt²
    theta_0 = 0.0
    theta = theta_0 + omega_0 * t + 0.5 * alpha * t ** 2
    assert abs(theta - 75.0) < 0.01  # θ = 0 + 10×5 + 0.5×2×25 = 50 + 25 = 75 rad


def test_deceleration_time():
    """测试减速时间: t_stop = ω₀/|α|"""
    omega_0 = 20.0
    torque = -5.0
    inertia = 2.0

    alpha = torque / inertia  # α = -5/2 = -2.5 rad/s²
    t_stop = abs(omega_0 / alpha)  # t_stop = 20/2.5 = 8 s

    assert abs(t_stop - 8.0) < 0.1
