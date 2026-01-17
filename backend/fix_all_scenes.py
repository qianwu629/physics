#!/usr/bin/env python3
"""为所有场景文件添加自动创建场景的逻辑"""

import os

base_dir = "D:/cty/my_code/physis3/backend/api/v1"

# 需要修改的文件列表
files_to_fix = [
    "uniform_acceleration.py",
    "projectile_motion.py",
    "circular_motion.py",
    "harmonic_motion.py",
    "electromagnetic.py",
]

# 不同场景的默认配置类名
config_classes = {
    "uniform_acceleration.py": "UniformAccelerationConfig",
    "projectile_motion.py": "ProjectileMotionConfig",
    "circular_motion.py": "CircularMotionConfig",
    "harmonic_motion.py": "HarmonicMotionConfig",
    "electromagnetic.py": "ElectromagneticConfig",
}

# 不同场景的场景类名
scene_classes = {
    "uniform_acceleration.py": "UniformAccelerationScene",
    "projectile_motion.py": "ProjectileMotionScene",
    "circular_motion.py": "CircularMotionScene",
    "harmonic_motion.py": "HarmonicMotionScene",
    "electromagnetic.py": "ElectromagneticScene",
}

for filename in files_to_fix:
    filepath = os.path.join(base_dir, filename)

    if not os.path.exists(filepath):
        print(f"SKIP: {filename} not found")
        continue

    with open(filepath, 'r', encoding='utf-8') as f:
        lines = f.readlines()

    # 找到要替换的代码
    target_start = -1
    target_end = -1

    for i, line in enumerate(lines):
        if 'if scene_id not in scenes:' in line:
            target_start = i
        if target_start >= 0 and i > target_start and 'scene = scenes[scene_id]' in line:
            target_end = i + 1
            break

    if target_start < 0 or target_end <= target_start:
        print(f"NOT FOUND: {filename}")
        continue

    config_class = config_classes.get(filename, "Config")
    scene_class = scene_classes.get(filename, "Scene")

    # 新代码（不使用 f-string 来避免转义问题）
    new_lines = [
        '    # 如果场景不存在，使用默认配置自动创建\n',
        '    if scene_id not in scenes:\n',
        '        logger.info(f"场景 {scene_id} 不存在，使用默认配置自动创建")\n',
        '        default_config = ' + config_class + '()\n',
        '        scene = ' + scene_class + '(\n',
        '            scene_id=scene_id,\n',
        '            config=default_config,\n',
        '            created_at=time_module.time(),\n',
        '        )\n',
        '        # 保存初始状态用于重置\n',
        '        scene._initial_state = {\n',
        '            "config": default_config.model_dump().copy(),\n',
        '        }\n',
        '        scenes[scene_id] = scene\n',
        '        trajectory_history[scene_id] = []\n',
        '        logger.info(f"自动创建场景: {scene_id}")\n',
        '    else:\n',
        '        scene = scenes[scene_id]\n',
    ]

    # 替换
    lines[target_start:target_end] = new_lines

    # 写回
    with open(filepath, 'w', encoding='utf-8') as f:
        f.writelines(lines)

    print(f"OK: {filename} (lines {target_start}-{target_end})")

print("\nAll files processed!")
