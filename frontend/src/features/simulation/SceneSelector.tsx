import React, { useState, useEffect } from 'react';
import { SceneCategory, SceneSummary, MessageType } from '@/negotiate/types';
import { getWebSocketService } from '@/services/WebSocketService';
import { useSimulationStore } from '@/store/useSimulationStore';

const MOCK_SCENES: SceneSummary[] = [
  {
    id: 'uniform_motion_basic',
    name: '匀速直线运动',
    category: SceneCategory.MECHANICS,
    description: '物体在无外力作用下做匀速直线运动',
  },
  {
    id: 'uniform_acceleration_basic',
    name: '匀变速直线运动',
    category: SceneCategory.MECHANICS,
    description: '物体在恒定外力作用下做匀加速运动',
  },
  {
    id: 'projectile_motion_basic',
    name: '抛体运动',
    category: SceneCategory.MECHANICS,
    description: '物体以一定角度抛出后的运动轨迹',
  },
  {
    id: 'circular_motion_basic',
    name: '圆周运动',
    category: SceneCategory.MECHANICS,
    description: '物体绕固定中心点做圆周运动',
  },
  {
    id: 'harmonic_motion_basic',
    name: '简谐运动',
    category: SceneCategory.MECHANICS,
    description: '物体在弹性力作用下做简谐振动',
  },
  {
    id: 'electromagnetic_lorentz',
    name: '洛伦兹力',
    category: SceneCategory.ELECTROMAGNETICS,
    description: '带电粒子在磁场中的回旋运动',
  },
];

const CATEGORY_LABELS: Record<SceneCategory, string> = {
  [SceneCategory.MECHANICS]: '力学',
  [SceneCategory.ELECTROMAGNETICS]: '电磁学',
  [SceneCategory.MOMENTUM]: '动量',
  [SceneCategory.WAVES]: '波动',
  [SceneCategory.OPTICS]: '光学',
};

// Map categories to icons
const CATEGORY_ICONS: Record<string, JSX.Element> = {
  [SceneCategory.MECHANICS]: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
    </svg>
  ),
  [SceneCategory.ELECTROMAGNETICS]: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  ),
  'default': (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
    </svg>
  )
};

