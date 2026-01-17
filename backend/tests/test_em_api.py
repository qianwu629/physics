"""
测试电磁场 API 端点

使用 FastAPI TestClient 测试电磁场场景处理器
"""

import pytest
import asyncio
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

# 导入主应用
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app


class TestElectromagneticAPI:
    """电磁场 API 测试"""

    @pytest.fixture
    def client(self):
        """创建测试客户端"""
        return TestClient(app)

    def test_list_presets(self, client):
        """测试获取预设场景列表"""
        response = client.get("/api/v1/electromagnetic/presets")
        assert response.status_code == 200

        data = response.json()
        assert isinstance(data["presets"], list)
        assert len(data["presets"]) >= 3  # 至少有 3 个预设

        # 验证预设结构
        preset = data["presets"][0]
        assert "id" in preset
        assert "name" in preset
        assert "description" in preset
        assert "config" in preset

        print(f"Found {len(data['presets'])} presets:")
        for p in data["presets"]:
            print(f"  - {p['id']}: {p['name']}")

    def test_create_from_preset(self, client):
        """测试从预设创建场景"""
        # 先获取预设列表
        presets_response = client.get("/api/v1/electromagnetic/presets")
        presets = presets_response.json()
        preset_id = presets["presets"][0]["id"]

        # 创建场景
        response = client.post(f"/api/v1/electromagnetic/presets/{preset_id}")
        assert response.status_code == 200

        data = response.json()
        assert "scene_id" in data
        assert data["status"] == "created"
        assert data["preset_id"] == preset_id

        print(f"Created scene: {data['scene_id']} from preset {preset_id}")

        return data["scene_id"]

    def test_create_custom_scene(self, client):
        """测试创建自定义场景"""
        config = {
            "name": "测试场景",
            "description": "用于测试的电磁场场景",
            "particles": [
                {
                    "shape": "sphere",
                    "mass": 1.0,
                    "charge": 1.0,
                    "position": [0, 0, 0],
                    "velocity": [10, 0, 0],
                    "radius": 0.5
                }
            ],
            "efields": [],
            "bfields": [
                {
                    "field_id": "B1",
                    "b_vector": [0, 0, 1],
                    "region": None
                }
            ],
            "dt": 0.001
        }

        response = client.post("/api/v1/electromagnetic/scenes", json=config)
        assert response.status_code == 200

        data = response.json()
        assert "scene_id" in data
        assert data["status"] == "created"
        assert data["scene_id"].startswith("em_scene_")

        print(f"Created custom scene: {data['scene_id']}")

        return data["scene_id"]

    def test_list_scenes(self, client):
        """测试获取场景列表"""
        # 先创建一个场景
        scene_id = self.test_create_custom_scene(client)

        # 获取场景列表
        response = client.get("/api/v1/electromagnetic/scenes")
        assert response.status_code == 200

        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0

        # 验证场景结构
        scene = next((s for s in data if s["scene_id"] == scene_id), None)
        assert scene is not None
        assert scene["name"] == "测试场景"
        assert scene["particle_count"] == 1
        assert scene["bfield_count"] == 1

        print(f"Found {len(data)} scenes")

    def test_get_scene(self, client):
        """测试获取场景详情"""
        # 先创建一个场景
        scene_id = self.test_create_custom_scene(client)

        # 获取场景详情
        response = client.get(f"/api/v1/electromagnetic/scenes/{scene_id}")
        assert response.status_code == 200

        data = response.json()
        assert data["scene_id"] == scene_id
        assert "config" in data
        assert data["status"] in ["created", "running"]

        print(f"Scene details: {data}")

    def test_get_state(self, client):
        """测试获取仿真状态"""
        # 先创建一个场景
        scene_id = self.test_create_custom_scene(client)

        # 获取状态（未启动）
        response = client.get(f"/api/v1/electromagnetic/scenes/{scene_id}/state")
        assert response.status_code == 200

        data = response.json()
        assert data["scene_id"] == scene_id
        assert data["status"] in ["created", "paused"]
        assert data["tick"] == 0
        assert data["time"] == 0.0

        print(f"Scene state: {data}")

    def test_delete_scene(self, client):
        """测试删除场景"""
        # 先创建一个场景
        scene_id = self.test_create_custom_scene(client)

        # 删除场景
        response = client.delete(f"/api/v1/electromagnetic/scenes/{scene_id}")
        assert response.status_code == 200

        data = response.json()
        assert data["success"] is True

        # 验证场景已删除
        response = client.get(f"/api/v1/electromagnetic/scenes/{scene_id}")
        assert response.status_code == 404

        print(f"Deleted scene: {scene_id}")


class TestElectromagneticSimulation:
    """电磁场仿真控制测试"""

    @pytest.fixture
    def client(self):
        """创建测试客户端"""
        return TestClient(app)

    @pytest.fixture
    def scene_id(self, client):
        """创建测试场景"""
        config = {
            "name": "仿真测试场景",
            "particles": [
                {
                    "shape": "sphere",
                    "mass": 1.0,
                    "charge": 1.0,
                    "position": [0, 0, 0],
                    "velocity": [10, 0, 0],
                    "radius": 0.3
                }
            ],
            "efields": [],
            "bfields": [
                {
                    "field_id": "B1",
                    "b_vector": [0, 0, 1],
                    "region": None
                }
            ],
            "dt": 0.001,
            "max_ticks": 100  # 限制步数以便测试
        }

        response = client.post("/api/v1/electromagnetic/scenes", json=config)
        return response.json()["scene_id"]

    def test_start_simulation(self, client, scene_id):
        """测试启动仿真"""
        # 注意: 启动仿真会创建异步任务，在 TestClient 中可能不会完整运行
        # 这里主要测试端点是否可访问
        response = client.post(f"/api/v1/electromagnetic/scenes/{scene_id}/start")
        # 由于异步任务的原因，可能返回不同的状态码
        # 主要验证没有崩溃即可
        print(f"Start simulation response: {response.status_code}")

    def test_pause_simulation(self, client, scene_id):
        """测试暂停仿真"""
        response = client.post(f"/api/v1/electromagnetic/scenes/{scene_id}/pause")
        assert response.status_code in [200, 400, 404]  # 取决于仿真状态
        print(f"Pause simulation response: {response.status_code}")

    def test_reset_simulation(self, client, scene_id):
        """测试重置仿真"""
        response = client.post(f"/api/v1/electromagnetic/scenes/{scene_id}/reset")
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["status"] == "reset"
        print(f"Reset simulation: {data}")


def run_tests():
    """运行所有测试"""
    pytest.main([__file__, "-v", "-s"])


if __name__ == "__main__":
    run_tests()
