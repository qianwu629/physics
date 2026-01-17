/**
 * P3 扩展功能综合示例
 *
 * 演示如何使用以下功能：
 * 1. MDI 多文档界面 - 同时展示多个物理场景
 * 2. 自定义场景编辑器 - 创建和编辑物理场景
 * 3. 场景录制与回放 - 录制仿真过程并回放
 * 4. 电磁学扩展 - 时变电磁场、电荷运动、电磁感应
 */

import React, { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  MDIContainer,
  SceneEditor,
  SceneRecorder,
  ElectricFieldLines,
  MagneticFieldLines,
  ChargeRenderer,
  InductionIndicator,
} from '@/components';
import {
  useMDIManager,
  useMultiSceneSync,
  useSceneEditor,
  useSceneRecorder,
  useElectromagneticField,
  sineFunction,
  cosineFunction,
  FieldType,
} from '@/hooks';

// ============================================================================
// 示例 1: MDI 多文档界面
// ============================================================================

export function MDIExample() {
  const { windows, activeWindowId, createWindow, setLayout, closeWindow } = useMDIManager();
  const { syncConfig, updateSyncConfig, setMasterWindow } = useMultiSceneSync(windows, {
    syncPlayback: true,
    syncTimeStep: true,
    syncParameters: true,
  });

  // 预设窗口配置
  const defaultWindows = [
    {
      id: 'window_1',
      title: '匀速直线运动',
      sceneId: 'uniform_motion_basic',
      position: { x: 50, y: 50 },
      size: { width: 500, height: 400 },
    },
    {
      id: 'window_2',
      title: '抛体运动',
      sceneId: 'projectile_motion_basic',
      position: { x: 600, y: 50 },
      size: { width: 500, height: 400 },
    },
    {
      id: 'window_3',
      title: '简谐运动',
      sceneId: 'harmonic_motion_basic',
      position: { x: 50, y: 500 },
      size: { width: 500, height: 400 },
    },
    {
      id: 'window_4',
      title: '圆周运动',
      sceneId: 'circular_motion_basic',
      position: { x: 600, y: 500 },
      size: { width: 500, height: 400 },
    },
  ];

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* 控制面板 */}
      <div style={{ padding: '16px', background: '#1f2937', color: 'white' }}>
        <h2>MDI 多文档界面示例</h2>
        <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
          <button onClick={() => setLayout(WindowLayout.CASCADE)}>层叠布局</button>
          <button onClick={() => setLayout(WindowLayout.TILE_HORIZONTAL)}>水平平铺</button>
          <button onClick={() => setLayout(WindowLayout.TILE_VERTICAL)}>垂直平铺</button>
          <button onClick={() => setLayout(WindowLayout.GRID)}>网格布局</button>
          <button onClick={() => createWindow({
            id: `window_${Date.now()}`,
            title: '新窗口',
            sceneId: 'uniform_motion_basic',
            position: { x: 100, y: 100 },
            size: { width: 500, height: 400 },
          })}>新建窗口</button>
        </div>
        <div style={{ marginTop: '16px' }}>
          <label>
            <input
              type="checkbox"
              checked={syncConfig.syncPlayback}
              onChange={(e) => updateSyncConfig({ syncPlayback: e.target.checked })}
            />
            同步播放
          </label>
          <label style={{ marginLeft: '16px' }}>
            <input
              type="checkbox"
              checked={syncConfig.syncTimeStep}
              onChange={(e) => updateSyncConfig({ syncTimeStep: e.target.checked })}
            />
            同步步长
          </label>
          <label style={{ marginLeft: '16px' }}>
            <input
              type="checkbox"
              checked={syncConfig.syncParameters}
              onChange={(e) => updateSyncConfig({ syncParameters: e.target.checked })}
            />
            同步参数
          </label>
          <select
            value={syncConfig.masterWindowId || ''}
            onChange={(e) => setMasterWindow(e.target.value)}
            style={{ marginLeft: '16px' }}
          >
            <option value="">选择主窗口</option>
            {windows.map((win) => (
              <option key={win.id} value={win.id}>{win.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* MDI 容器 */}
      <MDIContainer
        defaultWindows={defaultWindows}
        style={{ flex: 1 }}
      />
    </div>
  );
}

// ============================================================================
// 示例 2: 自定义场景编辑器
// ============================================================================

export function SceneEditorExample() {
  const {
    sceneData,
    selectedObjectId,
    editMode,
    createObject,
    selectObject,
    deleteObject,
    updateObjectTransform,
    updateObjectPhysics,
    undo,
    redo,
    canUndo,
    canRedo,
    setEditMode,
    saveScene,
    loadScene,
  } = useSceneEditor();

  // 创建示例场景
  useEffect(() => {
    // 创建地面
    createObject('ground_plane', ObjectType.PLANE, [0, 0, 0]);

    // 创建球体
    const sphereId = createObject('falling_sphere', ObjectType.SPHERE, [0, 5, 0]);
    updateObjectPhysics(sphereId, { mass: 1.0, restitution: 0.8 });

    // 创建立方体
    const boxId = createObject('falling_box', ObjectType.BOX, [2, 5, 0]);
    updateObjectPhysics(boxId, { mass: 2.0, restitution: 0.6 });

    // 创建圆柱体（斜坡）
    const cylinderId = createObject('ramp', ObjectType.CYLINDER, [-3, 1, 0]);
    updateObjectTransform(cylinderId, {
      rotation: [0, 0, Math.PI / 6], // 30度倾斜
      scale: [0.5, 2, 4],
    });
  }, []);

  const handleSaveScene = () => {
    const sceneJson = saveScene();
    const blob = new Blob([JSON.stringify(sceneJson, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scene_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadScene = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const sceneData = JSON.parse(e.target?.result as string);
          loadScene(sceneData);
        } catch (error) {
          console.error('加载场景失败:', error);
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* 工具栏 */}
      <div style={{ padding: '16px', background: '#1f2937', color: 'white' }}>
        <h2>场景编辑器示例</h2>
        <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
          <button
            onClick={() => setEditMode(EditMode.SELECT)}
            style={{ background: editMode === EditMode.SELECT ? '#6366f1' : '#374151' }}
          >👆 选择</button>
          <button
            onClick={() => setEditMode(EditMode.CREATE)}
            style={{ background: editMode === EditMode.CREATE ? '#6366f1' : '#374151' }}
          >➕ 创建</button>
          <button
            onClick={() => setEditMode(EditMode.TRANSLATE)}
            style={{ background: editMode === EditMode.TRANSLATE ? '#6366f1' : '#374151' }}
          >✥ 平移</button>
          <button
            onClick={() => setEditMode(EditMode.ROTATE)}
            style={{ background: editMode === EditMode.ROTATE ? '#6366f1' : '#374151' }}
          >🔄 旋转</button>
          <button
            onClick={() => setEditMode(EditMode.SCALE)}
            style={{ background: editMode === EditMode.SCALE ? '#6366f1' : '#374151' }}
          >⤢ 缩放</button>
          <div style={{ width: '1px', background: '#6b7280', margin: '0 8px' }}></div>
          <button onClick={undo} disabled={!canUndo}>↩ 撤销</button>
          <button onClick={redo} disabled={!canRedo}>↪ 重做</button>
          <button onClick={handleSaveScene}>💾 保存场景</button>
          <label>
            <input
              type="file"
              accept=".json"
              onChange={handleLoadScene}
              style={{ display: 'none' }}
            />
            <button onClick={() => (document.querySelector('input[type="file"]') as HTMLInputElement)?.click()}>
              📂 加载场景
            </button>
          </label>
        </div>
        <div style={{ marginTop: '8px', fontSize: '14px', color: '#9ca3af' }}>
          物体数量: {Object.keys(sceneData.objects).length} |
          选中物体: {selectedObjectId || '无'} |
          编辑模式: {editMode}
        </div>
      </div>

      {/* 场景编辑器 */}
      <SceneEditor style={{ flex: 1 }} />
    </div>
  );
}

// ============================================================================
// 示例 3: 场景录制与回放
// ============================================================================

export function SceneRecordingExample() {
  const {
    recordingStatus,
    playbackState,
    recordingData,
    currentTime,
    duration,
    keyframeCount,
    startRecording,
    pauseRecording,
    stopRecording,
    startPlayback,
    pausePlayback,
    stopPlayback,
    seekTo,
    setPlaybackSpeed,
    toggleLoop,
    exportRecording,
    importRecording,
  } = useSceneRecorder({
    sampleInterval: 16, // 60 FPS
    recordVelocity: true,
    autoSave: true,
  });

  const [playbackSpeed, setPlaybackSpeedState] = useState(1.0);

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeedState(speed);
    setPlaybackSpeed(speed);
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* 控制面板 */}
      <div style={{ padding: '16px', background: '#1f2937', color: 'white' }}>
        <h2>场景录制与回放示例</h2>

        {/* 录制控制 */}
        <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center' }}>
          <span>录制:</span>
          <button
            onClick={startRecording}
            disabled={recordingStatus !== RecordingStatus.IDLE}
            style={{ background: '#10b981' }}
          >⏺ 开始</button>
          <button
            onClick={pauseRecording}
            disabled={recordingStatus !== RecordingStatus.RECORDING}
            style={{ background: '#f59e0b' }}
          >⏸ 暂停</button>
          <button
            onClick={stopRecording}
            disabled={recordingStatus === RecordingStatus.IDLE}
            style={{ background: '#ef4444' }}
          >⏹ 停止</button>
          <span style={{ marginLeft: '16px', color: '#9ca3af' }}>
            状态: {recordingStatus} |
            关键帧: {keyframeCount} |
            时长: {duration.toFixed(2)}s
          </span>
        </div>

        {/* 回放控制 */}
        <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center' }}>
          <span>回放:</span>
          <button
            onClick={startPlayback}
            disabled={!recordingData || playbackState !== PlaybackState.IDLE}
            style={{ background: '#10b981' }}
          >▶ 播放</button>
          <button
            onClick={pausePlayback}
            disabled={playbackState !== PlaybackState.PLAYING}
            style={{ background: '#f59e0b' }}
          >⏸ 暂停</button>
          <button
            onClick={stopPlayback}
            disabled={playbackState === PlaybackState.IDLE}
            style={{ background: '#ef4444' }}
          >⏹ 停止</button>
          <span style={{ marginLeft: '16px', color: '#9ca3af' }}>
            状态: {playbackState} |
            当前时间: {currentTime.toFixed(2)}s / {duration.toFixed(2)}s
          </span>
        </div>

        {/* 进度条 */}
        {recordingData && (
          <div style={{ marginTop: '8px' }}>
            <input
              type="range"
              min="0"
              max={duration * 1000}
              value={currentTime * 1000}
              onChange={(e) => seekTo(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>
        )}

        {/* 播放速度 */}
        <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center' }}>
          <span>速度:</span>
          {[0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map((speed) => (
            <button
              key={speed}
              onClick={() => handleSpeedChange(speed)}
              style={{
                background: playbackSpeed === speed ? '#6366f1' : '#374151',
                padding: '4px 8px',
              }}
            >{speed}x</button>
          ))}
          <label style={{ marginLeft: '16px' }}>
            <input type="checkbox" onChange={toggleLoop} />
            循环播放
          </label>
        </div>

        {/* 数据管理 */}
        <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
          <button onClick={exportRecording} disabled={!recordingData}>
            📥 导出录制
          </button>
          <label>
            <input
              type="file"
              accept=".json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    try {
                      const data = JSON.parse(ev.target?.result as string);
                      importRecording(data);
                    } catch (error) {
                      console.error('导入失败:', error);
                    }
                  };
                  reader.readAsText(file);
                }
              }}
              style={{ display: 'none' }}
            />
            <button
              onClick={() => (document.querySelector('input[type="file"]') as HTMLInputElement)?.click()}
            >📤 导入录制</button>
          </label>
        </div>
      </div>

      {/* 场景录制器 */}
      <SceneRecorder
        sampleInterval={16}
        recordVelocity={true}
        style={{ flex: 1 }}
      />
    </div>
  );
}

