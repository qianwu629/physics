---
name: PhysX_guide
description: 使用 NVIDIA PhysX 引擎开发物理仿真、使用 Omniverse Physics Python API、实现刚体动力学、碰撞检测、场景查询、粒子系统或可变形体仿真时使用
---

# Omniverse PhysX 使用指南

## 概述

**Omniverse PhysX** (omni.physx) 是 NVIDIA PhysX SDK 在 Omniverse 平台中的封装实现，提供高性能的 GPU 加速物理仿真。它是 Omniverse Physics 的核心仿真引擎，支持刚体动力学、碰撞检测、关节约束、粒子系统和可变形体仿真。

**核心原理**: PhysX 使用基于脉冲的求解器处理刚体动力学，支持 CPU 和 GPU 并行计算，通过 USD (Universal Scene Description) 场景描述进行数据交换。

**官方文档**: https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/index.html

## 使用场景

需要使用 Omniverse PhysX 的场景：
- GPU 加速的高性能物理仿真
- 基于 USD 的工作流程集成
- 大规模刚体仿真（成千上万个物体）
- 实时碰撞检测与场景查询
- 关节约束的机械系统
- **粒子系统仿真**（流体、沙粒等）
- 可变形体仿真（软体、布料等）
- 与 Omniverse 其他模块的深度集成

## 快速参考

| 任务 | API 类/方法 | 文档链接 |
|------|-------------|-----------|
| 创建物理场景 | `UsdPhysics.Scene.Define()` | [Simulation Control](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/simulation_control/simulation_control.html) |
| 创建刚体 | `UsdPhysics.RigidBodyAPI.Apply()` | [Rigid Bodies](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/rigid_bodies_articulations/rigid_bodies.html) |
| 创建碰撞体 | `UsdPhysics.CollisionAPI.Apply()` | [Colliders](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/rigid_bodies_articulations/collision.html) |
| 创建关节 | `UsdPhysics.Joint.Define()` | [Joints](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/rigid_bodies_articulations/joints.html) |
| 创建机构 | `UsdPhysics.ArticulationRootAPI.Apply()` | [Articulations](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/rigid_bodies_articulations/articulations.html) |
| 仿真步进 | `get_physx_simulation_interface().simulate()` | [Simulation Stepping](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/simulation_control/simulation_control.html) |
| 场景查询 | `get_physx_scene_query_interface()` | [Scene Queries](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/extensions/runtime/source/omni.physx/docs/dev_guide/scene_queries.html) |
| 接触报告 | `PhysxSchema.PhysxContactReportAPI.Apply()` | [Contact Reports](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/extensions/runtime/source/omni.physx/docs/dev_guide/contact_reports.html) |
| 材料属性 | `UsdPhysics.MaterialAPI.Apply()` | [Material Properties](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/rigid_bodies_articulations/rigid_bodies.html) |
| 粒子系统 | `PhysxSchema.PhysxParticleSystemAPI.Apply()` | [Particles](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/particles/particles.html) |
| Python 接口 | `omni.physx` | [Python API](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/extensions/runtime/source/omni.physx/docs/api/python.html) |

## 仿真设置与配置

### 基础设置

```python
from pxr import Usd, UsdGeom, UsdPhysics, PhysxSchema, Gf
import omni.usd

# 创建 USD Stage
stage = omni.usd.get_context().get_stage()
UsdGeom.Xform.Define(stage, "/World")

# 创建物理场景
scene = UsdPhysics.Scene.Define(stage, "/physicsScene")

# 设置重力 (默认 -9.81 m/s²)
scene.CreateGravityDirectionAttr().Set(Gf.Vec3f(0.0, 0.0, -1.0))
scene.CreateGravityMagnitudeAttr().Set(9.81)

# 应用 PhysX 扩展配置
physxSceneAPI = PhysxSchema.PhysxSceneAPI.Apply(scene.GetPrim())

# 设置求解器类型
physxSceneAPI.CreateSolverTypeAttr().Set("TGS")  # 或 "PGS"

# 设置迭代次数
physxSceneAPI.CreateMaxPositionIterationCountAttr().Set(16)
physxSceneAPI.CreateMinPositionIterationCountAttr().Set(16)
physxSceneAPI.CreateMaxVelocityIterationCountAttr().Set(4)
physxSceneAPI.CreateMinVelocityIterationCountAttr().Set(4)
```

### ⭐ 单位设置（重要）

```python
# 设置单位系统
UsdGeom.SetStageUpAxis(stage, UsdGeom.Tokens.z)  # Z 轴向上
UsdGeom.SetStageMetersPerUnit(stage, 1.0)         # 1 单位 = 1 米
UsdPhysics.SetStageKilogramsPerUnit(stage, 1.0)   # 1 单位 = 1 千克
```

**注意**: 角度始终使用度数而非弧度！

### CPU/GPU 仿真模式

```python
# GPU 仿真（默认，适合大规模场景）
physxSceneAPI.CreateEnableGPUDynamicsAttr().Set(True)

# CPU 仿真（适合小规模场景）
physxSceneAPI.CreateEnableGPUDynamicsAttr().Set(False)
physxSceneAPI.CreateBroadphaseTypeAttr().Set("MBP")  # CPU 广相算法
```

