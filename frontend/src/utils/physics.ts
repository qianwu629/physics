/**
 * 物理计算工具函数
 * 用于前端物理仿真和计算
 */

// ==========================================
// 向量运算
// ==========================================

export interface Vector2D {
  x: number;
  y: number;
}

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

/**
 * 2D 向量加法
 */
export function addVector2D(a: Vector2D, b: Vector2D): Vector2D {
  return {
    x: a.x + b.x,
    y: a.y + b.y,
  };
}

/**
 * 2D 向量减法
 */
export function subtractVector2D(a: Vector2D, b: Vector2D): Vector2D {
  return {
    x: a.x - b.x,
    y: a.y - b.y,
  };
}

/**
 * 2D 向量标量乘法
 */
export function multiplyVector2D(v: Vector2D, scalar: number): Vector2D {
  return {
    x: v.x * scalar,
    y: v.y * scalar,
  };
}

/**
 * 2D 向量点积
 */
export function dotProduct2D(a: Vector2D, b: Vector2D): number {
  return a.x * b.x + a.y * b.y;
}

/**
 * 2D 向量叉积（返回标量）
 */
export function crossProduct2D(a: Vector2D, b: Vector2D): number {
  return a.x * b.y - a.y * b.x;
}

/**
 * 2D 向量长度
 */
export function vectorLength2D(v: Vector2D): number {
  return Math.sqrt(v.x * v.x + v.y * v.y);
}

/**
 * 2D 向量归一化
 */
export function normalizeVector2D(v: Vector2D): Vector2D {
  const length = vectorLength2D(v);
  if (length === 0) {
    return { x: 0, y: 0 };
  }
  return {
    x: v.x / length,
    y: v.y / length,
  };
}

/**
 * 2D 向量距离
 */
export function distance2D(a: Vector2D, b: Vector2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
}

// ==========================================
// 3D 向量运算
// ==========================================

/**
 * 3D 向量加法
 */
export function addVector3D(a: Vector3D, b: Vector3D): Vector3D {
  return {
    x: a.x + b.x,
    y: a.y + b.y,
    z: a.z + b.z,
  };
}

/**
 * 3D 向量减法
 */
export function subtractVector3D(a: Vector3D, b: Vector3D): Vector3D {
  return {
    x: a.x - b.x,
    y: a.y - b.y,
    z: a.z - b.z,
  };
}

/**
 * 3D 向量标量乘法
 */
export function multiplyVector3D(v: Vector3D, scalar: number): Vector3D {
  return {
    x: v.x * scalar,
    y: v.y * scalar,
    z: v.z * scalar,
  };
}

/**
 * 3D 向量点积
 */
export function dotProduct3D(a: Vector3D, b: Vector3D): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/**
 * 3D 向量叉积
 */
