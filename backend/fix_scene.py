#!/usr/bin/env python3
"""Fix uniform_motion.py to auto-create scenes"""

input_file = "D:/cty/my_code/physis3/backend/api/v1/uniform_motion.py"

with open(input_file, 'r', encoding='utf-8') as f:
    lines = f.readlines()

# 找到要替换的行范围
target_start = -1
target_end = -1

for i, line in enumerate(lines):
    if 'if scene_id not in scenes:' in line and i > 395:
        target_start = i
    if target_start >= 0 and i > target_start and 'scene = scenes[scene_id]' in line:
        target_end = i + 1
        break

if target_start >= 0 and target_end > target_start:
    new_lines = [
        '    # 如果场景不存在，使用默认配置自动创建\n',
        '    if scene_id not in scenes:\n',
        '        logger.info(f"场景 {scene_id} 不存在，使用默认配置自动创建")\n',
        '        default_config = UniformMotionConfig()\n',
        '        scene = UniformMotionScene(\n',
        '            scene_id=scene_id,\n',
        '            config=default_config,\n',
        '            created_at=time_module.time(),\n',
        '        )\n',
        '        # 保存初始状态用于重置\n',
        '        scene._initial_state = {\n',
        '            "initial_position": default_config.initial_position.copy(),\n',
        '            "initial_velocity": default_config.initial_velocity.copy(),\n',
        '        }\n',
        '        scenes[scene_id] = scene\n',
        '        trajectory_history[scene_id] = []\n',
        '        logger.info(f"自动创建匀速直线运动场景: {scene_id}")\n',
        '    else:\n',
        '        scene = scenes[scene_id]\n',
    ]

    lines[target_start:target_end] = new_lines

    with open(input_file, 'w', encoding='utf-8') as f:
        f.writelines(lines)

    print(f"OK: lines {target_start}-{target_end}")
else:
    print(f"NOT FOUND: start={target_start}, end={target_end}")