## 刚体仿真

### 创建刚体

```python
from pxr import Usd, UsdGeom, UsdPhysics, Gf
import omni.usd

stage = omni.usd.get_context().get_stage()

# 方法 1: 创建动态刚体
rigidBodyPath = "/World/cube"
rigidBodyXform = UsdGeom.Xform.Define(stage, rigidBodyPath)
rigidBodyPrim = rigidBodyXform.GetPrim()

# 应用 RigidBodyAPI
rigidBodyAPI = UsdPhysics.RigidBodyAPI.Apply(rigidBodyPrim)

# 设置初始速度
rigidBodyAPI.CreateVelocityAttr().Set(Gf.Vec3f(10.0, 0.0, 0.0))  # m/s
rigidBodyAPI.CreateAngularVelocityAttr().Set(Gf.Vec3f(0.0, 0.0, 1.0))  # rad/s

# 添加碰撞几何
cubeGeom = UsdGeom.Cube.Define(stage, rigidBodyPath + "/collision")
cubeGeom.CreateSizeAttr(2.0)
UsdPhysics.CollisionAPI.Apply(cubeGeom.GetPrim())
```

### ⭐ 运动学刚体

```python
# 创建运动学刚体（由代码控制位置，但影响其他物体）
rigidBodyAPI.CreateKinematicEnabledAttr().Set(True)

# 运动学刚体的变换由仿真读取而非写入
```

### 禁用刚体

```python
# 禁用刚体，碰撞体变为静态
rigidBodyAPI.GetRigidBodyEnabledAttr().Set(False)
```

### 质量属性设置

```python
from pxr import UsdPhysics

# 方法 1: 直接设置质量
massAPI = UsdPhysics.MassAPI.Apply(rigidBodyPrim)
massAPI.CreateMassAttr().Set(10.0)  # kg

# 方法 2: 设置密度（自动计算质量）
massAPI.CreateDensityAttr().Set(1000.0)  # kg/m³

# 方法 3: 设置质心偏移
massAPI.CreateCenterOfMassAttr().Set(Gf.Vec3f(0.0, 0.0, 0.0))

# 方法 4: 设置惯性张量
massAPI.CreateDiagonalInertiaAttr().Set(Gf.Vec3f(1.0, 1.0, 1.0))
```

### ⭐ 读取刚体状态

```python
# USD 输出模式（默认）
from pxr import Usd, UsdGeom, Gf

stage = omni.usd.get_context().get_stage()
rbo_prim = stage.GetPrimAtPath("/World/cube")
xform = UsdGeom.Xformable(rbo_prim)

# 获取世界变换
transform_matrix = xform.ComputeLocalToWorldTransform(Usd.TimeCode.Default())
transform = Gf.Transform(transform_matrix)
pos = transform.GetTranslation()
quat = transform.GetRotation().GetQuat()

print(f"位置: {pos}")
print(f"旋转: {quat}")

# Fabric 输出模式（高性能）
from usdrt import Usd as UsdRt, Rt as UsdRtGeom

usdrt_stage = UsdRt.Stage.Attach(omni.usd.get_context().get_stage_id())
usdrt_prim = usdrt_stage.GetPrimAtPath("/World/Cube")
xformable = UsdRtGeom.Xformable(usdrt_prim)
xform_world = xformable.GetFabricHierarchyWorldMatrixAttr().Get()
position = xform_world.ExtractTranslation()
```

## 碰撞体配置

### 基础碰撞形状

```python
from pxr import UsdGeom, UsdPhysics, Gf

# 立方体
cube = UsdGeom.Cube.Define(stage, "/World/cube")
cube.CreateSizeAttr(2.0)
UsdPhysics.CollisionAPI.Apply(cube.GetPrim())

# 球体
sphere = UsdGeom.Sphere.Define(stage, "/World/Sphere")
sphere.CreateRadiusAttr(1.0)
UsdPhysics.CollisionAPI.Apply(sphere.GetPrim())

# 胶囊体
capsule = UsdGeom.Capsule.Define(stage, "/World/Capsule")
capsule.CreateRadiusAttr(0.5)
capsule.CreateHeightAttr(2.0)
capsule.CreateAxisAttr(UsdGeom.Tokens.y)  # "x", "y", 或 "z"
UsdPhysics.CollisionAPI.Apply(capsule.GetPrim())

# 圆柱体
cylinder = UsdGeom.Cylinder.Define(stage, "/World/Cylinder")
cylinder.CreateRadiusAttr(0.5)
cylinder.CreateHeightAttr(2.0)
cylinder.CreateAxisAttr(UsdGeom.Tokens.y)
UsdPhysics.CollisionAPI.Apply(cylinder.GetPrim())

# 圆锥体
cone = UsdGeom.Cone.Define(stage, "/World/Cone")
cone.CreateRadiusAttr(0.5)
cone.CreateHeightAttr(2.0)
UsdPhysics.CollisionAPI.Apply(cone.GetPrim())
```