export function crossProduct3D(a: Vector3D, b: Vector3D): Vector3D {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

/**
 * 3D 向量长度
 */
export function vectorLength3D(v: Vector3D): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

/**
 * 3D 向量归一化
 */
export function normalizeVector3D(v: Vector3D): Vector3D {
  const length = vectorLength3D(v);
  if (length === 0) {
    return { x: 0, y: 0, z: 0 };
  }
  return {
    x: v.x / length,
    y: v.y / length,
    z: v.z / length,
  };
}

/**
 * 3D 向量距离
 */
export function distance3D(a: Vector3D, b: Vector3D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

// ==========================================
// 运动学计算
// ==========================================

/**
 * 匀速直线运动位移计算
 * s = v * t
 */
export function uniformMotionDisplacement(velocity: number, time: number): number {
  return velocity * time;
}

/**
 * 匀变速直线运动位移计算
 * s = v0 * t + 0.5 * a * t^2
 */
export function acceleratedMotionDisplacement(
  initialVelocity: number,
  acceleration: number,
  time: number,
): number {
  return initialVelocity * time + 0.5 * acceleration * time * time;
}

/**
 * 匀变速直线运动末速度计算
 * v = v0 + a * t
 */
export function acceleratedMotionVelocity(
  initialVelocity: number,
  acceleration: number,
  time: number,
): number {
  return initialVelocity + acceleration * time;
}

/**
 * 抛体运动位置计算（忽略空气阻力）
 * x = v0 * cos(θ) * t
 * y = v0 * sin(θ) * t - 0.5 * g * t^2
 */
export function projectileMotion(
  initialVelocity: number,
  angle: number,
  time: number,
  gravity = 9.8,
): Vector2D {
  const angleRad = (angle * Math.PI) / 180;
  const vx = initialVelocity * Math.cos(angleRad);
  const vy = initialVelocity * Math.sin(angleRad);

  return {
    x: vx * time,
    y: vy * time - 0.5 * gravity * time * time,
  };
}

/**
 * 圆周运动角速度计算
 * ω = v / r
 */
export function circularMotionAngularVelocity(velocity: number, radius: number): number {
  return velocity / radius;
}

/**
 * 圆周运动周期计算
 * T = 2 * π * r / v
 */
export function circularMotionPeriod(velocity: number, radius: number): number {
  return (2 * Math.PI * radius) / velocity;
}

/**
 * 圆周运动频率计算
 * f = 1 / T
 */
export function circularMotionFrequency(velocity: number, radius: number): number {
  const period = circularMotionPeriod(velocity, radius);
  return 1 / period;
}

// ==========================================
// 动力学计算
// ==========================================

/**
 * 牛顿第二定律：力计算
 * F = m * a
 */
export function force(mass: number, acceleration: number): number {
  return mass * acceleration;
}

/**
 * 牛顿第二定律：加速度计算
 * a = F / m
 */
export function acceleration(force: number, mass: number): number {
  return force / mass;
}

/**
 * 动能计算
 * Ek = 0.5 * m * v^2
 */
export function kineticEnergy(mass: number, velocity: number): number {
  return 0.5 * mass * velocity * velocity;
}

/**
 * 势能计算（重力势能）
 * Ep = m * g * h
 */
export function potentialEnergy(mass: number, height: number, gravity = 9.8): number {
  return mass * gravity * height;
}

/**
 * 功计算
 * W = F * s * cos(θ)
 */
export function work(force: number, displacement: number, angle = 0): number {
  const angleRad = (angle * Math.PI) / 180;
  return force * displacement * Math.cos(angleRad);
}

/**
 * 功率计算
 * P = W / t
 */
export function power(work: number, time: number): number {
  return work / time;
}

/**
 * 动量计算
 * p = m * v
 */
export function momentum(mass: number, velocity: number): number {
  return mass * velocity;
}

/**
 * 冲量计算
 * I = F * t
 */
export function impulse(force: number, time: number): number {
  return force * time;
}

// ==========================================
// 简谐运动
// ==========================================

/**
 * 简谐运动位移计算
 * x = A * cos(ω * t + φ)
 */
export function harmonicMotionDisplacement(
  amplitude: number,
  angularFrequency: number,
  time: number,
  phase = 0,
): number {
  return amplitude * Math.cos(angularFrequency * time + phase);
}

/**
 * 简谐运动速度计算
 * v = -A * ω * sin(ω * t + φ)
 */
export function harmonicMotionVelocity(
  amplitude: number,
  angularFrequency: number,
  time: number,
  phase = 0,
): number {
  return -amplitude * angularFrequency * Math.sin(angularFrequency * time + phase);
}

/**
 * 简谐运动加速度计算
 * a = -A * ω^2 * cos(ω * t + φ)
 */
export function harmonicMotionAcceleration(
  amplitude: number,
  angularFrequency: number,
  time: number,
  phase = 0,
): number {
  return -amplitude * angularFrequency * angularFrequency * Math.cos(angularFrequency * time + phase);
}

/**
 * 弹簧振子角频率计算
 * ω = sqrt(k / m)
 */
export function springAngularFrequency(springConstant: number, mass: number): number {
  return Math.sqrt(springConstant / mass);
}

/**
 * 弹簧振子周期计算
 * T = 2 * π * sqrt(m / k)
 */
export function springPeriod(springConstant: number, mass: number): number {
  return 2 * Math.PI * Math.sqrt(mass / springConstant);
}

/**
 * 弹簧力计算（胡克定律）
 * F = -k * x
 */
export function springForce(springConstant: number, displacement: number): number {
  return -springConstant * displacement;
}

// ==========================================
// 碰撞计算
// ==========================================

/**
 * 完全弹性碰撞后速度计算（一维）
 */
export function elasticCollisionVelocity1D(
  m1: number,
  v1: number,
  m2: number,
  v2: number,
): { v1Final: number; v2Final: number } {
  const v1Final = ((m1 - m2) * v1 + 2 * m2 * v2) / (m1 + m2);
  const v2Final = ((m2 - m1) * v2 + 2 * m1 * v1) / (m1 + m2);

  return { v1Final, v2Final };
}

/**
 * 完全非弹性碰撞后速度计算（一维）
 */
export function inelasticCollisionVelocity1D(
  m1: number,
  v1: number,
  m2: number,
  v2: number,
): number {
  return (m1 * v1 + m2 * v2) / (m1 + m2);
}

// ==========================================
// 工具函数
// ==========================================

/**
 * 角度转弧度
 */
export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * 弧度转角度
 */
export function radiansToDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/**
 * 重力加速度（不同星球）
 */
export const gravityConstants = {
  earth: 9.8,
  moon: 1.62,
  mars: 3.71,
  jupiter: 24.79,
  sun: 274,
} as const;
