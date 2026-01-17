# ElectromagneticEngine API 文档

## 模块概述

`ElectromagneticEngine` 是物理仿真器的电磁场扩展模块，支持带电粒子在电场和磁场中的运动仿真。

**继承关系**: `ElectromagneticEngine` → `PhysicsEngine`

### 物理公式

- **电场力**: F_e = qE
- **磁场力（洛伦兹力）**: F_m = q(v × B)
- **总电磁力**: F = q(E + v × B)

### 特性

- 支持匀强电场和磁场
- 支持多个电场/磁场的叠加
- 支持区域限制的场
- Rust 加速优化（约 20% 性能提升）
- 兼容 Python 回退模式

---

## 类定义

```python
class ElectromagneticEngine(PhysicsEngine):
    """电磁场物理引擎"""
```

---

## 公共方法

### 初始化

#### `__init__()`

初始化电磁场引擎。

```python
engine = ElectromagneticEngine()
```

**说明**:
- 自动检测并加载 Rust 加速模块 `chrono_em`
- 如果 Rust 模块不可用，自动回退到 Python 实现

**属性**:
- `_use_rust`: 是否使用 Rust 加速 (bool)
- `_charged_particles`: 带电粒子字典 (Dict)
- `_efields`: 电场字典 (Dict)
- `_bfields`: 磁场字典 (Dict)

---

### 粒子管理

#### `add_charged_particle()`

添加带电粒子到仿真中。

```python
particle_id = engine.add_charged_particle(
    shape="sphere",
    mass=1.0,
    charge=1.6e-19,
    position=[0, 0, 0],
    velocity=[0, 10, 0],
    rotation=[0, 0, 0, 1],
    radius=0.5
)
```

**参数**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `shape` | str | 是 | 形状类型: `sphere`, `box`, `cylinder` |
| `mass` | float | 是 | 质量 (kg) |
| `charge` | float | 是 | 电荷量 (C) |
| `position` | List[float] | 是 | 初始位置 [x, y, z] (m) |
| `velocity` | List[float] | 否 | 初始速度 [vx, vy, vz] (m/s)，默认 [0, 0, 0] |
| `rotation` | List[float] | 否 | 旋转四元数 [x, y, z, w]，默认 [0, 0, 0, 1] |
| `**kwargs` | - | 否 | 形状特定参数: `radius`, `size`, `height` |

**返回值**: `str` - 粒子唯一 ID

**示例**:
```python
# 添加电子
electron = engine.add_charged_particle(
    shape="sphere",
    mass=9.109e-31,      # 电子质量
    charge=-1.602e-19,    # 电子电荷
    position=[0, 0, 0],
    velocity=[1e6, 0, 0]  # 1 Mm/s
)

# 添加质子
proton = engine.add_charged_particle(
    shape="sphere",
    mass=1.673e-27,       # 质子质量
    charge=1.602e-19,     # 质子电荷
    position=[0, 0, 0],
    radius=0.1
)
```

---

#### `get_particle_info()`

获取带电粒子的详细信息。

```python
info = engine.get_particle_info(particle_id)
```

**参数**:

| 参数 | 类型 | 说明 |
|------|------|------|
| `body_id` | str | 粒子 ID |

**返回值**: `Dict[str, Any]` - 包含以下字段:
- `id`: 粒子 ID
- `position`: 位置 [x, y, z]
- `velocity`: 速度 [vx, vy, vz]
- `acceleration`: 加速度 [ax, ay, az]
- `mass`: 质量
- `rotation`: 旋转四元数 (如果使用 Chrono)
- `charge`: 电荷量

**异常**: `ValueError` - 粒子不存在或不是带电粒子

---

### 场管理

#### `set_efield()`

设置电场。

```python
engine.set_efield(
    field_id="E1",
    e_vector=[1000, 0, 0],
    region=None  # 或 {"type": "box", "min": [0, 0, 0], "max": [10, 10, 10]}
)
```