### 网格碰撞体

```python
from pxr import UsdGeom

# 创建网格碰撞
mesh = UsdGeom.Mesh.Define(stage, "/World/Mesh")
mesh.CreateFaceVertexCountsAttr(vertexCounts)
mesh.CreateFaceVertexIndicesAttr(indices)
mesh.CreatePointsAttr(points)
mesh.CreateNormalsAttr(normals)

# 应用碰撞
collisionAPI = UsdPhysics.CollisionAPI.Apply(mesh.GetPrim())
meshCollisionAPI = UsdPhysics.MeshCollisionAPI.Apply(mesh.GetPrim())

# 设置碰撞近似类型
meshCollisionAPI.GetApproximationAttr().Set(UsdPhysics.Tokens.convexHull)
# 可选: "none", "meshSimplification", "convexHull", "convexDecomposition", "boundingSphere", "boundingCube"
```

### ⭐ 碰撞材料属性

```python
from pxr import UsdShade, UsdPhysics, PhysxSchema

# 创建材料
materialPath = "/World/physicsMaterial"
material = UsdShade.Material.Define(stage, materialPath)
materialPrim = material.GetPrim()

# 应用物理材料 API
materialAPI = UsdPhysics.MaterialAPI.Apply(materialPrim)
materialAPI.CreateStaticFrictionAttr(0.5)      # 静摩擦系数
materialAPI.CreateDynamicFrictionAttr(0.5)     # 动摩擦系数
materialAPI.CreateRestitutionAttr(0.3)         # 恢复系数（弹性）
materialAPI.CreateDensityAttr(1000.0)           # 密度 kg/m³

# 设置材料组合模式
physxMaterialAPI = PhysxSchema.PhysxMaterialAPI.Apply(materialPrim)
physxMaterialAPI.CreateFrictionCombineModeAttr().Set(PhysxSchema.Tokens.average)
# 可选: "average", "min", "multiply", "max"
physxMaterialAPI.CreateRestitutionCombineModeAttr().Set(PhysxSchema.Tokens.average)

# 绑定材料到刚体
bindingAPI = UsdShade.MaterialBindingAPI.Apply(rigidBodyPrim)
shadeMaterial = UsdShade.Material(materialPrim)
bindingAPI.Bind(shadeMaterial, UsdShade.Tokens.weakerThanDescendants, "physics")
```

### 兼容接触（柔性接触）

```python
# 设置柔性接触参数（使用弹簧-阻尼模型）
physxMaterialAPI.CreateCompliantContactStiffnessAttr().Set(10000.0)  # 刚度 N/m
physxMaterialAPI.CreateCompliantContactDampingAttr().Set(100.0)      # 阻尼 N·s/m
```

## 关节约束

### 关节基础

关节控制两个刚体之间的相对运动：

```python
from pxr import UsdPhysics, Sdf, Gf

# 创建关节
jointPath = "/World/revoluteJoint"
joint = UsdPhysics.RevoluteJoint.Define(stage, jointPath)

# 设置连接的两个刚体
joint.CreateBody0Rel().AddTarget(Sdf.Path("/World/body0"))
joint.CreateBody1Rel().AddTarget(Sdf.Path("/World/body1"))

# 设置关节局部坐标系
joint.CreateLocalPos0Attr().Set(Gf.Vec3f(0.0, 10.0, 0.0))  # body0 的关节位置
joint.CreateLocalRot0Attr().Set(Gf.Quatf(1.0))              # body0 的关节旋转
joint.CreateLocalPos1Attr().Set(Gf.Vec3f(0.0, 0.0, 0.0))   # body1 的关节位置
joint.CreateLocalRot1Attr().Set(Gf.Quatf(1.0))              # body1 的关节旋转

# 设置旋转轴
joint.CreateAxisAttr().Set(UsdPhysics.Tokens.y)  # "x", "y", 或 "z"
```

### 关节类型

| 类型 | USD 类 | 自由度 | 用途 |
|------|---------|--------|------|
| 固定关节 | `UsdPhysics.FixedJoint` | 0 | 完全固定两个物体 |
| 旋转关节 | `UsdPhysics.RevoluteJoint` | 1 旋转 | 铰链、门轴、轮子 |
| 移动关节 | `UsdPhysics.PrismaticJoint` | 1 平移 | 滑块、活塞 |
| 球关节 | `UsdPhysics.SphericalJoint` | 3 旋转 | 球窝连接、机械臂关节 |
| 距离关节 | `UsdPhysics.DistanceJoint` | 距离约束 | 保持固定距离 |
| D6 关节 | `UsdPhysics.Joint` (D6) | 可配置 | 通用 6DOF 约束 |

### D6 关节（通用关节）

