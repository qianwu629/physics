---
name: chrono_user_guide
description: 当在对话中提及chrono这个关键词，或者要进行物理计算时调用此skill

---

# Chrono 使用指南

## 概述

**Project Chrono** 是一个高性能多物理场仿真引擎，用于建模复杂的机械系统。它通过 C++ 和 Python API 提供刚体动力学、碰撞检测、有限元分析、车辆动力学、传感器仿真等功能。

**核心原理**: Chrono 通过使用数值积分求解微分方程来模拟机械系统的时间演化，支持约束、接触、力和各种物理现象。

## 使用场景

需要使用 Chrono 的场景：
- ⭐ 高精度刚体物理仿真（高中物理教学核心）
- ⭐ 碰撞检测与响应
- ⭐ 多体动力学（关节、约束、电机）
- ⭐ **自定义力场**（电磁场、重力场、区域力）- Physis 3 核心
- 车辆动力学仿真
- 有限元分析 (FEA)
- 并行 GPU 加速 DEM 仿真
- 与 CAD 工具集成（OpenCascade）
- 传感器仿真（相机、激光雷达、IMU）

## 快速参考

| 任务 | API 类/方法 | 文档链接 |
|------|-----------|---------------|
| ⭐ 创建物理系统 | `chrono.ChSystemNSC()` / `ChSystemSMC()` | [ChSystem](https://api.projectchrono.org/simulation_system.html#manual_ChSystem) |
| ⭐ 创建 3D 向量 | `chrono.ChVector3d(x,y,z)` | [ChVector3](https://api.projectchrono.org/classchrono_1_1_ch_vector3.html) |
| ⭐ 创建四元数 | `chrono.ChQuaterniond(w,x,y,z)` | [ChQuaternion](https://api.projectchrono.org/classchrono_1_1_ch_quaternion.html) |
| ⭐ 创建坐标系 | `chrono.ChCoordsysd(pos, rot)` | [ChCoordsys](https://api.projectchrono.org/classchrono_1_1_ch_coordsys.html) |
| ⭐ 创建变换帧 | `chrono.ChFrame(pos, rot)` | [ChFrame](https://api.projectchrono.org/classchrono_1_1_ch_frame.html) |
| ⭐ 创建刚体 | `chrono.ChBody()` | [ChBody](https://api.projectchrono.org/rigid_bodies.html) |
| ⭐ 创建盒子 | `chrono.ChBodyEasyBox()` | [ChBodyEasyBox](https://api.projectchrono.org/classchrono_1_1_ch_body_easy_box.html) |
| ⭐ 创建球体 | `chrono.ChBodyEasySphere()` | [ChBodyEasySphere](https://api.projectchrono.org/classchrono_1_1_ch_body_easy_sphere.html) |
| ⭐ 创建圆柱 | `chrono.ChBodyEasyCylinder()` | [ChBodyEasyCylinder](https://api.projectchrono.org/classchrono_1_1_ch_body_easy_cylinder.html) |
| ⭐ 旋转关节 | `chrono.ChLinkRevolute()` | [ChLinkRevolute](https://api.projectchrono.org/links.html) |
| ⭐ 旋转电机 | `chrono.ChLinkMotorRotationSpeed()` | [ChLinkMotorRotation](https://api.projectchrono.org/motors.html) |
| ⭐ 线性电机 | `chrono.ChLinkMotorLinearPosition()` | [ChLinkMotorLinear](https://api.projectchrono.org/motors.html) |
| ⭐ 添加力 | `chrono.ChForce` | [ChForce](https://api.projectchrono.org/loads.html) |
| ⭐ 时间积分 | `system.DoStepDynamics(dt)` | [Time Steppers](https://api.projectchrono.org/simulation_system.html#time_steppers) |
| ⭐ 碰撞形状 | `ChCollisionShape*` | [Collisions](https://api.projectchrono.org/collisions.html) |
| ⭐ 碰撞材料 | `ChContactMaterialNSC/SMC` | [Collision Materials](https://api.projectchrono.org/collisions.html#collision_materials) |
| ⭐ ChFunction | `chrono.ChFunction_*` | [ChFunction](https://api.projectchrono.org/mathematical_objects.html#ChFunction_objects) |

---

# Chrono 核心文档结构

## 安装与构建

### Install and build Chrono
[官方文档](https://api.projectchrono.org/tutorial_install_chrono.html)

Chrono 支持多种安装方式：
1. **从源码构建** - 适用于需要自定义功能的开发者
2. **Conda 包安装** - 推荐方式，快速安装预编译版本
3. **Docker 镜像** - 容器化部署

### Build a project
[官方文档](https://api.projectchrono.org/tutorial_install_project.html)

创建使用 Chrono 的外部项目步骤：
1. 配置 CMakeLists.txt
2. 链接 Chrono 库
3. 设置包含路径

### Introduction to Modules
[官方文档](https://api.projectchrono.org/modularity.html)

Chrono 采用模块化架构：
- `Chrono::Core` - 核心物理引擎
- `Chrono::Vehicle` - 车辆仿真
- `Chrono::Sensor` - 传感器仿真
- `Chrono::FEA` - 有限元分析
- `Chrono::Cascade` - CAD 集成
- `Chrono::Parser` - 文件解析
- `Chrono::Modal` - 模态分析
- `Chrono::MATLAB` - MATLAB 接口
- `Chrono::Python` - Python 绑定 (PyChrono)

---

## 数学对象 (Mathematical Objects)

[官方文档](https://api.projectchrono.org/mathematical_objects.html)

### Linear Algebra (线性代数)

Chrono 使用 **Eigen3** 库处理矩阵和向量运算：

**矩阵类型**:
- `ChMatrixDynamic<N>` - 动态大小矩阵
- `ChMatrixNM<N,R,C>` - 固定大小矩阵 (R×C)
- `ChMatrix33<N>` - 3×3 旋转矩阵和惯性张量
- `ChVectorDynamic<N>` - 动态大小列向量
- `ChVectorN<N,L>` - 固定长度列向量
- `ChRowVectorDynamic<N>` - 动态大小行向量

```python
# PyChrono 线性代数示例
import pychrono as chrono
import numpy as np

# 创建矩阵
ma = chrono.ChMatrixDynamicd(4, 4)
mlist = [[1,2,3,4], [5,6,7,8], [9,10,11,12], [13,14,15,16]]
ma.SetMatr(mlist)

# 转换为 NumPy 数组
npmat = np.asarray(ma.GetMatr())

# 使用 NumPy 进行特征值分解
w, v = np.linalg.eig(npmat)
```

### ⭐ ChFunction Objects

ChFunction 用于表示 y = f(x) 函数，在 Chrono 中广泛用于：
- 电机运动曲线
- 力的变化规律
- 位置/速度控制

**预定义函数类型**:

| 函数类 | 用途 | 关键方法 |
|--------|------|----------|
| `ChFunctionConst` | 常数函数 f(x)=c | `SetVal(c)` |
| `ChFunctionRamp` | 线性函数 f(x)=a+bx | `SetStartVal(a)`, `SetAngularCoeff(b)` |
| `ChFunctionSine` | 正弦函数 | `SetAmplitude()`, `SetFrequency()`, `SetPhase()` |
| `ChFunctionSequence` | 分段函数 | `InsertPoint(x, f(x))` |
| `ChFunctionRepeat` | 重复函数 | `SetFunction()`, `Set repetitions()` |
| `ChFunctionPoly` | 多项式 | `SetCoeff()` |
| `ChFunctionDerive` | 数值导数 | `SetFunction()` |

```python
# ChFunction 示例
import pychrono as chrono

# 常数函数 - 恒定速度
f_const = chrono.ChFunctionConst(3.14)  # 3.14 rad/s

# 线性函数 - 匀加速运动
f_ramp = chrono.ChFunctionRamp()
f_ramp.SetStartVal(0)      # 初始值
f_ramp.SetAngularCoeff(0.1)  # 斜率

# 正弦函数 - 周期运动
f_sine = chrono.ChFunctionSine()
f_sine.SetAmplitude(2)     # 振幅
f_sine.SetFrequency(1.5)   # 频率

# 用于电机
motor = chrono.ChLinkMotorRotationSpeed()
motor.SetSpeedFunction(f_const)  # 设置速度函数

# 获取函数值
y = f_ramp.GetVal(10)     # f(10)
dy = f_ramp.GetDer(10)    # f'(10)
ddy = f_ramp.GetDer2(10)  # f''(10)
```

**自定义函数**:
```python
# 继承 ChFunction 创建自定义函数
class MyCustomFunction(chrono.ChFunction):
    def __init__(self):
        super().__init__()

    def GetVal(self, x):
        return x * x  # f(x) = x^2

    def GetDer(self, x):
        return 2 * x  # f'(x) = 2x

f_custom = MyCustomFunction()
```

### Quadrature (数值积分)

Chrono 提供 Gauss-Legendre 求积法计算数值积分：
- 1D 积分: ∫f(x)dx
- 2D 积分: ∫∫f(x,y)dxdy
- 3D 积分: ∫∫∫f(x,y,z)dxdydz

---

## 坐标系统 (Coordinate Systems)

[官方文档](https://api.projectchrono.org/coordinate_system.html)

Chrono 使用多种坐标表示类，推荐使用顺序：**ChFrame > ChCoordsys > 其他**

### Vectors (向量) ⭐

`ChVector3<N>` 表示 3D 空间中的点或方向。

**构造**:
```python
v1 = chrono.ChVector3d(1, 2, 3)      # 指定分量
v_null = chrono.VNULL                 # 零向量 (0,0,0)
v_x = chrono.VECT_X                   # X 单位向量 (1,0,0)
v_y = chrono.VECT_Y                   # Y 单位向量 (0,1,0)
v_z = chrono.VECT_Z                   # Z 单位向量 (0,0,1)
```

**操作**:
```python
v = chrono.ChVector3d(1, 2, 3)

# 访问分量 (Python 中直接访问属性，不需要括号)
x = v.x  # 1.0
y = v.y  # 2.0
z = v.z  # 3.0

# 向量运算
v2 = chrono.ChVector3d(4, 5, 6)
v_sum = v + v2          # 加法
v_diff = v - v2         # 减法
v_scaled = v * 10       # 标量乘法
v_length = v.Length()   # 模长
v_norm = v.GetNormalized()  # 单位化

# 点积和叉积
dot = v.Dot(v2)         # 点积
cross = v.Cross(v2)     # 叉积 (Chrono 方法)
# 或使用 numpy
import numpy as np
np_cross = np.cross([v.x, v.y, v.z], [v2.x, v2.y, v2.z])
```

**Eigen 互操作**:
```python
# 转换为 Eigen 向量
eigen_vec = v.eigen()  # 返回 Eigen::Vector3d
```

### Quaternions (四元数) ⭐

`ChQuaternion<N>` 表示旋转，**避免万向锁**。
格式: (w, x, y, z) - 标量 w 在前

**数学表示**:
```
q = {q0, q1, q2, q3}
q0 = cos(θ/2)
q1 = ux·sin(θ/2)
q2 = uy·sin(θ/2)
q3 = uz·sin(θ/2)
```

**构造**:
```python
# 指定分量
q = chrono.ChQuaterniond(1, 0, 0, 0)  # 单位四元数 (无旋转)

# 从轴-角构造
q = chrono.QuatFromAngleAxis(chrono.CH_PI/4, chrono.ChVector3d(0, 1, 0))  # 绕 Y 轴旋转 45°

# 从欧拉角构造
q = chrono.QuatFromAngleY(chrono.CH_PI/2)  # 绕 Y 轴旋转 90°
q = chrono.QuatFromAngleX(chrono.CH_PI/2)  # 绕 X 轴旋转 90°
q = chrono.QuatFromAngleZ(chrono.CH_PI/2)  # 绕 Z 轴旋转 90°

# 预定义四元数
q_unit = chrono.QUNIT                    # (1,0,0,0) 无旋转
q_z_to_x = chrono.Q_ROTATE_Z_TO_X        # Z 轴旋转到 X 轴
```

**操作**:
```python
q1 = chrono.ChQuaterniond(1, 0, 0, 0)
q2 = chrono.QuatFromAngleY(chrono.CH_PI/4)

# 旋转向量
v = chrono.ChVector3d(1, 0, 0)
v_rotated = q2.Rotate(v)  # 绕 Y 轴旋转向量

# 四元数乘法 (连接旋转)
q_combined = q1 % q2     # 等价于 q1 * q2
q_conjugate = ~q1        # 共轭

# 左到右连接 (更直观)
q_result = q1 >> q2     # 与 q1 % q2 相同

# 获取轴-角
angle = q2.GetAngle()        # 旋转角度 (弧度)
axis = q2.GetAxis()         # 旋转轴
```

### Rotation Matrices (旋转矩阵)

`ChMatrix33<N>` 表示 3×3 旋转矩阵。

```python
# 单位矩阵
R = chrono.ChMatrix33d(1)  # 或 ChMatrix33d.Identity()

# 从四元数构造
q = chrono.QuatFromAngleY(chrono.CH_PI/2)
R = chrono.ChMatrix33d(q)  # 四元数转矩阵

# 从轴-角构造
R = chrono.ChMatrix33d()
R.SetFromAngleAxis(chrono.CH_PI/2, chrono.ChVector3d(0, 1, 0))

# 矩阵运算
R2 = chrono.ChMatrix33d(1)
R_combined = R * R2  # 矩阵乘法

# 旋转向量
v = chrono.ChVector3d(1, 0, 0)
v_rotated = R * v
```

### ChCoordsys (坐标系)

轻量级坐标系，包含位置 + 旋转：
```python
coordsys = chrono.ChCoordsysd(
    chrono.ChVector3d(1, 2, 3),      # 位置
    chrono.ChQuaterniond(1, 0, 0, 0)  # 旋转 (单位四元数)
)

# 访问
pos = coordsys.pos        # ChVector3d
rot = coordsys.rot        # ChQuaterniond
```

### ⭐ ChFrame (变换帧)

最常用的坐标系类，包含位置 + 旋转 + 旋转矩阵（性能优化）。

**构造**:
```python
# 从位置和旋转构造
frame = chrono.ChFrame(
    chrono.ChVector3d(1, 2, 3),
    chrono.ChQuaterniond(1, 0, 0, 0)
)

# 从 ChCoordsys 构造
coordsys = chrono.ChCoordsysd(
    chrono.ChVector3d(1, 2, 3),
    chrono.ChQuaterniond(1, 0, 0, 0)
)
frame = chrono.ChFrame(coordsys)
```

**坐标变换**:
```python
# 点变换 (位置 + 旋转)
point_local = chrono.ChVector3d(1, 0, 0)
point_world = frame.TransformPointLocalToParent(point_local)
point_local_back = frame.TransformPointParentToLocal(point_world)

# 方向变换 (仅旋转)
direction_local = chrono.ChVector3d(1, 0, 0)
direction_world = frame.TransformDirectionLocalToParent(direction_local)

# 使用运算符 (更简洁)
point_world2 = frame * point_local  # 右到左
point_world3 = point_local >> frame  # 左到右 (推荐，更直观)
```

**帧变换连接**:
```python
frame_a = chrono.ChFrame(chrono.ChVector3d(1, 0, 0), chrono.QUNIT)
frame_b = chrono.ChFrame(chrono.ChVector3d(0, 1, 0), chrono.QUNIT)

# 组合变换 (c 到 a = b 到 a + c 到 b)
frame_c_to_a = frame_b >> frame_a  # 左到右 (推荐)
frame_c_to_a2 = frame_a * frame_b  # 右到左

# 逆变换
frame_a_to_b = frame_b.GetInverse()
frame_c_to_b = frame_c_to_a.TransformParentToLocal(frame_a_to_b)
```

**平移和旋转**:
```python
frame = chrono.ChFrame(chrono.ChVector3d(0, 0, 0), chrono.QUNIT)

# 平移 (原地修改)
frame >>= chrono.ChVector3d(1, 2, 3)  # 沿向量平移

# 旋转 (原地修改)
frame >>= chrono.QuatFromAngleY(chrono.CH_PI/2)  # 绕 Y 轴旋转

# 完全变换 (原地修改)
frame2 = chrono.ChFrame(chrono.ChVector3d(1, 0, 0), chrono.QUNIT)
frame >>= frame2  # 应用 frame2 的变换
```

### ChFrameMoving (运动坐标系)

包含速度和加速度信息的坐标系。

```python
frame_moving = chrono.ChFrameMoving()

# 设置位置和旋转
frame_moving.SetPos(chrono.ChVector3d(1, 2, 3))
frame_moving.SetRot(chrono.QUNIT)

# 设置速度 (局部坐标系或绝对坐标系)
frame_moving.SetPos_dt(chrono.ChVector3d(0.1, 0, 0))  # 线速度
frame_moving.SetWvel_loc(chrono.ChVector3d(0, 0, 0.1))  # 角速度 (局部)
frame_moving.SetWvel_par(chrono.ChVector3d(0, 0, 0.1))  # 角速度 (绝对)

# 设置加速度
frame_moving.SetPos_dtdt(chrono.ChVector3d(0.01, 0, 0))  # 线加速度
frame_moving.SetWacc_loc(chrono.ChVector3d(0, 0, 0.01))  # 角加速度 (局部)
```

**速度变换** (自动处理科氏加速度、向心加速度等):
```python
# 坐标系 b 相对于 a 的运动
X_ba = chrono.ChFrameMoving()
X_ba.SetPos(chrono.ChVector3d(1, 0, 0))
X_ba.SetWvel_par(chrono.ChVector3d(0, 0, 0.1))  # 绕 Z 轴旋转

# 坐标系 c 相对于 b 的运动
X_cb = chrono.ChFrameMoving()
X_cb.SetPos(chrono.ChVector3d(0, 1, 0))
X_cb.SetPos_dt(chrono.ChVector3d(0, 0.1, 0))

# 计算 c 相对于 a 的运动 (自动合成速度和加速度)
X_ca = X_cb >> X_ba  # 包含合成后的速度和加速度

# 获取合成速度
vel_c_to_a = X_ca.GetPos_dt()      # 线速度
angvel_c_to_a = X_ca.GetWvel_par()  # 角速度
```

### ChMarker (标记点)

[ChMarker 文档](https://api.projectchrono.org/classchrono_1_1_ch_marker.html)

附加到刚体上的跟随坐标系，随刚体运动但可以有相对运动。

```python
marker = chrono.ChMarker()
marker.SetBody(body)  # 附加到刚体
marker.SetPos(chrono.ChVector3d(0, 0, 1))  # 相对位置
body.AddMarker(marker)
```

---

## 刚体 (Rigid Bodies)

[官方文档](https://api.projectchrono.org/rigid_bodies.html)

### ⭐ ChBody - 基础刚体

`ChBody` 是所有刚体的基类，包含质量和惯性。

**重要**: 位置和旋转始终相对于**质心 (COM)**，可视化和碰撞形状相对于**参考系 (Ref)**。

```python
import pychrono as chrono

# 创建刚体
body = chrono.ChBody()

# 设置质量属性
body.SetMass(10.0)  # 质量
body.SetInertiaXX(chrono.ChVector3d(1, 1, 1))  # 对角惯性
body.SetInertiaXY(chrono.ChVector3d(0, 0, 0))  # 非对角惯性

# 设置状态
body.SetPos(chrono.ChVector3d(0, 5, 0))           # 位置
body.SetRot(chrono.QuatFromAngleY(chrono.CH_PI/4))  # 旋转
body.SetPos_dt(chrono.ChVector3d(1, 0, 0))        # 速度
body.SetRot_dt(chrono.ChVector3d(0, 0, 0.1))      # 角速度

# 固定刚体 (地面、墙壁等)
body.SetBodyFixed(True)

# 添加到系统
system.Add(body)

# 获取状态
pos = body.GetPos()        # 位置
vel = body.GetPosDt()      # 速度
acc = body.GetPosDt2()     # 加速度
rot = body.GetRot()        # 旋转 (四元数)
angvel = body.GetAngVelLocal()  # 角速度 (局部坐标系)
```

### ⭐ ChBodyEasy* - 预定义形状刚体

自动计算质量、惯性并创建可视化和碰撞形状。

| 类 | 形状 | 构造参数 |
|---|------|----------|
| `ChBodyEasyBox` | 盒子 | (size_x, size_y, size_z, density, visualize, collide, collision_mesh) |
| `ChBodyEasySphere` | 球体 | (radius, density, visualize, collide) |
| `ChBodyEasyCylinder` | 圆柱 | (radius, height, density, visualize, collide) |
| `ChBodyEasyConvexHull` | 凸包 | (points, density, visualize, collide) |
| `ChBodyEasyClusterOfSpheres` | 球簇 | (spheres, density, visualize, collide) |

```python
# 创建盒子地面
floor = chrono.ChBodyEasyBox(
    10,      # X 尺寸
    1,       # Y 尺寸
    10,      # Z 尺寸
    1000,    # 密度
    True,    # 可视化
    True,    # 碰撞
    False    # 碰撞网格 (简化碰撞模型)
)
floor.SetPos(chrono.ChVector3d(0, -0.5, 0))
floor.SetBodyFixed(True)  # 固定
system.Add(floor)

# 创建下落球体
sphere = chrono.ChBodyEasySphere(
    0.5,     # 半径
    1000,    # 密度
    True,    # 可视化
    True     # 碰撞
)
sphere.SetPos(chrono.ChVector3d(0, 5, 0))
sphere.SetPos_dt(chrono.ChVector3d(0.1, 0, 0))  # 初始速度
system.Add(sphere)
```

### ChBodyAuxRef - 带偏移参考系的刚体

用于质心与几何中心不重合的情况（如网格）。

```python
body_ref = chrono.ChBodyAuxRef(
    10.0,  # 质量
    chrono.ChVector3d(0, 0, 0),  # 质心偏移 (相对于 Ref)
    chrono.ChMatrix33d(1),        # 惯性张量
    chrono.ChVector3d(0, 5, 0),   # Ref 位置
    chrono.ChQuaterniond(1, 0, 0, 0)  # Ref 旋转
)
system.Add(body_ref)
```

### ⭐ 可视化和碰撞形状

手动添加可视化和碰撞形状：

```python
body = chrono.ChBody()
body.SetMass(10.0)
body.SetInertiaXX(chrono.ChVector3d(1, 1, 1))

# 添加可视化形状
vis_box = chrono.ChVisualShapeBox(1, 1, 1)
vis_box.SetColor(chrono.ChColor(0.2, 0.3, 1.0))  # RGB
body.AddVisualShape(vis_box)

# 添加碰撞形状
coll_mat = chrono.ChContactMaterialNSC()
coll_box = chrono.ChCollisionShapeBox(coll_mat, 1, 1, 1)
body.AddCollisionShape(coll_box)
body.EnableCollision(True)

system.Add(body)
```

---

## 约束与关节 (Links)

[官方文档](https://api.projectchrono.org/links.html)

### 关节快速参考

| ConDOF | 任务 | 类 | 说明 |
|--------|------|-----|------|
| 6 | 固定 | `ChLinkMateFix`, `ChLinkLockLock` | 完全固定 |
| 5 | ⭐ 旋转关节 | `ChLinkMateRevolute`, `ChLinkRevolute` | 绕 Z 轴旋转 |
| 5 | 滑动关节 | `ChLinkMatePrismatic`, `ChLinkLockPrism` | 沿 Z 轴平移 |
| 4 | 万向节 | `ChLinkUniversal` | 绕 X 和 Y 轴旋转 |
| 3 | ⭐ 球关节 | `ChLinkMateSpherical`, `ChLinkLockSpherical` | 固定平移，允许旋转 |
| 3 | 平面关节 | `ChLinkLockPlanar`, `ChLinkMatePlanar` | XY 平面内运动 |
| 2 | 平行 | `ChLinkMateParallel` | Z 轴平行 |
| 1 | 距离 | `ChLinkDistance` | 固定两点距离 |
| 1 | 齿轮 | `ChLinkLockGear` | 齿轮传动 |
| 1 | 齿条-齿轮 | `ChLinkMateRackPinion` | 齿条-齿轮传动 |

### ⭐ 基本关节使用

```python
import pychrono as chrono

# 创建两个刚体
body1 = chrono.ChBodyEasySphere(0.5, 10, True, True)
body1.SetPos(chrono.ChVector3d(0, 0, 0))

body2 = chrono.ChBodyEasyBox(1, 2, 0.5, 10, True, True)
body2.SetPos(chrono.ChVector3d(0, -1.5, 0))

system.Add(body1)
system.Add(body2)

# 旋转关节 (铰链)
joint_revolute = chrono.ChLinkRevolute()
joint_revolute.Initialize(
    body1, body2,
    chrono.ChVector3d(0, -1, 0)  # 关节位置
)
system.Add(joint_revolute)

# 球关节
joint_spherical = chrono.ChLinkMateSpherical()
joint_spherical.Initialize(
    body1, body2,
    chrono.ChVector3d(0, 0, 0),  # 关节位置
    chrono.ChVector3d(0, 0, 0),  # body1 上的点
    chrono.ChVector3d(0, 0, 0)   # body2 上的点
)
system.Add(joint_spherical)

# 滑动关节
joint_prismatic = chrono.ChLinkLockPrism()
joint_prismatic.Initialize(
    body1, body2,
    chrono.ChCoordsysd(  # 关节坐标系
        chrono.ChVector3d(0, 0, 0),
        chrono.QuatFromAngleY(0)
    )
)
system.Add(joint_prismatic)
```

### 关节限制和弹簧

```python
# 带限制的关节
joint_limit = chrono.ChLinkLockRevolute()
joint_limit.Initialize(body1, body2, chrono.ChVector3d(0, 0, 0))

# 设置旋转限制 (弧度)
joint_limit.SetLimitRotMinMax(-chrono.CH_PI/4, chrono.CH_PI/4)

# 设置弹簧-阻尼
joint_limit.SetSpringCoefficient(100)  # 弹簧系数
joint_limit.SetDampingCoefficient(5)   # 阻尼系数

system.Add(joint_limit)
```

---

## 电机 (Motors)

[官方文档](https://api.projectchrono.org/motors.html)

### 电机类型

| 类型 | 任务 | 类 |
|------|------|-----|
| ⭐ 旋转电机-位移 | `ChLinkMotorRotationAngle` | 施加角度 f(t) |
| ⭐ 旋转电机-速度 | `ChLinkMotorRotationSpeed` | 施加角速度 ω(t) |
| 旋转电机-力矩 | `ChLinkMotorRotationTorque` | 施加力矩 τ(t) |
| ⭐ 线性电机-位置 | `ChLinkMotorLinearPosition` | 施加位置 x(t) |
| ⭐ 线性电机-速度 | `ChLinkMotorLinearSpeed` | 施加速度 v(t) |
| 线性电机-力 | `ChLinkMotorLinearForce` | 施加力 F(t) |

### ⭐ 3D 旋转电机

```python
import pychrono as chrono

# 创建转子 (可旋转部件)
rotor = chrono.ChBodyEasyCylinder(0.1, 0.5, 1, True, True)
rotor.SetPos(chrono.ChVector3d(0, 0, 0))
rotor.SetRot(chrono.QuatFromAngleX(chrono.CH_PI/2))  # 沿 Z 轴
system.Add(rotor)

# 创建定子 (固定部件)
stator = chrono.ChBody()
stator.SetBodyFixed(True)
system.Add(stator)

# 旋转电机 - 恒定速度
motor_speed = chrono.ChLinkMotorRotationSpeed()
motor_speed.Initialize(
    rotor, stator,
    chrono.ChFrame(chrono.ChVector3d(0, 0, 0))  # 电机位置
)

# 设置速度函数 (使用 ChFunction)
speed_func = chrono.ChFunctionConst(3.14)  # 3.14 rad/s
motor_speed.SetSpeedFunction(speed_func)

# 可选: 设置电机约束模式 (默认 REVOLUTE)
# motor_speed.SetSpindleConstraint(chrono.ChLinkMotorRotation.SPINDLE_REVOLUTE)

system.Add(motor_speed)

# 旋转电机 - 角度控制
motor_angle = chrono.ChLinkMotorRotationAngle()
motor_angle.Initialize(rotor, stator, chrono.ChFrame())
motor_angle.SetAngleFunction(chrono.ChFunctionConst(chrono.CH_PI/2))  # 旋转 90°
system.Add(motor_angle)

# 旋转电机 - 力矩控制
motor_torque = chrono.ChLinkMotorRotationTorque()
motor_torque.Initialize(rotor, stator, chrono.ChFrame())
motor_torque.SetTorqueFunction(chrono.ChFunctionConst(10))  # 10 N·m
system.Add(motor_torque)

# 获取电机状态
angle = motor_speed.GetMotorAngle()        # 当前角度 (rad)
angular_vel = motor_speed.GetMotorAngleDt()  # 角速度 (rad/s)
angular_acc = motor_speed.GetMotorAngleDt2() # 角加速度 (rad/s²)
```

### ⭐ 3D 线性电机

```python
# 创建滑块
slider = chrono.ChBodyEasyBox(0.5, 0.5, 0.5, 1, True, True)
slider.SetPos(chrono.ChVector3d(0, 0, 0))
system.Add(slider)

# 创建导轨 (固定)
rail = chrono.ChBody()
rail.SetBodyFixed(True)
system.Add(rail)

# 线性电机 - 位置控制
motor_pos = chrono.ChLinkMotorLinearPosition()
motor_pos.Initialize(
    slider, rail,
    chrono.ChFrame(chrono.ChVector3d(0, 0, 0), chrono.QuatFromAngleY(chrono.CH_PI/2))
)

# 设置位置函数 (使用 ChFunctionRamp 实现匀速运动)
pos_func = chrono.ChFunctionRamp(0, 0.1)  # x = 0 + 0.1*t
motor_pos.SetMotionFunction(pos_func)

# 可选: 设置导轨约束 (默认 PRISMATIC)
# motor_pos.SetGuideConstraint(chrono.ChLinkMotorLinear.GUIDE_PRISMATIC)

system.Add(motor_pos)

# 线性电机 - 速度控制
motor_speed = chrono.ChLinkMotorLinearSpeed()
motor_speed.Initialize(slider, rail, chrono.ChFrame())
motor_speed.SetSpeedFunction(chrono.ChFunctionConst(0.5))  # 0.5 m/s
system.Add(motor_speed)

# 线性电机 - 力控制
motor_force = chrono.ChLinkMotorLinearForce()
motor_force.Initialize(slider, rail, chrono.ChFrame())
motor_force.SetForceFunction(chrono.ChFunctionConst(10))  # 10 N
system.Add(motor_force)

# 获取电机状态
position = motor_pos.GetMotorPos()     # 当前位置 (m)
velocity = motor_pos.GetMotorPosDt()   # 速度 (m/s)
acceleration = motor_pos.GetMotorPosDt2()  # 加速度 (m/s²)
```

### 弹簧-阻尼器

```python
# 线性弹簧-阻尼器 (TSDA = Translational Spring-Damper Actuator)
spring = chrono.ChLinkTSDA()
spring.Initialize(
    body1, body2,
    chrono.ChVector3d(0, 0, 0),  # body1 上的点
    chrono.ChVector3d(0, 1, 0)   # body2 上的点
)
spring.SetSpringCoefficient(100)   # 弹簧系数 k (N/m)
spring.SetDampingCoefficient(5)    # 阻尼系数 c (N·s/m)
spring.SetRestLength(1)            # 自然长度 L0
system.Add(spring)

# 自定义力函数 (F = f(x, v, t))
class CustomSpringForce(chrono.ChLinkTSDA.ForceFunctor):
    def __call__(self, time, rest_length, deformation, velocity):
        # 非线性弹簧: F = k*x + c*x^3
        k = 100
        c = 10
        return k * deformation + c * deformation**3

spring.SetForceFunctor(CustomSpringForce())

# 旋转弹簧-阻尼器 (RSDA = Rotational Spring-Damper Actuator)
rsda = chrono.ChLinkRSDA()
rsda.Initialize(body1, body2, chrono.ChCoordsysd())
rsda.SetSpringCoefficient(10)  # 扭转弹簧系数 (N·m/rad)
rsda.SetDampingCoefficient(0.5)  # 扭转阻尼系数 (N·m·s/rad)
system.Add(rsda)
```

---

## 力与载荷 (Loads)

[官方文档](https://api.projectchrono.org/loads.html)

### ⭐ ChForce - 刚体力

仅适用于 `ChBody`，简单易用。

```python
import pychrono as chrono

body = chrono.ChBodyEasySphere(0.5, 1, True, True)
body.SetPos(chrono.ChVector3d(0, 5, 0))
system.Add(body)

# 创建力
force = chrono.ChForce()
force.SetMode(chrono.ChForce.FORCE)  # 或 TORQUE
force.SetForce(chrono.ChVector3d(10, 0, 0))  # 力向量
force.SetVpoint(chrono.ChVector3d(0, 0, 0))  # 施力点 (相对于质心)

# 使用 ChFunction 定义时变力
force.SetModulationFunction(chrono.ChFunctionRamp(0, 5))  # F = 5*t

body.AddForce(force)

# 获取合力
total_force = body.GetAppliedForce()  # ChVector3d
total_torque = body.GetAppliedTorque()  # ChVector3d
```

### ⭐ 自定义力场 - Physis 3 核心

实现电磁场、重力场等自定义力。

#### 电场力与洛伦兹力

```python
import pychrono as chrono
import numpy as np

class ElectromagneticSimulation:
    """电磁场仿真 - 洛伦兹力"""

    def __init__(self):
        self.system = chrono.ChSystemNSC()
        self.system.SetGravitation(chrono.ChVector3d(0, 0, 0))  # 关闭重力

        # 场定义
        self.efield = chrono.ChVector3d(1000, 0, 0)  # 电场 E (N/C)
        self.bfield = chrono.ChVector3d(0, 0, 1)      # 磁场 B (T)

        # 带电粒子: {body: charge}
        self.charged_particles = {}

    def add_charged_particle(self, mass, charge, position, velocity):
        """添加带电粒子"""
        body = chrono.ChBodyEasySphere(0.2, mass, True, False)
        body.SetPos(chrono.ChVector3d(*position))
        body.SetPos_dt(chrono.ChVector3d(*velocity))
        self.system.Add(body)
        self.charged_particles[body] = charge
        return body

    def apply_lorentz_force(self, dt):
        """应用洛伦兹力: F = q(E + v × B)"""
        for body, charge in self.charged_particles.items():
            vel = body.GetPos_dt()

            # 电场力: F_e = qE
            fe = self.efield * charge

            # 磁场力: F_m = q(v × B)
            v_np = np.array([vel.x, vel.y, vel.z])
            b_np = np.array([self.bfield.x, self.bfield.y, self.bfield.z])
            fm_np = charge * np.cross(v_np, b_np)
            fm = chrono.ChVector3d(fm_np[0], fm_np[1], fm_np[2])

            # 总力
            total_force = fe + fm
            acc = total_force / body.GetMass()

            # 手动积分 (欧拉法)
            new_vel = vel + acc * dt
            new_pos = body.GetPos() + new_vel * dt
            body.SetPos_dt(new_vel)
            body.SetPos(new_pos)

# 使用示例
sim = ElectromagneticSimulation()
electron = sim.add_charged_particle(
    mass=1.0, charge=1.0,
    position=[0, 0, 0],
    velocity=[10, 0, 0]
)

dt = 0.001
for _ in range(1000):
    sim.apply_lorentz_force(dt)
    print(f"位置: {electron.GetPos()}")
```

#### 区域限制的力场

```python
class RegionForce:
    """区域限制力场"""

    def __init__(self, force_vector, region_min, region_max):
        self.force = chrono.ChVector3d(*force_vector)
        self.region_min = chrono.ChVector3d(*region_min)
        self.region_max = chrono.ChVector3d(*region_max)

    def is_in_region(self, position):
        """检查位置是否在区域内"""
        return (self.region_min.x <= position.x <= self.region_max.x and
                self.region_min.y <= position.y <= self.region_max.y and
                self.region_min.z <= position.z <= self.region_max.z)

    def apply_if_in_region(self, body, dt):
        """如果在区域内则施加力"""
        if self.is_in_region(body.GetPos()):
            acc = self.force / body.GetMass()
            vel = body.GetPos_dt() + acc * dt
            body.SetPos_dt(vel)

# 创建区域力场 (x∈[0,5], y∈[-2,2], z∈[-2,2])
field = RegionForce(
    force_vector=[0, 10, 0],  # 向上推的力
    region_min=[0, -2, -2],
    region_max=[5, 2, 2]
)

# 仿真循环
dt = 0.01
while system.GetChTime() < 10:
    system.DoStepDynamics(dt)
    field.apply_if_in_region(body, dt)
```

### ChLoad - 高级载荷系统

适用于任何 `ChLoadable` 对象（刚体、FEA 节点、轴等）。

```python
# 创建载荷容器
load_container = chrono.ChLoadContainer()
system.Add(load_container)

# 两体之间力矩
load_torque = chrono.ChLoadBodyBodyTorque(
    bodyA, bodyB,
    chrono.ChVector3d(0, 10, 0),  # 力矩向量
    False  # 局部坐标系
)
load_container.Add(load_torque)

# 两体之间弹簧
load_spring = chrono.ChLoadBodyBodyBushingGeneric(
    bodyA, bodyB,
    chrono.ChVector3d(0, 0, 0),  # bodyA 上的点
    chrono.ChVector3d(0, 1, 0),   # bodyB 上的点
    chrono.ChMatrix33d(1),  # 刚度矩阵 K
    chrono.ChMatrix33d(1),  # 阻尼矩阵 R
    chrono.QUNIT  # 旋转
)
load_container.Add(load_spring)

# 自定义载荷 (继承 ChLoadCustom)
class MyCustomLoad(chrono.ChLoadCustom):
    def __init__(self, body):
        super().__init__(body)
        self.body = body

    def ComputeForce(self, time, body):
        # 自定义力
        return chrono.ChVector3d(0, -9.81 * body.GetMass(), 0)

    def ComputeTorque(self, time, body):
        return chrono.ChVector3d(0, 0, 0)

custom_load = MyCustomLoad(body)
load_container.Add(custom_load)
```

---

## 碰撞系统 (Collisions)

[官方文档](https://api.projectchrono.org/collisions.html)

### 碰撞系统类型

| 系统 | 描述 | 特点 |
|------|------|------|
| `ChSystemNSC` | Non-Smooth Contact | 硬接触，允许大时间步，需要 VI 求解器 |
| `ChSystemSMC` | Smooth Contact | 软接触，罚函数方法，需要小时间步 |

```python
# 创建系统时选择碰撞类型
system_nsc = chrono.ChSystemNSC()  # 非光滑接触 (推荐用于刚体)
system_smc = chrono.ChSystemSMC()  # 光滑接触 (推荐用于颗粒)
```

### 碰撞检测引擎

```python
# 设置碰撞检测引擎
system.SetCollisionSystemType(ChCollisionSystem.Type.BULLET)  # Bullet 引擎 (默认)
# system.SetCollisionSystemType(ChCollisionSystem.Type.MULTICORE)  # 多核引擎
```

### ⭐ 碰撞形状 (Collision Shapes)

| 形状类 | 几何 | 构造 |
|--------|------|------|
| `ChCollisionShapeSphere` | 球体 | `(material, radius)` |
| `ChCollisionShapeBox` | 盒子 | `(material, x, y, z)` |
| `ChCollisionShapeCylinder` | 圆柱 | `(material, radius, height)` |
| `ChCollisionShapeTriangleMesh` | 三角网格 | `(material, mesh, radius_swept)` |

```python
import pychrono as chrono

body = chrono.ChBody()
body.SetMass(1.0)
body.SetInertiaXX(chrono.ChVector3d(1, 1, 1))

# 创建碰撞材料 (NSC)
coll_mat_nsc = chrono.ChContactMaterialNSC()
coll_mat_nsc.SetFriction(0.5)       # 摩擦系数
coll_mat_nsc.SetRestitution(0.3)    # 恢复系数 (弹性)
coll_mat_nsc.SetRollingFriction(0.1)  # 滚动摩擦

# 创建碰撞材料 (SMC)
coll_mat_smc = chrono.ChContactMaterialSMC()
coll_mat_smc.SetYoungModulus(1e7)     # 杨氏模量 (Pa)
coll_mat_smc.SetPoissonRatio(0.3)     # 泊松比
coll_mat_smc.SetKn(1e5)               # 法向刚度
coll_mat_smc.SetGn(1e2)               # 法向阻尼
coll_mat_smc.SetKt(1e5)               # 切向刚度
coll_mat_smc.SetGt(1e2)               # 切向阻尼

# 添加碰撞形状
coll_sphere = chrono.ChCollisionShapeSphere(coll_mat_nsc, 0.5)
body.AddCollisionShape(coll_sphere)

# 或添加多个碰撞形状
coll_box = chrono.ChCollisionShapeBox(coll_mat_nsc, 1, 1, 1)
body.AddCollisionShape(coll_box)

# 启用碰撞
body.EnableCollision(True)

system.Add(body)
```

### ⭐ 碰撞家族 (Collision Families)

用于选择性碰撞：

```python
# 设置碰撞家族 (1-15)
body_a.GetCollisionModel()->SetFamily(1)
body_b.GetCollisionModel()->SetFamily(2)

# 不与特定家族碰撞
body_a.GetCollisionModel()->DisallowCollisionsWith(2)  # A 不与家族 2 碰撞

# 同家族内不碰撞
body_c.GetCollisionModel()->SetFamilyMask(1, 0)  # 家族 1 内部不碰撞
```

### 碰撞容差

```python
# 设置全局容差 (影响后续创建的碰撞形状)
chrono.ChCollisionModel.SetDefaultSuggestedEnvelope(0.001)   # 扩展
chrono.ChCollisionModel.SetDefaultSuggestedMargin(0.0005)     # 边距
```

### ⭐ 碰撞回调

```python
# 碰撞回调类
class ContactReporter(chrono.ReportContactCallback):
    def __init__(self):
        super().__init__()

    def OnReportContact(self, pA, pB, shapeA, shapeB, contactData):
        # 获取碰撞信息
        force = contactData.force  # 碰撞力
        point = contactData.point  # 碰撞点

        print(f"碰撞: {shapeA.GetName()} <-> {shapeB.GetName()}")
        print(f"  点: {point}, 力: {force.Length()}")
        return True  # 继续处理

# 注册回调
reporter = ContactReporter()
system.GetContactContainer().RegisterAllContactReporters(reporter)
```

---

## 仿真系统 (Simulation System)

[官方文档](https://api.projectchrono.org/simulation_system.html)

### ⭐ ChSystem - 仿真容器

```python
import pychrono as chrono

# 创建系统
system_nsc = chrono.ChSystemNSC()  # 非光滑接触
system_smc = chrono.ChSystemSMC()  # 光滑接触

# 设置重力
system.SetGravitation(chrono.ChVector3d(0, -9.81, 0))

# 设置重力加速度
g = system.GetGravitationalAcceleration()

# 添加/移除物体
system.Add(body)
system.Remove(body)

# 获取仿真时间
time = system.GetChTime()

# 获取物体数量
num_bodies = system.GetNumBodies()
num_links = system.GetNumLinks()
```

### ⭐ 时间步进器 (Time Steppers)

| 步进器 | 描述 | 精度 | 速度 |
|--------|------|------|------|
| `EULER_IMPLICIT_LINEARIZED` | 线性化隐式欧拉 | 1 阶 | ⭐⭐⭐ 最快 |
| `EULER_IMPLICIT` | 隐式欧拉 | 1 阶 | ⭐⭐ |
| `HHT` | Hilber-Hughes-Taylor | 2 阶 | ⭐ 高精度 |
| `NEWMARK` | Newmark-β | 1-2 阶 | ⭐ |

```python
# 设置时间步进器
system.SetTimestepperType(chrono.ChTimestepper.Type_EULER_IMPLICIT_LINEARIZED)

# 访问步进器并设置参数
timestepper = system.GetTimestepper()
if isinstance(timestepper, chrono.ChTimestepperHHT):
    timestepper.SetAlpha(-0.2)  # 数值阻尼参数 [-1/3, 0]
    timestepper.SetStepControl(True)  # 启用自适应步长
```

### ⭐ 求解器 (Solvers)

| 求解器 | 类型 | 描述 | 适用场景 |
|--------|------|------|----------|
| `PSOR` | 迭代 | 投影逐次超松弛 | 小问题，快速 ⭐⭐⭐ |
| `APGD` | 迭代 | 加速梯度下降 | 大问题，高精度 ⭐⭐ |
| `BARZILAIBORWEIN` | 迭代 | 梯度法 | 大质量比 ⭐⭐ |
| `MINRES` | 迭代 | 最小残差 | FEA 问题 ⭐ |
| `ADMM` | 直接 | 交替方向乘子法 | FEA + 碰撞 ⭐ |

```python
# 设置求解器
system.SetSolverType(chrono.ChSolver.Type_PSOR)

# 迭代求解器参数
solver = system.GetSolver()
solver.AsIterative().SetMaxIterations(400)  # 最大迭代次数
solver.AsIterative().SetTolerance(1e-6)      # 容差

# MINRES 求解器特定参数
if isinstance(solver, chrono.ChSolverMINRES):
    solver.SetDiagonalPreconditioning(True)
```

### ⭐ 其他仿真参数

```python
# 最大穿透恢复速度
system.SetMaxPenetrationRecoverySpeed(0.2)

# 最小反弹速度 (低于此速度设为零恢复系数)
system.SetMinBounceSpeed(0.1)

# 设置时间
system.SetChTime(0)

# 步进仿真
dt = 0.01
while system.GetChTime() < 10:
    system.DoStepDynamics(dt)

# 获取系统描述符
descriptor = system.GetSystemDescriptor()
```

---

## 可视化系统 (Visualization)

[官方文档](https://api.projectchrono.org/manual_visualization.html)

### 运行时可视化

**Irrlicht** (推荐用于调试):
```python
import pychrono.irrlicht as irr

application = irr.ChIrrApp(
    system,
    'Chrono 演示',
    irr.dimension2du(800, 600)
)

# 添加灯光和相机
application.AddTypicalLights()
application.AddCamera(irr.vector3df(5, 5, -10))

# 绑定和更新资源
application.AssetBindAll()
application.AssetUpdateAll()

# 渲染循环
while application.GetDevice().run():
    application.BeginScene()
    application.DrawAll()
    application.DoStep()  # 调用 system.DoStepDynamics(dt)
    application.EndScene()
```

**VSG** (现代 OpenGL):
```python
import pychrono.vsg as vsg

application = vsg.ChVisualSystemVSG()
application.Initialize()
application.AttachSystem(system)
application.AddCamera(chrono.ChVector3d(5, 5, -10))
application.AddGround()

while not application.GetClosed():
    application.Render()
    system.DoStepDynamics(dt)
```

### 离线渲染

**POVRay**:
```python
import pychrono.postprocess as post

# 创建 POV-Ray 后处理器
pov = post.ChPovRay()
pov.SetOutputScriptFile('render.pov')
pov.SetOutputDataFile('render.dat')
pov.Add(system)
pov.ExportData()
```

**Blender**:
```python
import pychrono.blender as blender

# 导出到 Blender
blender.Export(system, 'scene.blend')
```

---

## 有限元分析 (FEA)

[官方文档](https://api.projectchrono.org/manual_fea.html)

### FEA 基础

```python
import pychrono as chrono
import pychrono.fea as fea

# 创建网格
mesh = fea.ChMesh()
system.Add(mesh)

# 创建节点
nodeA = fea.ChNodeFEAxyz(chrono.ChVector3d(0, 0, 0))
nodeB = fea.ChNodeFEAxyz(chrono.ChVector3d(1, 0, 0))
nodeC = fea.ChNodeFEAxyz(chrono.ChVector3d(0, 1, 0))
nodeD = fea.ChNodeFEAxyz(chrono.ChVector3d(0, 0, 1))

mesh.AddNode(nodeA)
mesh.AddNode(nodeB)
mesh.AddNode(nodeC)
mesh.AddNode(nodeD)

# 设置节点质量
nodeA.SetMass(0.01)

# 创建材料
material = fea.ChContinuumElastic()
material.SetYoungModulus(0.01e9)  # 杨氏模量 (Pa)
material.SetPoissonRatio(0.3)      # 泊松比

# 创建单元 (四面体)
element = fea.ChElementTetraCorot_4()
element.SetNodes(nodeA, nodeB, nodeC, nodeD)
element.SetMaterial(material)

mesh.AddElement(element)
```

### 梁单元

```python
# 梁单元节点 (带旋转)
nodeA = fea.ChNodeFEAxyzrot(chrono.ChVector3d(0, 0, 0))
nodeB = fea.ChNodeFEAxyzrot(chrono.ChVector3d(1, 0, 0))

mesh.AddNode(nodeA)
mesh.AddNode(nodeB)

# 梁单元
beam = fea.ChElementBeamEuler()
beam.SetNodes(nodeA, nodeB)

# 梁截面
beam.SetSection(fe.CreateBeamSectionCircular(0.05))  # 半径 0.05m

# 材料
beam_material = fea.ChMaterialBeamEuler()
beam_material.SetYoungModulus(2e8)  # Pa
beam.SetMaterial(beam_material)

mesh.AddElement(beam)

# 固定节点
nodeA.SetFixed(True)

# 施加力
nodeB.SetForce(chrono.ChVector3d(0, -10, 0))
```

### 壳单元

```python
# 壳节点
nodeA = fea.ChNodeFEAxyz(chrono.ChVector3d(0, 0, 0))
nodeB = fea.ChNodeFEAxyz(chrono.ChVector3d(1, 0, 0))
nodeC = fea.ChNodeFEAxyz(chrono.ChVector3d(0, 1, 0))

mesh.AddNode(nodeA)
mesh.AddNode(nodeB)
mesh.AddNode(nodeC)

# 壳单元
shell = fea.ChElementShellANCF()
shell.SetNodes(nodeA, nodeB, nodeC)

# 材料和厚度
shell_material = fea.ChMaterialShellANCF()
shell_material.SetYoungModulus(1e7)
shell_material.SetPoissonRatio(0.3)
shell.SetThickness(0.01)
shell.SetMaterial(shell_material)

mesh.AddElement(shell)
```

---

## Chrono::Vehicle

[官方文档](https://api.projectchrono.org/manual_vehicle.html)

```python
import pychrono as chrono
import pychrono.vehicle as veh

# 创建系统
system = chrono.ChSystemNSC()
system.SetGravitation(chrono.ChVector3d(0, -9.81, 0))

# 创建车辆
hmmwv = veh.HMMWV_Full(system)
hmmwv.Initialize(chrono.ChCoordsysd(chrono.ChVector3d(0, 0, 0)))

# 创建驾驶员
driver = veh.ChDriver(hmmwv.GetVehicle())
driver.Initialize()

# 仿真循环
while ...:
    time = system.GetChTime()

    # 同步
    driver.Synchronize(time)
    driver.Advance(step)
    hmmwv.Synchronize(time, driver)
    hmmwv.Advance(step)

    # 步进
    system.DoStepDynamics(step)
```

---

## Chrono::Sensor

[官方文档](https://api.projectchrono.org/manual_sensor.html)

```python
import pychrono.sensor as sens

# 创建传感器管理器
manager = sens.ChSensorManager(system)

# 添加相机
camera = sens.ChCameraSensor(
    body,              # 父刚体
    5,                 # 更新频率 (Hz)
    chrono.ChFrame(chrono.ChVector3d(2, 1, 0), chrono.QUNIT),
    1280,              # 图像宽度
    720,               # 图像高度
    1.047              # 视场角 (弧度)
)
manager.AddSensor(camera)

# 添加激光雷达
lidar = sens.ChLidarSensor(
    body,
    10,                # 更新频率
    chrono.ChFrame(chrono.ChVector3d(0, 1, 0), chrono.QUNIT),
    90,                # 水平采样数
    30,                # 垂直采样数
    360,               # 水平视野 (度)
    30                 # 垂直视野 (度)
)
manager.AddSensor(lidar)

# 仿真循环
while ...:
    manager.Update()
    system.DoStepDynamics(dt)
```

---

## PyChrono 参考

### Python vs C++ 差异

[官方文档](https://api.projectchrono.org/pychrono_reference.html)

| 特性 | C++ | Python |
|------|-----|--------|
| 对象创建 | `new ChBody()` | `ChBody()` |
| 智能指针 | `std::shared_ptr<ChBody>` | 自动处理 |
| 向量分量 | `v.x()` | `v.x` (无括号) |
| 模板 | `ChVector<double>` | `ChVector3d` |

### 安装

[官方文档](https://api.projectchrono.org/pychrono_installation.html)

```bash
# 安装 Anaconda
conda create -n chrono python=3.12
conda activate chrono

# 安装 PyChrono (开发版)
conda install projectchrono::pychrono -c conda-forge

# 安装特定版本
conda install projectchrono::pychrono=9.0.1 -c conda-forge
```

### 导入

```python
import pychrono as chrono
import pychrono.irrlicht as irr
import pychrono.fea as fea
import pychrono.vehicle as veh
import pychrono.sensor as sens
```

---

## Physis 3 项目集成

### 项目结构

```
physis3/
├── chrono/                  # Chrono 引擎
│   └── bin/pychrono/        # Python 绑定
├── backend/
│   └── core/
│       ├── physics_engine.py       # 物理引擎封装
│       └── electromagnetic_engine.py  # 电磁场引擎
├── frontend/               # React + Three.js 前端
└── negotiate/              # 前后端接口规范
```

### 支持的场景

| 场景 | Chrono 功能 | 状态 |
|------|-------------|------|
| ⭐ 匀变速直线运动 | ChForce, ChFunction | ✅ 已实现 |
| ⭐ 电磁场运动 | ChForce + 自定义力场 | ✅ 已实现 |
| 抛体运动 | ChBody, 重力 | 🚧 开发中 |
| 圆周运动 | ChLinkRevolute, 旋转电机 | 🚧 开发中 |
| 简谐运动 | ChLinkTSDA | 🚧 计划中 |
| 碰撞 | ChCollisionShape | 🚧 计划中 |

### 后端 API 封装

```python
# backend/core/physics_engine.py
import pychrono as chrono
from typing import Dict, List, Tuple
import numpy as np

class PhysicsEngine:
    def __init__(self):
        self.system = chrono.ChSystemNSC()
        self.system.SetGravitation(chrono.ChVector3d(0, -9.81, 0))
        self.bodies = {}

    def create_body(self, name: str, shape: str, params: Dict):
        """创建刚体"""
        if shape == 'sphere':
            body = chrono.ChBodyEasySphere(
                params['radius'],
                params['mass'],
                True, True
            )
        elif shape == 'box':
            body = chrono.ChBodyEasyBox(
                params['size_x'], params['size_y'], params['size_z'],
                params['mass'], True, True
            )

        body.SetPos(chrono.ChVector3d(*params['position']))
        body.SetPos_dt(chrono.ChVector3d(*params.get('velocity', [0, 0, 0])))
        body.SetBodyFixed(params.get('fixed', False))

        self.system.Add(body)
        self.bodies[name] = body
        return body

    def step(self, dt: float):
        """步进仿真"""
        self.system.DoStepDynamics(dt)
        return self.system.GetChTime()

    def get_body_state(self, name: str) -> Dict:
        """获取刚体状态"""
        body = self.bodies[name]
        return {
            'position': [body.GetPos().x, body.GetPos().y, body.GetPos().z],
            'velocity': [body.GetPosDt().x, body.GetPos_dt().y, body.GetPos_dt().z],
            'rotation': [body.GetRot().e0, body.GetRot().e1, body.GetRot().e2, body.GetRot().e3],
            'angular_velocity': [body.GetWvelPar().x, body.GetWvelPar().y, body.GetWvelPar().z]
        }
```

---

## 完整示例

### 下落球体

```python
import pychrono as chrono
import pychrono.irrlicht as irr

# 创建系统
system = chrono.ChSystemNSC()
system.SetGravitation(chrono.ChVector3d(0, -9.81, 0))

# 创建地面
floor = chrono.ChBodyEasyBox(10, 1, 10, 1000, True, True)
floor.SetPos(chrono.ChVector3d(0, -0.5, 0))
floor.SetBodyFixed(True)
system.Add(floor)

# 创建下落球体
sphere = chrono.ChBodyEasySphere(0.5, 1.0, True, True)
sphere.SetPos(chrono.ChVector3d(0, 5, 0))
system.Add(sphere)

# 设置可视化
application = irr.ChIrrApp(system, 'Chrono 演示', irr.dimension2du(800, 600))
application.AddTypicalLights()
application.AddCamera(irr.vector3df(5, 5, -10))
application.AssetBindAll()
application.AssetUpdateAll()

# 仿真循环
dt = 0.01
while application.GetDevice().run():
    application.BeginScene()
    application.DrawAll()
    application.DoStep()
    application.EndScene()
```

### 单摆

```python
import pychrono as chrono
import pychrono.irrlicht as irr

# 创建系统
system = chrono.ChSystemNSC()
system.SetGravitation(chrono.ChVector3d(0, -9.81, 0))

# 创建支点 (固定)
ground = chrono.ChBody()
ground.SetBodyFixed(True)
system.Add(ground)

# 创建摆杆
rod = chrono.ChBodyEasyBox(0.1, 2, 0.1, 1, True, True)
rod.SetPos(chrono.ChVector3d(0, -1, 0))
system.Add(rod)

# 创建旋转关节
joint = chrono.ChLinkRevolute()
joint.Initialize(ground, rod, chrono.ChVector3d(0, 0, 0))
system.Add(joint)

# 可视化
application = irr.ChIrrApp(system, '单摆', irr.dimension2du(800, 600))
application.AddTypicalLights()
application.AddCamera(irr.vector3df(3, 2, -5))
application.AssetBindAll()
application.AssetUpdateAll()

# 仿真循环
dt = 0.01
while application.GetDevice().run():
    application.BeginScene()
    application.DrawAll()
    application.DoStep()
    application.EndScene()
```

### 匀加速直线运动

```python
import pychrono as chrono

# 创建系统 (关闭重力)
system = chrono.ChSystemNSC()
system.SetGravitation(chrono.ChVector3d(0, 0, 0))

# 创建物体
body = chrono.ChBodyEasySphere(0.5, 1, True, False)
body.SetPos(chrono.ChVector3d(0, 0, 0))
body.SetPos_dt(chrono.ChVector3d(1, 0, 0))  # 初始速度 1 m/s
system.Add(body)

# 添加恒定力 (F = ma, 假设 m=1kg, a=1m/s²)
force = chrono.ChForce()
force.SetMode(chrono.ChForce.FORCE)
force.SetForce(chrono.ChVector3d(1, 0, 0))  # 1 N
force.SetVpoint(chrono.ChVector3d(0, 0, 0))
body.AddForce(force)

# 仿真循环
dt = 0.01
for _ in range(100):
    system.DoStepDynamics(dt)
    pos = body.GetPos()
    vel = body.GetPos_dt()
    t = system.GetChTime()
    print(f"t={t:.2f}s, x={pos.x:.2f}m, v={vel.x:.2f}m/s")
```

### 电磁场回旋运动

```python
import pychrono as chrono
import numpy as np

# 创建系统 (关闭重力)
system = chrono.ChSystemNSC()
system.SetGravitation(chrono.ChVector3d(0, 0, 0))

# 场定义
efield = chrono.ChVector3d(0, 0, 0)  # 无电场
bfield = chrono.ChVector3d(0, 0, 1)  # B = (0, 0, 1) T

# 创建带电粒子
particle = chrono.ChBodyEasySphere(0.2, 1, True, False)
particle.SetPos(chrono.ChVector3d(0, 0, 0))
particle.SetPos_dt(chrono.ChVector3d(10, 0, 0))  # v0 = 10 m/s 沿 X 轴
charge = 1.0
system.Add(particle)

# 仿真循环
dt = 0.001
for i in range(1000):
    vel = particle.GetPos_dt()

    # 洛伦兹力: F = q(v × B)
    v_np = np.array([vel.x, vel.y, vel.z])
    b_np = np.array([bfield.x, bfield.y, bfield.z])
    f_np = charge * np.cross(v_np, b_np)

    # 手动积分
    acc_np = f_np / particle.GetMass()
    vel_np = v_np + acc_np * dt
    pos_np = np.array([particle.GetPos().x, particle.GetPos().y, particle.GetPos().z]) + vel_np * dt

    particle.SetPos_dt(chrono.ChVector3d(vel_np[0], vel_np[1], vel_np[2]))
    particle.SetPos(chrono.ChVector3d(pos_np[0], pos_np[1], pos_np[2]))

    if i % 100 == 0:
        print(f"t={i*dt:.2f}s, pos=({pos_np[0]:.2f}, {pos_np[1]:.2f}, {pos_np[2]:.2f})")
```

---

## 常见错误与配置

### 常见错误

| 错误 | 症状 | 解决方法 |
|------|------|----------|
| 忘记 `system.Add()` | 物体不参与仿真 | 始终调用 `system.Add(body)` |
| 未设置质量属性 | 崩溃或 NaN | 设置 `SetMass()` 和 `SetInertiaXX()` |
| 时间步长过大 | 不稳定或穿透 | 减小 dt 或使用隐式积分器 |
| 求解器迭代不足 | 关节违反 | 增加 `SetMaxIterations()` |
| 碰撞容差设置不当 | 穿透或抖动 | 调整 envelope 和 margin |

### 性能优化

```python
# 使用碰撞家族减少检测
body.SetCollisionFamily(chrono.CollisionFamily(1))
body.GetCollisionModel().DisallowCollisionsWith(2)

# 使用 Bullet 碰撞引擎
system.SetCollisionSystemType(chrono.CollisionSystem.Type.BULLET)

# 增加求解器迭代次数 (提高精度)
system.GetSolver().AsIterative().SetMaxIterations(400)

# 使用更快的求解器 (降低精度)
system.SetSolverType(chrono.ChSolver.Type_PSOR)

# 固定不运动的物体
body.SetBodyFixed(True)

# 简化碰撞形状 (使用球体代替网格)
```

### 求解器配置建议

| 场景 | 推荐求解器 | 参数 |
|------|-----------|------|
| 简单系统 | PSOR | 迭代 50-100 |
| 多关节系统 | APGD | 迭代 200-400 |
| 大质量比 | BARZILAIBORWEIN | 迭代 200-400 |
| FEA + 碰撞 | ADMM | 默认 |
| 高速碰撞 | SMC + 小时间步 | dt < 0.001 |

---

## 文档链接

### 核心文档
- [主页](https://api.projectchrono.org/)
- [API 参考](https://api.projectchrono.org/classes.html)
- [类索引](https://api.projectchrono.org/annotated.html)

### 用户手册
- [Chrono Core 手册](https://api.projectchrono.org/manual_core.html)
- [PyChrono 介绍](https://api.projectchrono.org/pychrono_introduction.html)
- [可视化](https://api.projectchrono.org/manual_visualization.html)
- [Chrono::Vehicle](https://api.projectchrono.org/manual_vehicle.html)
- [Chrono::Sensor](https://api.projectchrono.org/manual_sensor.html)
- [FEA 手册](https://api.projectchrono.org/manual_fea.html)

### 安装
- [PyChrono 安装](https://api.projectchrono.org/pychrono_installation.html)
- [构建 Chrono](https://api.projectchrono.org/tutorial_install_chrono.html)

### 教程
- [PyChrono 教程](https://api.projectchrono.org/tutorial_table_of_content_pychrono.html)
- [C++ 教程](https://api.projectchrono.org/tutorial_root.html)

### 专题
- [数学对象](https://api.projectchrono.org/mathematical_objects.html)
- [坐标系统](https://api.projectchrono.org/coordinate_systems.html)
- [刚体](https://api.projectchrono.org/rigid_bodies.html)
- [约束](https://api.projectchrono.org/links.html)
- [电机](https://api.projectchrono.org/motors.html)
- [载荷](https://api.projectchrono.org/loads.html)
- [碰撞](https://api.projectchrono.org/collisions.html)
- [仿真系统](https://api.projectchrono.org/simulation_system.html)

---

*本 skills 文档基于 Project Chrono 官方文档生成*
*更新日期: 2025-12-31*
*Chrono 版本: Development Branch*
*⭐ 标记表示 Physis 3 项目常用功能*