// ============================================================================
// 示例 4: 电磁学扩展
// ============================================================================

export function ElectromagneticExample() {
  const {
    electricFieldConfig,
    magneticFieldConfig,
    currentTime,
    charges,
    getElectricFieldAt,
    getMagneticFieldAt,
    addCharge,
    calculateInduction,
    calculateLorentzForceAt,
    setElectricField,
    setMagneticField,
    setTime,
  } = useElectromagneticField();

  const [showFieldLines, setShowFieldLines] = useState(true);
  const [showCharges, setShowCharges] = useState(true);
  const [showInduction, setShowInduction] = useState(true);
  const [timeScale, setTimeScale] = useState(1.0);

  // 设置时变电场
  useEffect(() => {
    setElectricField({
      type: FieldType.ELECTRIC,
      function: sineFunction(1000, 2 * Math.PI), // E = 1000 * sin(2πt) V/m
      direction: [0, 1, 0], // Y 方向
    });
  }, [setElectricField]);

  // 设置时变磁场
  useEffect(() => {
    setMagneticField({
      type: FieldType.MAGNETIC,
      function: cosineFunction(0.5, Math.PI), // B = 0.5 * cos(πt) T
      direction: [0, 0, 1], // Z 方向
    });
  }, [setMagneticField]);

  // 添加示例电荷
  useEffect(() => {
    // 电子
    addCharge({
      id: 'electron_1',
      charge: -1.6e-19,
      mass: 9.11e-31,
      position: [-2, 0, 0],
      velocity: [1e6, 0, 0],
    });

    // 质子
    addCharge({
      id: 'proton_1',
      charge: 1.6e-19,
      mass: 1.67e-27,
      position: [2, 0, 0],
      velocity: [-5e5, 0, 0],
    });
  }, []);

  // 计算电磁感应
  const induction = calculateInduction([0, 1, 0]); // 面积向量指向 Y 方向

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* 控制面板 */}
      <div style={{ padding: '16px', background: '#1f2937', color: 'white' }}>
        <h2>电磁学扩展示例</h2>

        {/* 显示选项 */}
        <div style={{ display: 'flex', gap: '16px', marginTop: '8px' }}>
          <label>
            <input
              type="checkbox"
              checked={showFieldLines}
              onChange={(e) => setShowFieldLines(e.target.checked)}
            />
            场线
          </label>
          <label>
            <input
              type="checkbox"
              checked={showCharges}
              onChange={(e) => setShowCharges(e.target.checked)}
            />
            电荷
          </label>
          <label>
            <input
              type="checkbox"
              checked={showInduction}
              onChange={(e) => setShowInduction(e.target.checked)}
            />
            电磁感应
          </label>
        </div>

        {/* 时间控制 */}
        <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center' }}>
          <span>时间:</span>
          <span>{currentTime.toFixed(2)}s</span>
          <input
            type="range"
            min="0"
            max="10"
            step="0.01"
            value={currentTime}
            onChange={(e) => setTime(Number(e.target.value))}
            style={{ width: '200px' }}
          />
          <span>时间缩放:</span>
          <input
            type="range"
            min="0.1"
            max="2"
            step="0.1"
            value={timeScale}
            onChange={(e) => setTimeScale(Number(e.target.value))}
          />
          <span>{timeScale}x</span>
        </div>

        {/* 场信息 */}
        <div style={{ marginTop: '8px', fontSize: '14px', color: '#9ca3af' }}>
          电场: Y 方向, E = 1000 * sin(2πt) V/m |
          磁场: Z 方向, B = 0.5 * cos(πt) T |
          电荷数: {charges.length}
        </div>

        {/* 电磁感应信息 */}
        {showInduction && (
          <div style={{ marginTop: '8px', fontSize: '14px' }}>
            <span>磁通量 Φ: {induction.flux.toExponential(2)} Wb</span>
            <span style={{ marginLeft: '16px' }}>
              感应电动势 ε: {induction.emf.toExponential(2)} V
            </span>
            <span style={{ marginLeft: '16px' }}>
              电流方向: {induction.currentDirection || '无'}
            </span>
          </div>
        )}
      </div>

      {/* 3D 视图 */}
      <div style={{ flex: 1 }}>
        <Canvas shadows camera={{ position: [5, 5, 5], fov: 50 }}>
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} castShadow />
          <gridHelper args={[20, 20]} />
          <axesHelper args={[3]} />

          {/* 电场线 */}
          {showFieldLines && electricFieldConfig && (
            <ElectricFieldLines
              config={electricFieldConfig}
              time={currentTime}
              getElectricFieldAt={getElectricFieldAt}
              lineCount={20}
              maxSegments={100}
              color="#6366f1"
            />
          )}

          {/* 磁场线 */}
          {showFieldLines && magneticFieldConfig && (
            <MagneticFieldLines
              config={magneticFieldConfig}
              time={currentTime}
              getMagneticFieldAt={getMagneticFieldAt}
              coilRadius={1}
              current={1}
              color="#10b981"
            />
          )}

          {/* 电荷 */}
          {showCharges && charges.map((charge) => (
            <ChargeRenderer
              key={charge.id}
              charge={charge}
              showTrajectory={true}
              showVelocity={true}
              showForce={true}
              force={calculateLorentzForceAt(charge.id).force}
            />
          ))}

          {/* 电磁感应指示器 */}
          {showInduction && (
            <group position={[0, 3, 0]}>
              <InductionIndicator
                induction={induction}
                area={[0, 1, 0]}
                showFlux={true}
                showEMF={true}
                showCurrentDirection={true}
              />
            </group>
          )}
        </Canvas>
      </div>
    </div>
  );
}

