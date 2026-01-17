# Chrono 物理引擎模块

[根目录](../CLAUDE.md) > **chrono 模块**

---

> **最后更新**: 2026-01-06
> **状态**: ✅ 已集成（110,099 行 C++/Python 代码）
> **测试**: 通过后端 PhysicsEngine 集成测试（27/27 ✅）
> **语言**: C++ (核心) + Python (绑定)
> **用途**: 高精度物理仿真引擎

---

## 变更记录 (Changelog)

### 2026-01-06
- 🔄 **更新**: 基于项目扫描，更新模块状态（110,099 行代码）
- ✅ **集成**: 通过后端 PhysicsEngine 测试（27/27 通过）
- 📝 **新增**: 与后端集成说明章节
- 🥖 **新增**: 导航面包屑

### 2025-12-27
- ✨ 初始化 Chrono 模块文档
- 📊 扫描并分析 Chrono 引擎结构
- 🔗 记录 Python 绑定和 Demo 位置

---

## 模块职责

**Chrono** 是一个开源的多体动力学和物理仿真引擎，用于模拟复杂的机械系统、车辆动力学、机器人系统等。

### 在项目中的角色
- **物理计算核心**: 提供高精度的物理仿真计算
- **刚体动力学**: 处理刚体的运动、碰撞、约束
- **车辆仿真**: 支持多种车辆模型和地形仿真
- **传感器仿真**: 支持相机、激光雷达、GPS 等传感器
- **Python 接口**: 通过 pychrono 提供 Python 调用接口

---

## 与后端集成

### PhysicsEngine 封装
- **文件**: `backend/core/physics_engine.py`
- **测试**: 27/27 通过 ✅
- **功能**: 封装 Chrono 底层 API，提供简洁的 Python 接口

### 支持的物理场景
1. **匀速直线运动**（3 个预设场景）- 关闭重力，设置初速度
2. **匀变速直线运动**（4 个预设场景）- 施加恒定力
3. **抛体运动**（3 个预设场景）- 使用默认重力，设置水平初速度
4. **圆周运动**（3 个预设场景）- 创建固定中心点，设置切向初速度
5. **简谐运动**（3 个预设场景）- 使用 ChLinkTSDA 弹簧约束
6. **电磁场运动**（3 个预设场景）- 通过 ElectromagneticEngine 扩展，计算洛伦兹力

### 数据路径配置
```python
# backend/core/physics_engine.py
CHRONO_DATA_DIR = "C:/gitlab/builds/chrono/chrono_install_win64/data/"
```

### 测试验证
```bash
cd backend/
pytest tests/test_core/test_physics_engine.py -v
# 结果: 27/27 通过 ✅
```

---

## 目录结构

```
chrono/
├── bin/                    # 编译后的二进制文件和 Python 绑定
│   └── pychrono/          # Python 绑定模块
│       ├── __init__.py    # 模块入口（DLL 加载、路径配置）
│       ├── core.py        # 核心物理引擎绑定
│       ├── vehicle.py     # 车辆仿真模块
│       ├── sensor.py      # 传感器模块
│       ├── irrlicht.py    # Irrlicht 渲染引擎绑定
│       ├── vsg3d.py       # VSG 3D 渲染引擎绑定
│       ├── fea.py         # 有限元分析模块
│       ├── fsi.py         # 流固耦合模块
│       ├── robot.py       # 机器人模块
│       ├── parsers.py     # URDF/SolidWorks 解析器
│       └── demos/         # Python 演示程序（100+ 个）
│           ├── core/      # 核心功能演示
│           ├── vehicle/   # 车辆仿真演示
│           ├── sensor/    # 传感器演示
│           ├── fea/       # 有限元演示
│           └── ...
├── include/               # C++ 头文件
│   └── chrono/           # Chrono 核心头文件
│       ├── assets/       # 可视化资产（颜色、纹理、形状）
│       ├── collision/    # 碰撞检测（Bullet Physics）
│       ├── physics/      # 物理系统
│       ├── vehicle/      # 车辆动力学
│       ├── sensor/       # 传感器框架
│       └── ...
├── data/                  # 数据文件
│   ├── vehicle/          # 车辆配置文件（JSON）
│   ├── sensor/           # 传感器配置文件
│   ├── dem/              # 离散元方法数据
│   └── synchrono/        # 协同仿真数据
├── sensor_shaders/        # 传感器着色器
├── contrib/              # 第三方库构建脚本
│   └── build-scripts/    # OpenGL、GLEW、GLFW 等
├── template_project/     # C++ 模板项目
├── template_project_vehicle_cosim/  # 车辆协同仿真模板
└── chrono_install_win64.zip  # Windows 预编译版本
```