```python
# 创建 D6 关节（可配置每个轴的约束）
d6Joint = UsdPhysics.Joint.Define(stage, "/World/d6Joint")
d6Joint.CreateBody0Rel().AddTarget(Sdf.Path("/World/body0"))
d6Joint.CreateBody1Rel().AddTarget(Sdf.Path("/World/body1"))

# 配置为移动关节（限制只有 Y 轴可以移动）
from pxr import UsdPhysics

lockedAxes = [
    UsdPhysics.Tokens.transX,  # 锁定 X 平移
    UsdPhysics.Tokens.transZ,  # 锁定 Z 平移
    UsdPhysics.Tokens.rotX,    # 锁定 X 旋转
    UsdPhysics.Tokens.rotY,    # 锁定 Y 旋转
    UsdPhysics.Tokens.rotZ     # 锁定 Z 旋转
]

for axis in lockedAxes:
    limitAPI = UsdPhysics.LimitAPI.Apply(d6Joint.GetPrim(), axis)
    limitAPI.CreateLowAttr(1.0)   # 下限 > 上限 表示锁定

# Y 轴可移动且有范围限制
limitAxis = UsdPhysics.Tokens.transY
limitAPI = UsdPhysics.LimitAPI.Apply(d6Joint.GetPrim(), limitAxis)
limitAPI.CreateLowAttr(-5.0)   # -5 米
limitAPI.CreateHighAttr(5.0)   # +5 米
```

### ⭐ 关节驱动

```python
# 为关节添加驱动（PD 控制器）
driveAPI = UsdPhysics.DriveAPI.Apply(d6Joint.GetPrim(), UsdPhysics.Tokens.transY)

# 设置驱动参数
driveAPI.CreateTypeAttr().Set(UsdPhysics.Tokens.acceleration)  # 或 "force"
driveAPI.CreateStiffnessAttr().Set(1000.0)   # 刚度 (N/m 或 Nm/rad)
driveAPI.CreateDampingAttr().Set(100.0)     # 阻尼 (N·s/m 或 Nm·s/rad)

# 设置目标
driveAPI.CreateTargetPositionAttr().Set(0.0)   # 目标位置 (米 或 弧度)
driveAPI.CreateTargetVelocityAttr().Set(1.0)   # 目标速度 (米/秒 或 弧度/秒)
```

### 关节限制与反弹

```python
from pxr import PhysxSchema

# 添加反弹效果
physxLimitAPI = PhysxSchema.PhysxLimitAPI.Apply(d6Joint.GetPrim(), limitAxis)
physxLimitAPI.CreateRestitutionAttr().Set(1.0)              # 完全弹性碰撞
physxLimitAPI.CreateBounceThresholdAttr().Set(0.1)          # 反弹阈值速度

# 柔性限制（弹簧-阻尼）
physxLimitAPI.CreateStiffnessAttr().Set(100.0)   # 限制刚度
physxLimitAPI.CreateDampingAttr().Set(10.0)      # 限制阻尼
```

## 机构系统

机构（Articulations）是使用**简化坐标**的树状关节系统，提供：
- 零关节误差
- 更好的质量比处理
- 更高的稳定性
- 更适合机器人仿真

```python
from pxr import UsdPhysics, PhysxSchema, Gf

# 方法 1: 创建浮动基座机构（如布娃娃）
rootBodyPath = "/World/rootBody"
rootBody = UsdGeom.Xform.Define(stage, rootBodyPath)
rootBodyPrim = rootBody.GetPrim()

# 应用刚体和机构根 API
UsdPhysics.RigidBodyAPI.Apply(rootBodyPrim)
UsdPhysics.ArticulationRootAPI.Apply(rootBodyPrim)  # 标记为机构根

# 设置初始状态（仅根链接支持）
rigidBodyAPI = UsdPhysics.RigidBodyAPI(rootBodyPrim)
rigidBodyAPI.CreateVelocityAttr().Set(Gf.Vec3f(0, 10, 0))
rigidBodyAPI.CreateAngularVelocityAttr().Set(Gf.Vec3f(0, 0, 10))

# 方法 2: 创建固定基座机构（如机械臂）
# 创建固定关节连接到世界
fixedJoint = UsdPhysics.FixedJoint.Define(stage, "/World/fixedJoint")
fixedJoint.CreateBody0Rel().AddTarget(Sdf.Path("/World/rootBody"))
UsdPhysics.ArticulationRootAPI.Apply(fixedJoint.GetPrim())  # 标记固定关节为根
```

### ⭐ 关节状态 API（仅机构）

```python
from pxr import PhysxSchema, UsdPhysics

# 设置机构关节的初始位置和速度
jointPrim = stage.GetPrimAtPath("/World/revoluteJoint")
jointStateAPI = PhysxSchema.JointStateAPI.Apply(jointPrim, UsdPhysics.Tokens.angular)
jointStateAPI.CreatePositionAttr().Set(45.0)     # 初始角度（度）
jointStateAPI.CreateVelocityAttr().Set(180.0)    # 初始角速度（度/秒）

# 读取关节状态
jointPosition = jointStateAPI.GetPositionAttr().Get()
jointVelocity = jointStateAPI.GetVelocityAttr().Get()
```

### 机构性能包络

