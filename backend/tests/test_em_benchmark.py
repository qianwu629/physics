"""
ElectromagneticEngine Performance Benchmark

Compare performance between Rust and Python implementations
"""

import sys
from pathlib import Path

# Add project root to Python path
script_dir = Path(__file__).parent
backend_dir = script_dir.parent
sys.path.insert(0, str(backend_dir))

import time
import numpy as np
from core.electromagnetic_engine import ElectromagneticEngine


def benchmark_rust_vs_python(
    num_particles: int,
    num_steps: int,
    dt: float = 0.001,
    efield: list = None,
    bfield: list = None
) -> dict:
    """
    比较 Rust 和 Python 实现的性能

    Args:
        num_particles: 粒子数量
        num_steps: 步数
        dt: 时间步长
        efield: 电场向量 [Ex, Ey, Ez]
        bfield: 磁场向量 [Bx, By, Bz]

    Returns:
        包含性能数据的字典
    """
    efield = efield or [1000, 0, 0]
    bfield = bfield or [0, 0, 1]

    results = {
        "num_particles": num_particles,
        "num_steps": num_steps,
        "dt": dt,
        "efield": efield,
        "bfield": bfield,
    }

    # 测试 Rust 实现
    engine_rust = ElectromagneticEngine()
    if engine_rust._use_rust:
        # 添加粒子
        particles = []
        for i in range(num_particles):
            p_id = engine_rust.add_charged_particle(
                shape="sphere",
                mass=1.0,
                charge=1.0,
                position=[i * 0.1, 0, 0],
                velocity=[0, 10, 0]
            )
            particles.append(p_id)

        # 设置场
        engine_rust.set_efield("E1", efield)
        engine_rust.set_bfield("B1", bfield)

        # 预热
        for _ in range(10):
            engine_rust.step_em(dt)

        # 基准测试
        start = time.perf_counter()
        for _ in range(num_steps):
            engine_rust.step_em(dt)
        rust_time = time.perf_counter() - start

        results["rust_time"] = rust_time
        results["rust_ops_per_sec"] = (num_particles * num_steps) / rust_time
    else:
        results["rust_time"] = None
        results["rust_ops_per_sec"] = None
        print("  ⚠️  Rust 模块未可用")

    # 测试 Python 实现
    engine_py = ElectromagneticEngine()
    # 强制使用 Python 实现
    engine_py._use_rust = False
    engine_py._chrono_em = None

    # 添加粒子
    particles = []
    for i in range(num_particles):
        p_id = engine_py.add_charged_particle(
            shape="sphere",
            mass=1.0,
            charge=1.0,
            position=[i * 0.1, 0, 0],
            velocity=[0, 10, 0]
        )
        particles.append(p_id)

    # 设置场
    engine_py.set_efield("E1", efield)
    engine_py.set_bfield("B1", bfield)

    # 预热
    for _ in range(10):
        engine_py.step_em(dt)

    # 基准测试
    start = time.perf_counter()
    for _ in range(num_steps):
        engine_py.step_em(dt)
    py_time = time.perf_counter() - start

    results["python_time"] = py_time
    results["python_ops_per_sec"] = (num_particles * num_steps) / py_time

    # 计算加速比
    if results["rust_time"]:
        results["speedup"] = py_time / rust_time
        results["rust_overhead_percent"] = ((py_time - rust_time) / py_time) * 100
    else:
        results["speedup"] = None
        results["rust_overhead_percent"] = None

    return results


def run_benchmark_suite():
    """Run the complete benchmark test suite"""
    print("=" * 80)
    print("ElectromagneticEngine Performance Benchmark")
    print("Rust vs Python Implementation Comparison")
    print("=" * 80)
    print()

    # 检查 Rust 模块是否可用
    check_engine = ElectromagneticEngine()
    if check_engine._use_rust:
        print("[OK] Rust module enabled")
    else:
        print("[WARN] Rust module not available, testing Python implementation only")
    print()

    test_cases = [
        # (num_particles, num_steps, dt, efield, bfield, description)
        (1, 10000, 0.001, [1000, 0, 0], [0, 0, 1], "Single-EM-Field"),
        (1, 10000, 0.001, [1000, 0, 0], [0, 0, 0], "Single-E-Field-Only"),
        (1, 10000, 0.001, [0, 0, 0], [0, 0, 1], "Single-B-Field-Only"),
        (10, 1000, 0.001, [1000, 0, 0], [0, 0, 1], "10-Particles-EM"),
        (100, 100, 0.001, [1000, 0, 0], [0, 0, 1], "100-Particles-EM"),
    ]

    all_results = []

    for num_p, num_s, dt, ef, bf, desc in test_cases:
        print(f"Test: {desc}")
        print(f"  Particles: {num_p}, Steps: {num_s}, dt: {dt}")
        print(f"  E-field: {ef}, B-field: {bf}")

        results = benchmark_rust_vs_python(num_p, num_s, dt, ef, bf)
        results["description"] = desc
        all_results.append(results)

        # Print results
        print(f"  Results:")
        if results["rust_time"]:
            print(f"    Rust:   {results['rust_time']*1000:.3f} ms ({results['rust_ops_per_sec']:.0f} ops/s)")
        else:
            print(f"    Rust:   N/A")
        print(f"    Python: {results['python_time']*1000:.3f} ms ({results['python_ops_per_sec']:.0f} ops/s)")

        if results["speedup"]:
            print(f"    Speedup: {results['speedup']:.2f}x (Rust faster by {results['rust_overhead_percent']:.1f}%)")
        print()

    # Generate summary report
    print("=" * 80)
    print("Performance Summary Report")
    print("=" * 80)
    print()

    # Find valid test cases (with Rust data)
    valid_results = [r for r in all_results if r["rust_time"] is not None]

    if valid_results:
        print("Rust vs Python Performance Comparison:")
        print(f"{'Test Case':<20} {'Particles':<10} {'Steps':<10} {'Speedup':<10} {'Rust Edge':<10}")
        print("-" * 80)

        for r in valid_results:
            print(f"{r['description']:<20} {r['num_particles']:<10} {r['num_steps']:<10} "
                  f"{r['speedup']:<10.2f}x {r['rust_overhead_percent']:<10.1f}%")

        print()
        avg_speedup = np.mean([r["speedup"] for r in valid_results])
        max_speedup = max([r["speedup"] for r in valid_results])
        min_speedup = min([r["speedup"] for r in valid_results])

        print(f"Average Speedup: {avg_speedup:.2f}x")
        print(f"Max Speedup: {max_speedup:.2f}x")
        print(f"Min Speedup: {min_speedup:.2f}x")
    else:
        print("[WARN] No Rust performance data available")

    print()
    print("=" * 80)

    return all_results


if __name__ == "__main__":
    results = run_benchmark_suite()

    # Optionally save results to file
    import json
    output_file = Path(__file__).parent.parent / "benchmark_results.json"
    with open(output_file, "w") as f:
        # Convert numpy types to native Python types
        serializable_results = []
        for r in results:
            serializable = {k: (float(v) if isinstance(v, (np.integer, np.floating)) else v)
                           for k, v in r.items()}
            serializable_results.append(serializable)
        json.dump(serializable_results, f, indent=2)
    print(f"Results saved to: {output_file}")