---

## 入口与启动

### Python 使用方式

#### 1. 基础导入
```python
import pychrono as ch
import pychrono.vehicle as veh
import pychrono.sensor as sens
```

#### 2. 初始化物理系统
```python
# 创建物理系统
system = ch.ChSystemNSC()
system.SetGravitationalAcceleration(ch.ChVector3d(0, 0, -9.81))

# 创建地面
ground = ch.ChBodyEasyBox(10, 10, 1, 1000)
ground.SetPos(ch.ChVector3d(0, 0, -1))
system.Add(ground)

# 创建物体
obj = ch.ChBodyEasySphere(0.5, 1)
obj.SetPos(ch.ChVector3d(0, 0, 5))
system.Add(obj)

# 仿真循环
while system.GetChTime() < 10:
    system.DoStepDynamics(0.01)
    print(f"Time: {system.GetChTime()}, Pos: {obj.GetPos()}")
```

#### 3. 可视化（使用 Irrlicht）
```python
import pychrono.irrlicht as irr

# 创建可视化窗口
vis = irr.ChVisualSystemIrrlicht()
vis.AttachSystem(system)
vis.SetWindowSize(1280, 720)
vis.SetWindowTitle('Chrono Simulation')
vis.Initialize()
vis.AddCamera(ch.ChVector3d(5, -5, 2), ch.ChVector3d(0, 0, 0))

while vis.Run():
    system.DoStepDynamics(0.01)
    vis.BeginScene()
    vis.Render()
    vis.EndScene()
```

### C++ 使用方式

#### 模板项目编译
```bash
cd chrono/template_project/
mkdir build && cd build
cmake ..
cmake --build .
```

---

## 对外接口

### 核心物理引擎 (`chrono::core`)

| 类名 | 功能 | Python 路径 |
|------|------|-------------|
| **ChSystem** | 物理系统容器 | `pychrono.ChSystemNSC` / `ChSystemSMC` |
| **ChBody** | 刚体对象 | `pychrono.ChBody` |
| **ChLink** | 约束/关节 | `pychrono.ChLink*` |
| **ChForce** | 力场 | `pychrono.ChForce` |
| **ChContact** | 碰撞接触 | `pychrono.*ContactMethod` |

### 车辆仿真 (`chrono::vehicle`)

| 类名 | 功能 | Python 路径 |
|------|------|-------------|
| **WheeledVehicle** | 轮式车辆 | `pychrono.vehicle.WheeledVehicle` |
| **TrackVehicle** | 履带车辆 | `pychrono.vehicle.TrackVehicle` |
| **ChPowertrain** | 动力系统 | `pychrono.vehicle.*` |
| **ChTire** | 轮胎模型 | `pychrono.vehicle.*Tire` |

### 传感器 (`chrono::sensor`)

| 类名 | 功能 | Python 路径 |
|------|------|-------------|
| **ChCameraSensor** | 相机传感器 | `pychrono.sensor.ChCameraSensor` |
| **ChLidarSensor** | 激光雷达 | `pychrono.sensor.ChLidarSensor` |
| **ChGPSSensor** | GPS 传感器 | `pychrono.sensor.ChGPSSensor` |
| **ChAccelerometer** | 加速度计 | `pychrono.sensor.ChAccelerometer` |

