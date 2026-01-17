/**
 * ObjectSelector - 物体选择器组件
 *
 * 用于向仿真场景中添加物体
 */

import React, { useState } from 'react';
import { getWebSocketService } from '@/services/WebSocketService';
import { MessageType } from '@/negotiate/types';
import { useSimulationStore } from '@/store/useSimulationStore';

export interface ObjectType {
  id: string;
  name: string;
  type: 'sphere' | 'box' | 'cylinder' | 'plane';
  icon: JSX.Element;
}

export const AVAILABLE_OBJECT_TYPES: ObjectType[] = [
  { 
    id: 'sphere', 
    name: '球体', 
    type: 'sphere', 
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <circle cx="12" cy="12" r="10" strokeWidth="2" />
      </svg>
    )
  },
  { 
    id: 'box', 
    name: '立方体', 
    type: 'box', 
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="2" />
      </svg>
    )
  },
  { 
    id: 'cylinder', 
    name: '圆柱体', 
    type: 'cylinder', 
    icon: (
       <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3c-4.418 0-8 1.79-8 4v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7c0-2.21-3.582-4-8-4z" />
        <ellipse cx="12" cy="7" rx="8" ry="4" strokeWidth={2} />
      </svg>
    )
  },
];

// 默认参数值
const DEFAULT_PARAMS = {
  mass: 1.0,
  positionX: 0,
  positionY: 2,
  positionZ: 0,
  velocityX: 0,
  velocityY: 0,
  velocityZ: 0,
};