// ============================================================================
// 示例 5: 综合应用（所有功能集成）
// ============================================================================

export function IntegratedExample() {
  const [activeTab, setActiveTab] = useState<'mdi' | 'editor' | 'recording' | 'electromagnetic'>('mdi');

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* 标签页导航 */}
      <div style={{ padding: '16px', background: '#1f2937', color: 'white' }}>
        <h1>Physis 3 - P3 扩展功能综合示例</h1>
        <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
          <button
            onClick={() => setActiveTab('mdi')}
            style={{ background: activeTab === 'mdi' ? '#6366f1' : '#374151' }}
          >MDI 多文档界面</button>
          <button
            onClick={() => setActiveTab('editor')}
            style={{ background: activeTab === 'editor' ? '#6366f1' : '#374151' }}
          >场景编辑器</button>
          <button
            onClick={() => setActiveTab('recording')}
            style={{ background: activeTab === 'recording' ? '#6366f1' : '#374151' }}
          >录制与回放</button>
          <button
            onClick={() => setActiveTab('electromagnetic')}
            style={{ background: activeTab === 'electromagnetic' ? '#6366f1' : '#374151' }}
          >电磁学扩展</button>
        </div>
      </div>

      {/* 内容区域 */}
      <div style={{ flex: 1 }}>
        {activeTab === 'mdi' && <MDIExample />}
        {activeTab === 'editor' && <SceneEditorExample />}
        {activeTab === 'recording' && <SceneRecordingExample />}
        {activeTab === 'electromagnetic' && <ElectromagneticExample />}
      </div>
    </div>
  );
}

// ============================================================================
// 导出所有示例
// ============================================================================

export default {
  MDIExample,
  SceneEditorExample,
  SceneRecordingExample,
  ElectromagneticExample,
  IntegratedExample,
};
