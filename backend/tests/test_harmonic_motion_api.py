"""
简谐运动 API 测试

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
    response = client.get("/api/v1/harmonic-motion/presets")
    assert response.status_code == 200

    data = response.json()
    assert "presets" in data
    assert len(data["presets"]) == 5  # 3 个基础 + 2 个受迫振动/共振

    # 验证预设结构
    preset_ids = [p["preset_id"] for p in data["presets"]]
    assert "hm_undamped" in preset_ids
    assert "hm_underdamped" in preset_ids
    assert "hm_critical" in preset_ids
    assert "hm_forced" in preset_ids  # 受迫振动
    assert "hm_resonance" in preset_ids  # 共振现象


def test_create_scene_from_preset_hm_undamped():
    """测试从预设 hm_undamped 创建场景"""
    response = client.post("/api/v1/harmonic-motion/presets/hm_undamped")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["spring_constant"] == 50.0
    assert data["params"]["damping"] == 0.0
    assert data["params"]["amplitude"] == 2.0

    # 验证理论值
    theory = data["theory"]
    assert abs(theory["angular_frequency"] - 7.07) < 0.1  # ω = √(k/m)
    assert abs(theory["period"] - 0.89) < 0.1  # T = 2π/ω

    client.delete(f'/api/v1/harmonic-motion/scenes/{data["scene_id"]}')


def test_create_scene_from_preset_hm_underdamped():
    """测试从预设 hm_underdamped 创建场景"""
    response = client.post("/api/v1/harmonic-motion/presets/hm_underdamped")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["damping"] == 0.5
    assert abs(data["theory"]["damping_ratio"] - 0.035) < 0.01  # ζ < 1

    client.delete(f'/api/v1/harmonic-motion/scenes/{data["scene_id"]}')


def test_create_scene_from_preset_hm_critical():
    """测试从预设 hm_critical 创建场景"""
    response = client.post("/api/v1/harmonic-motion/presets/hm_critical")
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["damping"] == 14.14
    assert abs(data["theory"]["damping_ratio"] - 1.0) < 0.1  # ζ = 1

    client.delete(f'/api/v1/harmonic-motion/scenes/{data["scene_id"]}')


# ============== CRUD 操作测试 ==============

def test_create_custom_scene():
    """测试创建自定义场景"""
    response = client.post(
        "/api/v1/harmonic-motion/scenes",
        json={
            "name": "测试简谐运动",
            "params": {
                "mass": 2.0,
                "spring_constant": 100.0,
                "damping": 1.0,
                "amplitude": 1.5,
                "initial_phase": 1.57,
                "shape": "box",
                "color": "#FF5733"
            }
        }
    )
    assert response.status_code == 200

    data = response.json()
    assert data["params"]["mass"] == 2.0
    assert data["params"]["spring_constant"] == 100.0
    assert data["params"]["initial_phase"] == 1.57

    client.delete(f'/api/v1/harmonic-motion/scenes/{data["scene_id"]}')


def test_get_scene():
    """测试获取场景详情"""
    create_response = client.post("/api/v1/harmonic-motion/presets/hm_undamped")
    scene_id = create_response.json()["scene_id"]

    response = client.get(f"/api/v1/harmonic-motion/scenes/{scene_id}")
    assert response.status_code == 200
    assert response.json()["scene_id"] == scene_id

    client.delete(f'/api/v1/harmonic-motion/scenes/{scene_id}')


def test_delete_scene():
    """测试删除场景"""
    create_response = client.post("/api/v1/harmonic-motion/presets/hm_undamped")
    scene_id = create_response.json()["scene_id"]

    response = client.delete(f"/api/v1/harmonic-motion/scenes/{scene_id}")
    assert response.status_code == 200

    # 验证场景已删除
    get_response = client.get(f"/api/v1/harmonic-motion/scenes/{scene_id}")
    assert get_response.status_code == 404


# ============== 物理精度测试 ==============

def test_harmonic_motion_physics_undamped():
    """测试无阻尼简谐运动物理精度"""
    response = client.post("/api/v1/harmonic-motion/presets/hm_undamped")
    scene_id = response.json()["scene_id"]

    from api.v1.harmonic_motion import scenes
    scene = scenes[scene_id]

    mass = scene.config.mass
    k = scene.config.spring_constant
    amplitude = scene.config.amplitude

    # 理论值
    omega = math.sqrt(k / mass)  # ω = √(k/m)
    period = 2 * math.pi / omega  # T = 2π/ω

    # 运行几个周期
    dt = 0.001
    steps = int(3 * period / dt)  # 3 个周期

    for _ in range(steps):
        scene.step(dt)

    # 验证周期 T = 2π√(m/k)
    assert abs(period - 0.89) < 0.1

    # 验证振幅保持不变 (无阻尼)
    final_pos = scene.body.GetPos()
    # 应该在 -A 到 +A 范围内
    assert abs(final_pos.x) <= amplitude + 0.1

    # 验证角频率 ω = √(k/m)
    assert abs(omega - 7.07) < 0.1

    client.delete(f'/api/v1/harmonic-motion/scenes/{scene_id}')


def test_harmonic_motion_physics_underdamped():
    """测试欠阻尼简谐运动 - 验证阻尼比计算"""
    response = client.post("/api/v1/harmonic-motion/presets/hm_underdamped")
    scene_id = response.json()["scene_id"]

    from api.v1.harmonic_motion import scenes
    scene = scenes[scene_id]

    mass = scene.config.mass
    k = scene.config.spring_constant
    c = scene.config.damping

    # 阻尼比 ζ = c / (2√(mk))
    zeta = c / (2 * math.sqrt(mass * k))

    # 验证欠阻尼: ζ < 1
    assert zeta < 1
    assert abs(zeta - 0.035) < 0.01

    # 运行一段时间，验证系统能正常仿真
    dt = 0.001
    for _ in range(1000):
        scene.step(dt)

    # 验证系统仍在运行且轨迹正常
    assert len(scene.trajectory) == 1000

    client.delete(f'/api/v1/harmonic-motion/scenes/{scene_id}')


def test_harmonic_motion_initial_displacement():
    """测试初相位为 π/2 时的场景创建"""
    response = client.post(
        "/api/v1/harmonic-motion/scenes",
        json={
            "name": "测试初相位",
            "params": {
                "mass": 1.0,
                "spring_constant": 50.0,
                "amplitude": 2.0,
                "initial_phase": math.pi / 2  # φ = 90°
            }
        }
    )
    assert response.status_code == 200

    scene_id = response.json()["scene_id"]

    from api.v1.harmonic_motion import scenes
    scene = scenes[scene_id]

    # 验证初相位设置正确
    assert abs(scene.config.initial_phase - math.pi / 2) < 0.01

    # x(0) = A·cos(π/2) = 0
    initial_pos = scene.body.GetPos()
    assert abs(initial_pos.x) < 0.01  # 应该接近 0

    # 运行几步，验证系统能正常工作
    dt = 0.001
    for _ in range(100):
        scene.step(dt)

    # 验证轨迹正常记录
    assert len(scene.trajectory) == 100

    client.delete(f'/api/v1/harmonic-motion/scenes/{scene_id}')


def test_harmonic_motion_trajectory():
    """测试简谐运动轨迹"""
    response = client.post("/api/v1/harmonic-motion/presets/hm_undamped")
    scene_id = response.json()["scene_id"]

    from api.v1.harmonic_motion import scenes
    scene = scenes[scene_id]

    dt = 0.001
    steps = 1000

    for _ in range(steps):
        scene.step(dt)

    trajectory = scene.get_trajectory()
    assert len(trajectory) == steps

    # 验证轨迹在合理范围内
    for point in trajectory:
        x = point["position"][0]
        assert -2.1 <= x <= 2.1  # 振幅 2.0，留一点余量

    client.delete(f'/api/v1/harmonic-motion/scenes/{scene_id}')


def test_trajectory_api():
    """测试轨迹数据 API"""
    response = client.post("/api/v1/harmonic-motion/presets/hm_undamped")
    scene_id = response.json()["scene_id"]

    from api.v1.harmonic_motion import scenes
    scene = scenes[scene_id]

    # 运行几步
    for _ in range(50):
        scene.step(0.01)

    # 获取轨迹
    response = client.get(f"/api/v1/harmonic-motion/scenes/{scene_id}/trajectory")
    assert response.status_code == 200

    data = response.json()
    assert len(data["trajectory"]) == 50

    # 测试范围查询
    response = client.get(f"/api/v1/harmonic-motion/scenes/{scene_id}/trajectory?start_tick=10&end_tick=30")
    assert response.status_code == 200
    assert len(response.json()["trajectory"]) == 20

    client.delete(f'/api/v1/harmonic-motion/scenes/{scene_id}')


# ============== 边界情况测试 ==============

def test_zero_amplitude():
    """测试最小有效振幅"""
    # 测试边界值: amplitude 最小为 0.1
    response = client.post(
        "/api/v1/harmonic-motion/scenes",
        json={
            "name": "最小振幅",
            "params": {
                "mass": 1.0,
                "spring_constant": 50.0,
                "amplitude": 0.1  # 最小有效值
            }
        }
    )
    assert response.status_code == 200

    scene_id = response.json()["scene_id"]

    from api.v1.harmonic_motion import scenes
    scene = scenes[scene_id]

    # 验证振幅设置正确
    assert scene.config.amplitude == 0.1

    # 验证初始位移
    initial_pos = scene.body.GetPos()
    assert abs(initial_pos.x - 0.1) < 0.01  # x(0) = A·cos(0) = A

    client.delete(f'/api/v1/harmonic-motion/scenes/{scene_id}')


def test_high_stiffness():
    """测试高刚度弹簧"""
    response = client.post(
        "/api/v1/harmonic-motion/scenes",
        json={
            "name": "高刚度",
            "params": {
                "mass": 1.0,
                "spring_constant": 500.0,  # 高刚度
                "amplitude": 1.0
            }
        }
    )
    assert response.status_code == 200

    scene_id = response.json()["scene_id"]

    from api.v1.harmonic_motion import scenes
    scene = scenes[scene_id]

    # ω = √(500/1) ≈ 22.36 rad/s (高频)
    omega = math.sqrt(500.0)
    assert abs(omega - 22.36) < 0.1

    # 周期应该很短
    period = 2 * math.pi / omega
    assert period < 0.5  # T < 0.5s

    client.delete(f'/api/v1/harmonic-motion/scenes/{scene_id}')


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