```python
from omni.physx.bindings._physx import (
    PERF_ENV_API,
    PERF_ENV_ATTR_MAX_ACTUATOR_VELOCITY_ANGULAR,
    PERF_ENV_ATTR_VELOCITY_DEPENDENT_RESISTANCE_ANGULAR,
    PERF_ENV_ATTR_SPEED_EFFORT_GRADIENT_ANGULAR,
)

# 应用驱动
driveAPI = UsdPhysics.DriveAPI.Apply(jointPrim, UsdPhysics.Tokens.angular)
driveAPI.CreateMaxForceAttr().Set(100.0)  # 最大扭矩 Nm

# 应用性能包络
jointPrim.ApplyAPI(PERF_ENV_API, UsdPhysics.Tokens.angular)
jointPrim.CreateAttribute(
    PERF_ENV_ATTR_MAX_ACTUATOR_VELOCITY_ANGULAR,
    Sdf.ValueTypeNames.Float
).Set(180.0)  # 最大角速度 度/秒

jointPrim.CreateAttribute(
    PERF_ENV_ATTR_VELOCITY_DEPENDENT_RESISTANCE_ANGULAR,
    Sdf.ValueTypeNames.Float
).Set(0.5)  # 速度依赖阻力

jointPrim.CreateAttribute(
    PERF_ENV_ATTR_SPEED_EFFORT_GRADIENT_ANGULAR,
    Sdf.ValueTypeNames.Float
).Set(2.0)  # 速度-力梯度
```

## 仿真控制

### 仿真步进

```python
from omni.physx import get_physx_simulation_interface
from pxr import UsdUtils
import time

# 创建独立 Stage
stage = Usd.Stage.CreateInMemory()
cache = UsdUtils.StageCache.Get()
cache.Insert(stage)
stage_id = cache.GetId(stage).ToLongInt()

# 创建物理场景
scene = UsdPhysics.Scene.Define(stage, "/physicsScene")
# ... 添加物体 ...

# 附加 Stage（解析 USD 并创建 PhysX 对象）
get_physx_simulation_interface().attach_stage(stage_id)

# 仿真循环
dt = 1.0 / 60.0
current_time = 0.0
for i in range(1000):
    # 仿真（非阻塞）
    get_physx_simulation_interface().simulate(dt, current_time)

    # 获取结果（阻塞直到仿真完成）
    get_physx_simulation_interface().fetch_results()

    # USD 已自动更新
    current_time += dt

# 分离 Stage
get_physx_simulation_interface().detach_stage()
cache.Erase(stage)
```

### ⭐ 实时修改仿真

```python
# USD 修改（较慢，不推荐用于实时更新）
from pxr import Usd, UsdGeom, Gf

stage = omni.usd.get_context().get_stage()

# 创建新物体
rbo_prim = UsdGeom.Cube.Define(stage, "/World/newCube").GetPrim()
rbo_api = UsdPhysics.RigidBodyAPI.Apply(rbo_prim)
UsdPhysics.CollisionAPI.Apply(rbo_prim)

# 修改速度
rbo_api.GetVelocityAttr().Set(Gf.Vec3f(10.0, 0.0, 0.0))

# USDRT 修改（较快，推荐用于实时更新）
from usdrt import Usd as UsdRt, Gf as UsdRtGf

usdrt_stage = UsdRt.Stage.Attach(omni.usd.get_context().get_stage_id())
usdrt_prim = usdrt_stage.GetPrimAtPath("/World/Cube")
velocity_attr = usdrt_prim.GetAttribute("physics:velocity")
velocity_attr.Set(UsdRtGf.Vec3f(10.0, 0.0, 0.0))
```

### Fabric 配置（高性能）

```python
# 启用 Fabric（高性能数据交换）
from carb.settings import get_settings

settings = get_settings()
settings.set("/physics/fabricEnabled", True)

# 使用 Fabric 读取数据
from usdrt import Usd as UsdRt, Rt as UsdRtGeom
import warp as wp

usdrt_stage = UsdRt.Stage.Attach(omni.usd.get_context().get_stage_id())

# 创建选择（批量读取）
selection = usdrt_stage.SelectPrims(
    require_applied_schemas=["PhysicsRigidBodyAPI"],
    require_attrs=[
        (SdfRt.ValueTypeNames.Matrix4d, "omni:fabric:worldMatrix", UsdRt.Access.Read),
    ],
    device="cpu"
)

# 使用 Warp 处理
@wp.kernel()
def read_prims(world_matrices: wp.fabricarray(dtype=wp.mat44d)):
    i = wp.tid()
    pos = world_matrices[i][3]
    print(pos)

with wp.ScopedDevice("cpu"):
    world_matrices = wp.fabricarray(selection, "omni:fabric:worldMatrix")
    wp.launch(read_prims, dim=world_matrices.size, inputs=[world_matrices], device="cpu")
```

## 场景查询

场景查询用于检测场景状态，支持三种类型：

### 重叠查询

```python
from omni.physx import get_physx_scene_query_interface
import carb

# 检测与盒体重叠的物体
body_found = False

def report_overlap(overlapHit):
    global body_found
    print(f"重叠物体: {overlapHit.rigid_body}")
    if overlapHit.rigid_body == "/World/targetBody":
        body_found = True
        return False  # 停止查询
    return True

origin = carb.Float3(0.0, 0.0, 50.0)
extent = carb.Float3(100.0, 100.0, 100.0)
rotation = carb.Float4(0.0, 0.0, 0.0, 1.0)  # 四元数

get_physx_scene_query_interface().overlap_box(extent, origin, rotation, report_overlap, False)
```