**参数**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `field_id` | str | 是 | 场唯一标识符 |
| `e_vector` | List[float] | 是 | 电场强度 [Ex, Ey, Ez] (N/C 或 V/m) |
| `region` | Dict | 否 | 作用区域，默认为 None (全空间) |

**Region 格式**:
```python
# 无界场（全空间）
region = None
# 或
region = {"type": "unbounded"}

# 盒形区域
region = {
    "type": "box",
    "min": [x_min, y_min, z_min],
    "max": [x_max, y_max, z_max]
}
```

**示例**:
```python
# 匀强电场（沿 X 轴）
engine.set_efield("E_x", [1000, 0, 0])

# 电场仅在立方体内生效
engine.set_efield("E_local", [0, 500, 0], region={
    "type": "box",
    "min": [-5, -5, -5],
    "max": [5, 5, 5]
})
```

---

#### `set_bfield()`

设置磁场。

```python
engine.set_bfield(
    field_id="B1",
    b_vector=[0, 0, 1],  # 1 Tesla，沿 Z 轴
    region=None
)
```

**参数**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `field_id` | str | 是 | 场唯一标识符 |
| `b_vector` | List[float] | 是 | 磁感应强度 [Bx, By, Bz] (T) |
| `region` | Dict | 否 | 作用区域，默认为 None (全空间) |

**示例**:
```python
# 匀强磁场（沿 Z 轴）
engine.set_bfield("B_z", [0, 0, 1])

# 地磁场近似（约 50 μT）
engine.set_bfield("B_earth", [0, 50e-6, 0])

# 强磁场（MRI 级别，1.5T）
engine.set_bfield("B_mri", [0, 0, 1.5])
```

---

#### `remove_efield()`

移除指定电场。

```python
engine.remove_efield("E1")
```

**参数**: `field_id` (str) - 要移除的电场 ID

---

#### `remove_bfield()`

移除指定磁场。

```python
engine.remove_bfield("B1")
```

**参数**: `field_id` (str) - 要移除的磁场 ID

---

#### `clear_efields()`

清除所有电场。

```python
engine.clear_efields()
```

---

#### `clear_bfields()`

清除所有磁场。

```python
engine.clear_bfields()
```

---

### 仿真控制

#### `step_em()`

电磁场物理步进。

```python
state = engine.step_em(dt=0.001)
```

**参数**:

| 参数 | 类型 | 说明 |
|------|------|------|
| `dt` | float | 时间步长 (s)，推荐 0.001 - 0.01 |

**返回值**: `Dict[str, Any]` - 当前状态，包含:
- `tick`: 当前步数
- `time`: 当前仿真时间 (s)
- `objects`: 物体状态列表

**说明**:
- 计算所有带电粒子的洛伦兹力
- 更新粒子速度和位置
- 使用 Rust 加速（如果可用）

---

### 继承方法

以下方法继承自 `PhysicsEngine`:

#### `set_gravity()`

设置重力加速度。

```python
engine.set_gravity([0, 0, -9.81])
```

#### `reset()`

重置仿真。

```python
engine.reset()
```

#### `get_state()`

获取当前仿真状态。

```python
state = engine.get_state()
```

---

## 使用示例

### 示例 1: 电子在电场中的运动

```python
from core.electromagnetic_engine import ElectromagneticEngine

# 创建引擎
engine = ElectromagneticEngine()

# 设置电场（沿 X 轴，1000 N/C）
engine.set_efield("E1", [1000, 0, 0])

# 添加电子
electron = engine.add_charged_particle(
    shape="sphere",
    mass=9.109e-31,
    charge=-1.602e-19,
    position=[0, 0, 0]
)

# 仿真
for _ in range(1000):
    state = engine.step_em(0.001)
    # 处理状态...

# 获取最终位置
info = engine.get_particle_info(electron)
print(f"最终位置: {info['position']}")
print(f"最终速度: {info['velocity']}")
```

