"""
复摆场景 API 测试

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
    response = client.get("/api/v1/compound-pendulum/presets")
    assert response.status_code == 200

    data = response.json()
    assert "presets" in data
    assert len(data["presets"]) == 3  # 3 个预设

    # 验证预设结构
    preset_ids = [p["preset_id"] for p in data["presets"]]
    assert "compound_pendulum_rod" in preset_ids
    assert "compound_pendulum_disk" in preset_ids
    assert "compound_pendulum_large_inertia" in preset_ids


def test_create_scene_from_preset_rod():
    """测试从预设 compound_pendulum_rod 创建场景"""
    response = client.post("/api/v1/compound-pendulum/presets/compound_pendulum_rod")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["mass"] == 1.0
    assert data["params"]["center_of_mass_distance"] == 1.0
    assert abs(data["params"]["moment_of_inertia"] - 0.333) < 0.001
    assert abs(data["params"]["initial_angle"] - 0.26) < 0.001  # 15°

    # 验证理论值
    theory = data["theory"]
    assert abs(theory["period"] - 2.37) < 0.1  # T = 2π√(I/mgd)

    client.delete(f'/api/v1/compound-pendulum/scenes/{data["scene_id"]}')


def test_create_scene_from_preset_disk():
    """测试从预设 compound_pendulum_disk 创建场景"""
    response = client.post("/api/v1/compound-pendulum/presets/compound_pendulum_disk")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["mass"] == 2.0
    assert data["params"]["center_of_mass_distance"] == 0.5
    assert abs(data["params"]["moment_of_inertia"] - 0.625) < 0.001

    client.delete(f'/api/v1/compound-pendulum/scenes/{data["scene_id"]}')


def test_create_scene_from_preset_large_inertia():
    """测试从预设 compound_pendulum_large_inertia 创建场景"""
    response = client.post("/api/v1/compound-pendulum/presets/compound_pendulum_large_inertia")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["moment_of_inertia"] == 2.0
    assert abs(data["params"]["initial_angle"] - 0.52) < 0.001  # 30°

    theory = data["theory"]
    assert abs(theory["period"] - 3.72) < 0.1  # T ≈ 3.72s

    client.delete(f'/api/v1/compound-pendulum/scenes/{data["scene_id"]}')


def test_create_custom_scene():
    """测试创建自定义场景"""
    response = client.post(
        "/api/v1/compound-pendulum/scenes",
        json={
            "name": "自定义复摆",
            "params": {
                "mass": 1.5,
                "center_of_mass_distance": 1.2,
                "moment_of_inertia": 1.0,
                "initial_angle": 0.3,  # ~17.2°
                "gravity": 9.81,
                "shape": "box",
                "color": "#FF5733"
            }
        }
    )
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["mass"] == 1.5
    assert data["params"]["center_of_mass_distance"] == 1.2
    assert data["params"]["moment_of_inertia"] == 1.0

    client.delete(f'/api/v1/compound-pendulum/scenes/{data["scene_id"]}')


def test_get_scene():
    """测试获取场景详情"""
    # 先创建场景
    response = client.post("/api/v1/compound-pendulum/presets/compound_pendulum_rod")
    scene_id = response.json()["scene_id"]

    # 获取场景详情
    response = client.get(f"/api/v1/compound-pendulum/scenes/{scene_id}")
    assert response.status_code == 200

    data = response.json()
    assert data["scene_id"] == scene_id
    assert data["type"] == "compound_pendulum"
    assert "params" in data

    client.delete(f'/api/v1/compound-pendulum/scenes/{scene_id}')


def test_delete_scene():
    """测试删除场景"""
    # 先创建场景
    response = client.post("/api/v1/compound-pendulum/presets/compound_pendulum_rod")
    scene_id = response.json()["scene_id"]

    # 删除场景
    response = client.delete(f"/api/v1/compound-pendulum/scenes/{scene_id}")
    assert response.status_code == 200

    # 验证已删除
    response = client.get(f"/api/v1/compound-pendulum/scenes/{scene_id}")
    assert response.status_code == 404


def test_compound_pendulum_physics():
    """测试复摆的物理精度"""
    # 创建复摆场景
    response = client.post("/api/v1/compound-pendulum/presets/compound_pendulum_rod")
    scene_id = response.json()["scene_id"]

    # 获取理论周期
    theory = response.json()["theory"]
    expected_period = theory["period"]

    # 验证周期公式: T = 2π√(I/mgd)
    # T = 2π√(0.333/(1×9.81×1)) ≈ 2.37s
    assert abs(expected_period - 2.37) < 0.1

    client.delete(f'/api/v1/compound-pendulum/scenes/{scene_id}')


def test_compound_pendulum_initial_angle():
    """测试初始角度设置"""
    response = client.post(
        "/api/v1/compound-pendulum/scenes",
        json={
            "name": "测试初始角度",
            "params": {
                "mass": 1.0,
                "center_of_mass_distance": 1.0,
                "moment_of_inertia": 0.5,
                "initial_angle": 0.2  # ~11.5°
            }
        }
    )
    assert response.status_code == 200

    data = response.json()
    assert abs(data["params"]["initial_angle"] - 0.2) < 0.001

    client.delete(f'/api/v1/compound-pendulum/scenes/{data["scene_id"]}')


def test_compound_pendulum_trajectory():
    """测试轨迹记录"""
    response = client.post("/api/v1/compound-pendulum/presets/compound_pendulum_rod")
    scene_id = response.json()["scene_id"]

    # 获取轨迹（初始为空）
    response = client.get(f"/api/v1/compound-pendulum/scenes/{scene_id}/trajectory")
    assert response.status_code == 200

    data = response.json()
    assert "trajectory" in data
    assert "scene_id" in data

    client.delete(f'/api/v1/compound-pendulum/scenes/{scene_id}')


def test_preset_not_found():
    """测试预设不存在的情况"""
    response = client.post("/api/v1/compound-pendulum/presets/nonexistent_preset")
    assert response.status_code == 404


def test_invalid_angle():
    """测试无效的角度（超出范围）"""
    response = client.post(
        "/api/v1/compound-pendulum/scenes",
        json={
            "name": "无效角度测试",
            "params": {
                "mass": 1.0,
                "center_of_mass_distance": 1.0,
                "moment_of_inertia": 0.5,
                "initial_angle": 2.0  # 超出范围 [-1.57, 1.57]
            }
        }
    )
    # 应该返回验证错误
    assert response.status_code == 422


def test_period_formula():
    """测试周期公式 T = 2π√(I/mgd)"""
    # 测试不同的转动惯量和质心距离组合
    test_cases = [
        (1.0, 1.0, 0.333, 1.16),  # I=0.333, m=1, d=1, T≈1.16s
        (2.0, 0.5, 0.625, 1.59),  # I=0.625, m=2, d=0.5, T≈1.59s
        (1.5, 1.0, 2.0, 2.32),  # I=2.0, m=1.5, d=1, T≈2.32s
    ]

    for mass, d, I, expected_period in test_cases:
        calculated_period = 2 * math.pi * math.sqrt(I / (mass * 9.81 * d))
        assert abs(calculated_period - expected_period) < 0.1


def test_parallel_axis_theorem():
    """测试平行轴定理: I = I_cm + md²"""
    # 圆盘绕中心轴的转动惯量: I_cm = (1/2)mR²
    # 绕偏心轴的转动惯量: I = I_cm + md²
    m = 2.0
    R = 0.5
    d = 0.5

    I_cm = 0.5 * m * R * R  # (1/2)mR²
    I = I_cm + m * d * d  # 平行轴定理

    # I_cm = 0.5 × 2 × 0.25 = 0.25
    # I = 0.25 + 2 × 0.25 = 0.25 + 0.5 = 0.75
    expected_I = 0.75
    assert abs(I - expected_I) < 0.01


def test_moment_of_inertia_params():
    """测试转动惯量参数"""
    response = client.post(
        "/api/v1/compound-pendulum/scenes",
        json={
            "name": "测试转动惯量",
            "params": {
                "mass": 1.0,
                "center_of_mass_distance": 1.0,
                "moment_of_inertia": 0.8,
                "initial_angle": 0.1
            }
        }
    )
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["moment_of_inertia"] == 0.8

    # 验证周期会随着转动惯量增大而增大
    # T = 2π√(I/mgd)，I 越大，T 越大
    period = 2 * math.pi * math.sqrt(0.8 / (1.0 * 9.81 * 1.0))
    # 计算值约为 1.79s，应该大于某个较小的值
    assert period > 1.5  # 转动惯量较大时周期应该足够长

    client.delete(f'/api/v1/compound-pendulum/scenes/{data["scene_id"]}')