### ⭐ 射线查询

```python
# 获取所有射线命中
def report_raycast(raycastHit):
    print(f"命中: {raycastHit.rigid_body} 在 {raycastHit.position}")
    print(f"法线: {raycastHit.normal}")
    print(f"距离: {raycastHit.distance}")
    return True

origin = carb.Float3(0.0, 1000.0, 0.0)
direction = carb.Float3(0.0, -1.0, 0.0)
distance = 1000.0

get_physx_scene_query_interface().raycast_all(origin, direction, distance, report_raycast)

# 获取最近的命中
hit_info = get_physx_scene_query_interface().raycast_closest(origin, direction, distance)
if hit_info['hit']:
    print(f"最近命中: {hit_info['rigidBody']} 在 {hit_info['position']}")
```

### 扫描查询

```python
# 沿方向扫描几何体
def report_sweep(sweepHit):
    print(f"扫描命中: {sweepHit.rigid_body} 在 {sweepHit.position}")
    return True

radius = 100.0
origin = carb.Float3(0.0, 1000.0, 0.0)
direction = carb.Float3(0.0, -1.0, 0.0)
distance = 1000.0

get_physx_scene_query_interface().sweep_sphere_all(radius, origin, direction, distance, report_sweep)
```

## 接触报告

```python
from pxr import PhysxSchema
from omni.physx import get_physx_simulation_interface
from omni.physx.bindings._physx import ContactEventType
import omni.physx.scripts.physicsUtils as physicsUtils

# 订阅接触报告事件
def on_contact_report_event(contact_headers, contact_data):
    for header in contact_headers:
        if header.type == ContactEventType.CONTACT_FOUND:
            print("接触发生!")
        elif header.type == ContactEventType.CONTACT_LOST:
            print("接触丢失!")
        elif header.type == ContactEventType.CONTACT_PERSIST:
            print("接触持续...")

        print(f"Actor0: {physicsUtils.intToSdfPath(header.actor0)}")
        print(f"Actor1: {physicsUtils.intToSdfPath(header.actor1)}")

        # 处理接触数据
        for i in range(header.contact_data_offset, header.contact_data_offset + header.num_contact_data):
            data = contact_data[i]
            print(f"  位置: {data.position}")
            print(f"  法线: {data.normal}")
            print(f"  冲量: {data.impulse}")

contact_report_sub = get_physx_simulation_interface().subscribe_contact_report_events(on_contact_report_event)

# 应用接触报告 API 到物体
spherePrim = stage.GetPrimAtPath("/World/sphere")
contactReportAPI = PhysxSchema.PhysxContactReportAPI.Apply(spherePrim)
contactReportAPI.CreatePhysxContactReportThresholdAttr().Set(200000)  # 力阈值
```

## 粒子系统

> 注意：粒子布料功能已弃用，请使用新的可变形体功能

```python
from pxr import UsdGeom, PhysxSchema

# 创建粒子系统
particleSystemPath = "/World/particleSystem"
particleSystem = UsdGeom.Xform.Define(stage, particleSystemPath)
psAPI = PhysxSchema.PhysxParticleSystemAPI.Apply(particleSystem.GetPrim())

# 设置粒子系统参数
psAPI.CreateParticleContactOffsetAttr().Set(0.05)      # 粒子接触距离
psAPI.CreateSolidRestOffsetAttr().Set(0.025)           # 固体粒子静止距离
psAPI.CreateFluidRestOffsetAttr().Set(0.025)            # 流体粒子静止距离

# 创建粒子集
pointsPath = "/World/particleSet"
points = UsdGeom.Points.Define(stage, pointsPath)
pointsAPI = PhysxSchema.PhysxParticleSetAPI.Apply(points.GetPrim())

# 关联到粒子系统
pointsAPI.CreateParticleSystemRel().AddTarget(particleSystemPath)
pointsAPI.CreateParticleEnabledAttr().Set(True)
```

## 可变形体（软体）

```python
# 可变形体功能（新）
from pxr import PhysxSchema

# 应用可变形体 API
deformableAPI = PhysxSchema.PhysxDeformableBodyAPI.Apply(meshPrim)
deformableAPI.CreateDeformableEnabledAttr().Set(True)
deformableAPI.CreateSolverIterationCountAttr().Set(64)
```

## Python API 参考

### 核心接口

```python
from omni.physx import get_physx_simulation_interface
from omni.physx import get_physx_scene_query_interface

# 仿真接口
sim_interface = get_physx_simulation_interface()
sim_interface.attach_stage(stage_id)          # 附加 Stage
sim_interface.simulate(dt, current_time)       # 步进仿真
sim_interface.fetch_results()                   # 获取结果
sim_interface.detach_stage(stage_id)           # 分离 Stage

# 场景查询接口
query_interface = get_physx_scene_query_interface()
query_interface.overlap_box(extent, origin, rotation, callback, False)
query_interface.raycast_all(origin, direction, distance, callback)
query_interface.raycast_closest(origin, direction, distance) -> dict
query_interface.sweep_sphere_all(radius, origin, direction, distance, callback)
```