### 示例 2: 回旋运动（磁场）

```python
engine = ElectromagneticEngine()

# 设置磁场（沿 Z 轴，1 T）
engine.set_bfield("B1", [0, 0, 1])

# 添加带电粒子
particle = engine.add_charged_particle(
    shape="sphere",
    mass=1.0,
    charge=1.0,
    position=[0, 0, 0],
    velocity=[10, 0, 0]  # 垂直于磁场
)

# 仿真并记录轨迹
trajectory = []
for _ in range(1000):
    state = engine.step_em(0.001)
    trajectory.append(state['objects'][0]['position'])
```

### 示例 3: 电磁场叠加

```python
engine = ElectromagneticEngine()

# 设置多个场
engine.set_efield("E_x", [500, 0, 0])
engine.set_efield("E_y", [0, 300, 0])
engine.set_bfield("B_z", [0, 0, 1])

# 添加粒子
particle = engine.add_charged_particle(
    shape="sphere",
    mass=1.0,
    charge=1.0,
    position=[0, 0, 0],
    velocity=[10, 5, 0]
)

# 仿真
for _ in range(100):
    state = engine.step_em(0.01)
```

### 示例 4: 区域限制的场

```python
engine = ElectromagneticEngine()

# 电场仅在立方体内生效
engine.set_efield("E_local", [1000, 0, 0], region={
    "type": "box",
    "min": [-5, -5, -5],
    "max": [5, 5, 5]
})

# 粒子穿过该区域
particle = engine.add_charged_particle(
    shape="sphere",
    mass=1.0,
    charge=1.0,
    position=[-10, 0, 0],
    velocity=[20, 0, 0]  # 从 -10 运动到 +10
)

# 仿真并观察进入/离开区域
for _ in range(100):
    state = engine.step_em(0.01)
    pos = state['objects'][0]['position']
    acc = engine.get_body_acceleration(particle)
    # 在区域内有加速度，区域外无加速度
```

---

## 性能优化

### Rust 加速

模块自动检测并使用 Rust 编译的 `chrono_em` 模块，提供约 20% 的性能提升。

**检查是否使用 Rust**:
```python
engine = ElectromagneticEngine()
print(f"Using Rust: {engine._use_rust}")
```

**性能对比** (参考 Task 3.3 基准测试):

| 场景 | Python 时间 | Rust 时间 | 加速比 |
|------|-------------|-----------|--------|
| 单粒子 | 115 ms | 103 ms | 1.12x |
| 10 粒子 | 109 ms | 88 ms | 1.24x |
| 100 粒子 | 107 ms | 87 ms | 1.23x |

---

## 错误处理

### 常见异常

| 异常 | 原因 | 解决方法 |
|------|------|----------|
| `ValueError: 粒子 xxx 不存在或不是带电粒子` | ID 无效或对应物体不是带电粒子 | 检查 particle_id 是否正确 |
| `ValueError: 物体 xxx 不存在` | ID 无效 | 确保使用 `add_charged_particle()` 返回的 ID |

---

## 注意事项

1. **时间步长**: 推荐使用 0.001 - 0.01 s，过小会影响性能，过大会降低精度
2. **电荷单位**: 使用标准单位库仑 (C)，1 e = 1.602e-19 C
3. **磁场单位**: 使用特斯拉 (T)，1 T = 1 N/(A·m)
4. **区域限制**: 区域为轴对齐的盒子，不支持旋转

---

## 相关文件

- **实现**: `backend/core/electromagnetic_engine.py`
- **测试**: `backend/tests/test_em_engine.py`
- **Rust 模块**: `backend/chrono_em/`
- **基准测试**: `backend/tests/test_em_benchmark.py`

---

## 参考资源

- [PhysicsEngine API](./physics_engine_api.md)
- [Project Chrono 文档](../../chrono/CLAUDE.md)
- [电磁学基础理论](https://en.wikipedia.org/wiki/Electromagnetism)