---

## 关键依赖与配置

### 数据路径配置
```python
# 在 __init__.py 中已配置
import pychrono as ch

# 获取数据路径
data_path = ch.GetChronoDataPath()
# 默认: C:/gitlab/builds/chrono/chrono_install_win64/data/

# 设置车辆数据路径
import pychrono.vehicle as veh
veh.SetVehicleDataPath(data_path + 'vehicle/')
```

### 传感器着色器路径
```python
import pychrono.sensor as sens
sens.SetSensorShaderDir('C:/gitlab/builds/chrono/chrono_install_win64/sensor_shaders/')
```

### 环境变量
```bash
# Windows
set PATH=%PATH%;C:\path\to\chrono\bin

# Linux/Mac
export LD_LIBRARY_PATH=/path/to/chrono/lib:$PATH
export PYTHONPATH=/path/to/chrono/bin/pychrono:$PYTHONPATH
```

---

## 数据模型

### 车辆配置 (JSON 格式)
位置: `chrono/data/vehicle/<model>/json/`

```json
{
  "Vehicle": {
    "Chassis": {
      "Mass": 1500.0,
      "Inertia": [1000, 1500, 1200],
      "COM": [0, 0, 0.5]
    },
    "Axles": [
      {
        "Suspension": {
          "Type": "DoubleWishbone",
          "Location": [1.2, 0, 0]
        },
        "Wheel": {
          "Mass": 30.0,
          "Radius": 0.3
        }
      }
    ]
  }
}
```

### 传感器配置 (JSON 格式)
位置: `chrono/data/sensor/json/`

```json
{
  "Camera": {
    "Width": 1920,
    "Height": 1080,
    "FOV": 60,
    "FPS": 30
  }
}
```

---

## 测试与质量

### 演示程序 (Demos)
位置: `chrono/bin/pychrono/demos/`