### 设置参数

| 设置路径 | 类型 | 说明 |
|----------|------|------|
| `/physics/cudaDevice` | int | CUDA 设备序号 (-1 = 自动选择) |
| `/physics/sceneMultiGPUMode` | int | 多 GPU 模式 (0=轮询, 1=跳过GPU0) |
| `/physics/updateToUsd` | bool | 写回 USD（开/关） |
| `/physics/updateVelocitiesToUsd` | int | 写回速度 (0=关, 1=仅写入时, 2=每步) |
| `/physics/fabricEnabled` | bool | 启用 Fabric（高性能） |
| `/physics/resetOnStop` | bool | 停止时重置仿真 |
| `/persistent/physics/numThreads` | int | CPU 线程数 (0=单线程) |

```python
from carb.settings import get_settings

settings = get_settings()
settings.set("/physics/cudaDevice", 0)           # 使用 GPU 0
settings.set("/physics/fabricEnabled", True)     # 启用 Fabric
settings.set("/persistent/physics/numThreads", 4)  # 4 线程
```

## 性能优化

### 求解器配置

```python
# 使用 TGS 求解器（更稳定，更少迭代）
physxSceneAPI.CreateSolverTypeAttr().Set("TGS")

# 设置迭代次数
physxSceneAPI.CreateMaxPositionIterationCountAttr().Set(16)  # 降低以提升性能
physxSceneAPI.CreateMaxVelocityIterationCountAttr().Set(4)
```

### GPU/CPU 选择

```python
# 小规模场景：使用 CPU
if object_count < 100:
    physxSceneAPI.CreateEnableGPUDynamicsAttr().Set(False)
    physxSceneAPI.CreateBroadphaseTypeAttr().Set("MBP")
# 大规模场景：使用 GPU
else:
    physxSceneAPI.CreateEnableGPUDynamicsAttr().Set(True)
```

### Fabric 高性能模式

```python
# 启用 Fabric 以避免 USD 写入开销
settings.set("/physics/fabricEnabled", True)

# 禁用不必要的 USD 更新
settings.set("/physics/updateToUsd", False)
settings.set("/physics/updateVelocitiesToUsd", 0)
```

### 碰撞优化

```python
# 使用简单碰撞形状
# 球体 > 盒子 > 胶囊 > 凸包 > 三角网格

# 禁用不需要的场景查询
physxSceneAPI.CreateEnableSceneQuerySupportAttr().Set(False)
```

## 常见模式

### 模式 1: 创建下落立方体

```python
def create_falling_cube(stage, path, size=1.0, mass=1.0):
    xform = UsdGeom.Xform.Define(stage, path)
    cube = UsdGeom.Cube.Define(stage, path + "/collision")
    cube.CreateSizeAttr(size)
    cube.AddTranslateOp().Set(Gf.Vec3f(0, 5, 0))  # 初始高度

    # 刚体
    rigidBodyAPI = UsdPhysics.RigidBodyAPI.Apply(xform.GetPrim())
    massAPI = UsdPhysics.MassAPI.Apply(xform.GetPrim())
    massAPI.CreateMassAttr().Set(mass)

    # 碰撞
    UsdPhysics.CollisionAPI.Apply(cube.GetPrim())

    return xform.GetPrim()
```

### 模式 2: 创建铰链门

```python
def create_hinged_door(stage, door_path="/World/door"):
    # 门框（固定）
    frame = UsdGeom.Xform.Define(stage, door_path + "Frame")
    UsdPhysics.RigidBodyAPI.Apply(frame.GetPrim()).CreateRigidBodyEnabledAttr().Set(False)

    # 门
    door = UsdGeom.Xform.Define(stage, door_path)
    UsdPhysics.RigidBodyAPI.Apply(door.GetPrim())

    # 铰链关节
    hinge = UsdPhysics.RevoluteJoint.Define(stage, door_path + "Hinge")
    hinge.CreateBody0Rel().AddTarget(Sdf.Path(door_path + "Frame"))
    hinge.CreateBody1Rel().AddTarget(Sdf.Path(door_path))
    hinge.CreateAxisAttr().Set(UsdPhysics.Tokens.z)
    hinge.CreateLocalPos0Attr().Set(Gf.Vec3f(0, 1, 0))
    hinge.CreateLocalPos1Attr().Set(Gf.Vec3f(0, 1, 0))
```

### 模式 3: 机械臂（机构）