export function SceneSelector() {
  const [scenes, setScenes] = useState<SceneSummary[]>(MOCK_SCENES);
  const [filteredScenes, setFilteredScenes] = useState<SceneSummary[]>(MOCK_SCENES);
  const [selectedCategory, setSelectedCategory] = useState<SceneCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const { selectedSceneId, setSelectedSceneId, currentScene, setCurrentScene, setSceneId, setSimulationId, reset } = useSimulationStore();

  useEffect(() => {
    let filtered = scenes;
    if (selectedCategory !== 'all') {
      filtered = filtered.filter((s) => s.category === selectedCategory);
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.name.toLowerCase().includes(query) ||
          s.description.toLowerCase().includes(query)
      );
    }
    setFilteredScenes(filtered);
  }, [scenes, selectedCategory, searchQuery]);

  const handleSelectScene = (scene: SceneSummary) => {
    // 重置当前仿真状态，防止状态泄露
    reset();
    
    setSelectedSceneId(scene.id);
    setCurrentScene(scene);
    setSceneId(scene.id);
    setSimulationId(scene.id);

    const wsService = getWebSocketService();

    // 启动仿真（CMD_START 会创建场景并发送 SCENE_LOADED）
    wsService.send({
      type: MessageType.CMD_START,
      timestamp: Date.now(),
      payload: {
        simulation_id: scene.id,
        scene_id: scene.id,
      },
    });
    console.log(`[SceneSelector] 启动仿真: ${scene.id}`);
  };

  const categoryCounts = scenes.reduce((acc, scene) => {
    acc[scene.category] = (acc[scene.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="flex flex-col h-full" data-testid="scene-selector">
      <div className="p-2 space-y-3 animate-cascade-in" style={{ animationDelay: '100ms' }}>
        {/* Search Bar */}
        <div className="relative group">
           <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
             <svg className="w-4 h-4 text-skin-muted group-focus-within:text-skin-primary transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
             </svg>
           </div>
           <input
            type="text"
            placeholder="搜索场景..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-skin-base/10 border border-skin-border/20 rounded-lg pl-9 pr-3 py-2 text-sm text-skin-text placeholder-skin-muted/50 outline-none focus:border-skin-primary/50 focus:ring-1 focus:ring-skin-primary/50 transition-all"
          />
        </div>

        {/* Categories */}
        <div className="flex flex-wrap gap-1.5">
          <CategoryFilterButton
            category="all"
            label="全部"
            count={scenes.length}
            selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
          />
          {Object.values(SceneCategory).map((category) => (
            <CategoryFilterButton
              key={category}
              category={category}
              label={CATEGORY_LABELS[category]}
              count={categoryCounts[category] || 0}
              selected={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
            />
          ))}
        </div>
      </div>

      <div className="flex-1 px-1 py-2">
        {loading ? (
          <div className="text-center py-8 animate-cascade-in">
            <div className="w-6 h-6 border-2 border-skin-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-skin-muted">加载中...</p>
          </div>
        ) : filteredScenes.length === 0 ? (
          <div className="text-center py-8 flex flex-col items-center animate-cascade-in">
            <svg className="w-8 h-8 text-skin-muted/30 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-xs text-skin-muted">未找到场景</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredScenes.map((scene, index) => (
              <div 
                key={scene.id} 
                className="animate-cascade-in"
                style={{ animationDelay: `${200 + index * 100}ms` }}
              >
                <SceneCard
                  scene={scene}
                  selected={selectedSceneId === scene.id}
                  onClick={() => handleSelectScene(scene)}
                  index={index}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CategoryFilterButton({
  category,
  label,
  count,
  selected,
  onClick,
}: {
  category: SceneCategory | 'all';
  label: string;
  count: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all duration-200 border flex items-center gap-1.5 ${
        selected
          ? 'bg-skin-primary/20 border-skin-primary/50 text-skin-primary shadow-sm'
          : 'bg-skin-base/5 border-transparent text-skin-muted hover:bg-skin-base/10 hover:text-skin-text'
      }`}
    >
      {label}
      <span className={`px-1 rounded-full text-[9px] ${
        selected ? 'bg-skin-primary/30 text-skin-text' : 'bg-skin-base/10 text-skin-muted'
      }`}>
        {count}
      </span>
    </button>
  );
}

function SceneCard({
  scene,
  selected,
  onClick,
  index
}: {
  scene: SceneSummary;
  selected: boolean;
  onClick: () => void;
  index: number;
}) {
  const Icon = CATEGORY_ICONS[scene.category] || CATEGORY_ICONS['default'];
  
  return (
    <button
      onClick={onClick}
      className={`w-full p-3 rounded-xl text-left transition-all duration-300 group relative overflow-hidden ${
        selected
          ? 'bg-gradient-to-br from-skin-primary/20 to-skin-primary/5 border border-skin-primary/50 shadow-sm'
          : 'bg-skin-base/5 border border-skin-border/10 hover:bg-skin-base/10 hover:border-skin-border/20'
      }`}
    >
      {/* Active Indicator Line */}
      {selected && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-skin-primary shadow-[0_0_10px_rgb(var(--color-primary))]" />
      )}

      <div className="flex items-start gap-3">
        <div className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
          selected ? 'bg-skin-primary/20 text-skin-primary' : 'bg-skin-base/10 text-skin-muted group-hover:text-skin-text'
        }`}>
          {Icon}
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className={`text-sm font-bold mb-0.5 truncate transition-colors ${selected ? 'text-skin-primary' : 'text-skin-text group-hover:text-skin-primary'}`}>
            {scene.name}
          </h3>
          <p className="text-xs text-skin-muted line-clamp-2 leading-relaxed group-hover:text-skin-text/70 transition-colors">
            {scene.description}
          </p>
        </div>
      </div>
      
      {/* Subtle Glow Effect on Hover */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-skin-text/5 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] pointer-events-none" />
    </button>
  );
}