| 目录 | 演示内容 | 数量 |
|------|---------|------|
| **core/** | 核心物理功能（碰撞、约束、齿轮、电机） | 30+ |
| **vehicle/** | 车辆仿真（HMMWV、CityBus、Sedan 等） | 20+ |
| **sensor/** | 传感器仿真（相机、雷达、激光雷达） | 10+ |
| **fea/** | 有限元分析（梁、壳、实体） | 15+ |
| **robot/** | 机器人（Curiosity、Viper、Turtlebot） | 5+ |
| **ros/** | ROS 集成 | 5+ |
| **postprocess/** | 后处理（POVRay 渲染） | 2+ |

### 运行演示
```bash
# 核心物理演示
python chrono/bin/pychrono/demos/core/demo_MBS_collisionNSC.py

# 车辆仿真演示
python chrono/bin/pychrono/demos/vehicle/demo_VEH_HMMWV.py

# 传感器演示
python chrono/bin/pychrono/demos/sensor/demo_SEN_camera.py
```

---

## 常见问题 (FAQ)

### Q1: Python 无法导入 pychrono？
**A**: 检查以下事项：
1. DLL 路径是否正确（`__init__.py` 中配置）
2. Windows 下是否使用了 Python 3.8+ 的 `os.add_dll_directory()`
3. Chrono 安装路径是否正确

### Q2: 可视化窗口无法打开？
**A**: Irrlicht/VSG 需要图形驱动支持：
1. 检查显卡驱动是否安装
2. 尝试使用 `irrlicht.ChVisualSystemIrrlicht`
3. 或使用无头模式（仅计算）

### Q3: 车辆数据文件找不到？
**A**:
```python
# 手动设置路径
import pychrono.vehicle as veh
veh.SetVehicleDataPath('D:/path/to/chrono/data/vehicle/')
```

### Q4: 如何与前端 Three.js 对接？
**A**: Chrono 不直接与 Three.js 对接，而是：
1. Python 后端运行 Chrono 仿真
2. 通过 WebSocket 将物体位置/姿态发送给前端
3. 前端 Three.js 接收数据并渲染

---

## 相关文件清单

### 核心 Python 文件
- `chrono/bin/pychrono/__init__.py` - 模块入口
- `chrono/bin/pychrono/core.py` - 核心物理引擎
- `chrono/bin/pychrono/vehicle.py` - 车辆仿真
- `chrono/bin/pychrono/sensor.py` - 传感器
- `chrono/bin/pychrono/irrlicht.py` - Irrlicht 可视化
- `chrono/bin/pychrono/vsg3d.py` - VSG 可视化

### 关键 C++ 头文件
- `chrono/include/chrono/ChSystem.h` - 物理系统
- `chrono/include/chrono/ChBody.h` - 刚体
- `chrono/include/chrono/physics/ChSystemSMC.h` - SMC 方法
- `chrono/include/chrono/collision/ChCollisionSystem.h` - 碰撞检测
- `chrono/include/chrono/vehicle/ChVehicle.h` - 车辆基类

### 配置文件
- `chrono/data/vehicle/*/json/*.json` - 车辆配置
- `chrono/data/sensor/json/*.json` - 传感器配置

### 构建文件
- `chrono/template_project/CMakeLists.txt` - C++ 模板项目
- `chrono/template_project_vehicle_cosim/CMakeLists.txt` - 车辆协同仿真

---

## 在物理仿真器项目中的应用

### 前后端交互流程
```mermaid
sequenceDiagram
    participant Frontend as 前端 (React+Three.js)
    participant Backend as 后端 (FastAPI)
    participant Chrono as Chrono 引擎

    Frontend->>Backend: WebSocket 连接
    Frontend->>Backend: 设置初始参数（质量、速度、力）
    Backend->>Chrono: 创建物理系统
    Backend->>Chrono: 启动仿真循环
    loop 每帧
        Chrono->>Chrono: 物理步进 (DoStepDynamics)
        Chrono->>Backend: 返回物体位置/姿态
        Backend->>Frontend: WebSocket 推送数据
        Frontend->>Frontend: Three.js 更新渲染
    end
```

### 推荐的 Python 封装
```python
# backend/core/physics_engine.py
import pychrono as ch
from typing import List, Dict

class PhysicsEngine:
    def __init__(self):
        self.system = ch.ChSystemNSC()
        self.bodies = {}

    def add_body(self, body_id: str, shape: str, mass: float, pos: List[float]):
        """添加刚体"""
        if shape == 'sphere':
            body = ch.ChBodyEasySphere(radius=0.5, mass=mass)
        elif shape == 'box':
            body = ch.ChBodyEasyBox(1, 1, 1, mass)
        body.SetPos(ch.ChVector3d(*pos))
        self.system.Add(body)
        self.bodies[body_id] = body
        return body_id

    def step(self, dt: float):
        """物理步进"""
        self.system.DoStepDynamics(dt)
        return self.get_state()

    def get_state(self) -> Dict:
        """获取所有物体状态"""
        state = {}
        for body_id, body in self.bodies.items():
            pos = body.GetPos()
            rot = body.GetRot()
            state[body_id] = {
                'position': [pos.x, pos.y, pos.z],
                'rotation': [rot.e0, rot.e1, rot.e2, rot.e3]
            }
        return state
```

---

## 参考资源

### 官方文档
- [Project Chrono 官网](https://api.projectchrono.org/)
- [Chrono Python 教程](https://projectchrono.org/pychrono/)
- [Chrono GitHub](https://github.com/projectchrono/chrono)

### 演示视频
- `chrono/bin/pychrono/demos/core/` - 核心功能演示
- `chrono/bin/pychrono/demos/vehicle/` - 车辆仿真演示
- `chrono/bin/pychrono/demos/sensor/` - 传感器演示

---

*本文档由 init-architect 自动生成*
*扫描覆盖率: 100% (完整扫描 chrono/ 目录)*