```python
def create_robot_arm(stage):
    # 基座（固定）
    base = UsdGeom.Xform.Define(stage, "/World/base")
    UsdPhysics.RigidBodyAPI.Apply(base.GetPrim())

    # 固定关节到世界
    fixed = UsdPhysics.FixedJoint.Define(stage, "/World/fixed")
    fixed.CreateBody0Rel().AddTarget(Sdf.Path("/World/base"))
    UsdPhysics.ArticulationRootAPI.Apply(fixed.GetPrim())  # 标记为机构根

    # 关节 1
    link1 = UsdGeom.Xform.Define(stage, "/World/link1")
    UsdPhysics.RigidBodyAPI.Apply(link1.GetPrim())

    joint1 = UsdPhysics.RevoluteJoint.Define(stage, "/World/joint1")
    joint1.CreateBody0Rel().AddTarget(Sdf.Path("/World/base"))
    joint1.CreateBody1Rel().AddTarget(Sdf.Path("/World/link1"))
    joint1.CreateAxisAttr().Set(UsdPhysics.Tokens.z)

    # 设置初始关节位置
    from pxr import PhysxSchema
    jointState = PhysxSchema.JointStateAPI.Apply(joint1.GetPrim(), UsdPhysics.Tokens.angular)
    jointState.CreatePositionAttr().Set(45.0)
```

## 常见问题

| 问题 | 症状 | 解决方法 |
|------|------|---------|
| 物体不动 | 刚体未启用 | 检查 `rigidBodyEnabled` 属性 |
| 仿真不稳定 | 时间步长过大 | 减小 dt 或增加迭代次数 |
| 性能差 | 使用了 USD 写回 | 启用 Fabric 模式 |
| GPU 回退 | 网格形状不兼容 | 使用 convexHull 近似 |
| 关节抖动 | 限制太紧 | 增加求解器迭代或使用 TGS |

## 与 Chrono 对比

| 特性 | Chrono | PhysX (Omniverse) |
|------|--------|-------------------|
| Python API | PyChrono | omni.physx |
| 场景描述 | 代码原生 | USD（外部） |
| GPU 支持 | DEM 粒子 | 完整 GPU 加速 |
| 可变形体 | FEA 模块 | 粒子/软体系统 |
| 应用领域 | 科研、教学 | 游戏、仿真、机器人 |
| 学习曲线 | 较陡 | 较平（USD 生态） |

## Physis 3 项目集成

### 当前架构

```
backend/
├── core/
│   ├── physics_engine.py    # Chrono 封装
│   └── electromagnetic_engine.py  # 电磁场
└── api/
    └── v1/
        └── uniform_acceleration.py  # 匀变速运动
```

### 可能的 PhysX 集成方案

**方案 1: 双引擎并存**
```python
class PhysicsEngine:
    def __init__(self, engine="chrono"):
        if engine == "chrono":
            self.impl = ChronoEngine()
        elif engine == "physx":
            self.impl = PhysXEngine()
        elif engine == "hybrid":
            self.impl = HybridEngine()
```

**方案 2: 场景类型分派**
- Chrono: 电磁场、复杂约束、高精度
- PhysX: 大规模刚体、实时仿真、粒子系统

**方案 3: 统一接口**
```python
# 抽象层
class RigidBody(ABC):
    @abstractmethod
    def set_position(self, pos): pass

    @abstractmethod
    def set_velocity(self, vel): pass
```

### 推荐集成路径

1. **短期**: 保持 Chrono为主，研究 PhysX 用于特定场景
2. **中期**: 实现双引擎支持，用户可选择
3. **长期**: 基于 USD 统一场景描述，引擎可插拔

## 参考资源

### 核心文档
- [Omniverse Physics 首页](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/index.html)
- [仿真设置与配置](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/simulation_config.html)
- [仿真控制](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/simulation_control/simulation_control.html)

### 模块文档
- [刚体与关节](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/rigid_bodies_articulations/rigid_bodies.html)
- [碰撞体](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/rigid_bodies_articulations/collision.html)
- [关节](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/rigid_bodies_articulations/joints.html)
- [机构](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/rigid_bodies_articulations/articulations.html)
- [粒子系统](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/particles/particles.html)

### API 文档
- [Python API (omni.physx)](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/extensions/runtime/source/omni.physx/docs/api/python.html)
- [USD Physics Schema](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/schemas/usdphysics.html)
- [PhysX Schema](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/schemas/physxschema.html)

### 高级功能
- [接触报告](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/extensions/runtime/source/omni.physx/docs/dev_guide/contact_reports.html)
- [场景查询](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/extensions/runtime/source/omni.physx/docs/dev_guide/scene_queries.html)
- [物理设置](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/settings.html)
- [性能优化指南](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/dev_guide/guides/physics-performance.html)

### 扩展模块
- [Omni PhysX Foundation](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/extensions/runtime/source/omni.physx.foundation/docs/index.html)
- [Omni Physics Tensors](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/extensions/runtime/source/omni.physics.tensors/docs/index.html)
- [Omni PhysX Vehicle](https://docs.omniverse.nvidia.com/kit/docs/omni_physics/latest/extensions/ux/source/omni.physx.vehicle/docs/index.html)

### USD 相关
- [USD 文档](https://openusd.org/release/index.html)
- [UsdGeom 文档](https://openusd.org/release/api/usd_geom_page_front.html)
- [USDRT (Fabric)](https://docs.omniverse.nvidia.com/kit/docs/usdrt/latest/docs/usd_fabric_usdrt.html)