export function ObjectSelector({ baseDelay = 0 }: { baseDelay?: number }) {
  const { simulationId, bodies, removeBody, clearBodies } = useSimulationStore();
  const wsService = getWebSocketService();

  const [selectedType, setSelectedType] = useState<ObjectType>(AVAILABLE_OBJECT_TYPES[0]);
  const [mass, setMass] = useState(DEFAULT_PARAMS.mass);
  const [positionX, setPositionX] = useState(DEFAULT_PARAMS.positionX);
  const [positionY, setPositionY] = useState(DEFAULT_PARAMS.positionY);
  const [positionZ, setPositionZ] = useState(DEFAULT_PARAMS.positionZ);
  const [velocityX, setVelocityX] = useState(DEFAULT_PARAMS.velocityX);
  const [velocityY, setVelocityY] = useState(DEFAULT_PARAMS.velocityY);
  const [velocityZ, setVelocityZ] = useState(DEFAULT_PARAMS.velocityZ);

  const handleAddObject = () => {
    if (!simulationId) {
      console.warn('[ObjectSelector] 没有活动仿真，无法添加物体');
      return;
    }

    const message = {
      type: MessageType.CMD_ADD_OBJECT,
      timestamp: Date.now(),
      payload: {
        simulation_id: simulationId,
        object_type: selectedType.type,
        mass: mass,
        position: [positionX, positionY, positionZ],
        velocity: [velocityX, velocityY, velocityZ],
        radius: selectedType.type === 'sphere' ? 0.5 : (selectedType.type === 'cylinder' ? 0.5 : undefined),
        size: selectedType.type === 'box' ? [1, 1, 1] : undefined,
        height: selectedType.type === 'cylinder' ? 1.0 : undefined,
      },
    };

    console.log('[ObjectSelector] 发送消息:', message);
    wsService.send(message);
    console.log('[ObjectSelector] 消息已发送');

    // 重置表单到默认值（方便添加下一个物体）
    // resetForm(); // Keep values for easy duplication
  };

  // 重置表单到默认值
  const resetForm = () => {
    setMass(DEFAULT_PARAMS.mass);
    setPositionX(DEFAULT_PARAMS.positionX);
    setPositionY(DEFAULT_PARAMS.positionY);
    setPositionZ(DEFAULT_PARAMS.positionZ);
    setVelocityX(DEFAULT_PARAMS.velocityX);
    setVelocityY(DEFAULT_PARAMS.velocityY);
    setVelocityZ(DEFAULT_PARAMS.velocityZ);
  };

  // 删除单个物体
  const handleRemoveBody = (bodyId: string) => {
    if (!simulationId) {
      console.warn('[ObjectSelector] 没有活动仿真，无法删除物体');
      return;
    }

    // 发送删除命令到后端
    const message = {
      type: MessageType.CMD_REMOVE_OBJECT,
      timestamp: Date.now(),
      payload: {
        simulation_id: simulationId,
        object_id: bodyId,
      },
    };
    wsService.send(message);
    removeBody(bodyId);
  };

  return (
    <div className="space-y-3">
      {/* Type Selection */}
      <div className="flex gap-2 animate-cascade-in" style={{ animationDelay: `${baseDelay}ms` }}>
        {AVAILABLE_OBJECT_TYPES.map((type) => (
          <button
            key={type.id}
            onClick={() => setSelectedType(type)}
            className={`flex-1 py-1.5 rounded-lg flex flex-col items-center justify-center gap-1 transition-all ${
              selectedType.id === type.id
                ? 'bg-skin-primary/20 text-skin-primary ring-1 ring-skin-primary/50'
                : 'bg-skin-base/5 text-skin-muted hover:bg-skin-base/10 hover:text-skin-text'
            }`}
          >
            {type.icon}
            <span className="text-[10px] font-medium uppercase tracking-wider">{type.name}</span>
          </button>
        ))}
      </div>

      {/* Parameters Grid */}
      <div className="grid grid-cols-2 gap-2">
         {/* Mass */}
         <div className="col-span-2 space-y-1 animate-cascade-in" style={{ animationDelay: `${baseDelay + 100}ms` }}>
            <label className="text-[10px] text-skin-muted uppercase tracking-wider">质量 (kg)</label>
            <input
               type="number"
               value={mass}
               onChange={(e) => setMass(parseFloat(e.target.value))}
               className="w-full bg-skin-base/10 border border-skin-border/20 rounded px-2 py-1 text-xs text-skin-text outline-none focus:border-skin-primary/50 focus:ring-1 focus:ring-skin-primary/50 transition-all"
               step={0.1}
               min={0.1}
            />
         </div>

         {/* Position */}
         <div className="col-span-2 animate-cascade-in" style={{ animationDelay: `${baseDelay + 200}ms` }}>
            <label className="text-[10px] text-skin-muted uppercase tracking-wider mb-1 block">位置 (x, y, z)</label>
            <div className="flex gap-1">
               <input type="number" value={positionX} onChange={(e) => setPositionX(parseFloat(e.target.value))} className="flex-1 bg-skin-base/10 border border-skin-border/20 rounded px-1 py-1 text-xs text-center text-skin-text outline-none focus:border-skin-primary/50 focus:ring-1 focus:ring-skin-primary/50 transition-all" placeholder="X" />
               <input type="number" value={positionY} onChange={(e) => setPositionY(parseFloat(e.target.value))} className="flex-1 bg-skin-base/10 border border-skin-border/20 rounded px-1 py-1 text-xs text-center text-skin-text outline-none focus:border-skin-primary/50 focus:ring-1 focus:ring-skin-primary/50 transition-all" placeholder="Y" />
               <input type="number" value={positionZ} onChange={(e) => setPositionZ(parseFloat(e.target.value))} className="flex-1 bg-skin-base/10 border border-skin-border/20 rounded px-1 py-1 text-xs text-center text-skin-text outline-none focus:border-skin-primary/50 focus:ring-1 focus:ring-skin-primary/50 transition-all" placeholder="Z" />
            </div>
         </div>

         {/* Velocity */}
         <div className="col-span-2 animate-cascade-in" style={{ animationDelay: `${baseDelay + 300}ms` }}>
            <label className="text-[10px] text-skin-muted uppercase tracking-wider mb-1 block">速度 (vx, vy, vz)</label>
            <div className="flex gap-1">
               <input type="number" value={velocityX} onChange={(e) => setVelocityX(parseFloat(e.target.value))} className="flex-1 bg-skin-base/10 border border-skin-border/20 rounded px-1 py-1 text-xs text-center text-skin-text outline-none focus:border-skin-primary/50 focus:ring-1 focus:ring-skin-primary/50 transition-all" placeholder="VX" />
               <input type="number" value={velocityY} onChange={(e) => setVelocityY(parseFloat(e.target.value))} className="flex-1 bg-skin-base/10 border border-skin-border/20 rounded px-1 py-1 text-xs text-center text-skin-text outline-none focus:border-skin-primary/50 focus:ring-1 focus:ring-skin-primary/50 transition-all" placeholder="VY" />
               <input type="number" value={velocityZ} onChange={(e) => setVelocityZ(parseFloat(e.target.value))} className="flex-1 bg-skin-base/10 border border-skin-border/20 rounded px-1 py-1 text-xs text-center text-skin-text outline-none focus:border-skin-primary/50 focus:ring-1 focus:ring-skin-primary/50 transition-all" placeholder="VZ" />
            </div>
         </div>
      </div>

      {/* Add Button */}
      <button
        onClick={handleAddObject}
        disabled={!simulationId}
        className="w-full py-2 text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed bg-skin-primary text-white rounded-lg hover:bg-skin-primary-hover shadow-lg shadow-skin-primary/20 transition-all active:scale-95"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        添加物体
      </button>

      {/* Object List */}
      <div className="mt-4 pt-4 border-t border-skin-border/10 animate-cascade-in" style={{ animationDelay: `${baseDelay + 500}ms` }}>
        <div className="flex items-center justify-between mb-2">
           <h3 className="text-[10px] text-skin-muted uppercase tracking-wider font-bold">Active Objects</h3>
           <span className="text-[10px] bg-skin-base/10 px-1.5 rounded text-skin-text/70">{Object.keys(bodies).length}</span>
        </div>
        
        <div className="space-y-1 max-h-32 overflow-y-auto custom-scrollbar pr-1">
           {Object.keys(bodies).length === 0 ? (
              <p className="text-xs text-skin-muted/50 text-center py-2">No objects in scene</p>
           ) : (
              Object.entries(bodies).map(([id, body]) => (
                 <div key={id} className="flex items-center justify-between bg-skin-base/5 p-1.5 rounded hover:bg-skin-base/10 transition-colors group">
                    <div className="flex items-center gap-2">
                       <span className="text-xs text-skin-text/70 font-mono truncate max-w-[80px]">{id}</span>
                    </div>
                    <button 
                       onClick={() => handleRemoveBody(id)}
                       className="text-skin-muted/30 hover:text-error-500 transition-colors opacity-0 group-hover:opacity-100 p-0.5"
                    >
                       <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                       </svg>
                    </button>
                 </div>
              ))
           )}
        </div>
      </div>
    </div>
  );
}
