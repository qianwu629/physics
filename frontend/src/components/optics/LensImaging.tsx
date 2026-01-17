/**
 * LensImaging - 透镜成像可视化
 *
 * 功能:
 * - 凸透镜/凹透镜成像计算
 * - 参数实时调节
 * - 成像结果可视化
 */

import React, { useState, useEffect } from 'react';
import {
  OpticsService,
  LensImagingRequest,
  LensImagingResponse,
} from '@/services/OpticsService';

// 默认参数
const DEFAULT_PARAMS: LensImagingRequest = {
  lens_type: 'convex',
  focal_length: 10.0,
  object_distance: 15.0,
  object_height: 2.0,
};

/**
 * LensImaging 组件
 */
export function LensImaging() {
  // 状态管理
  const [params, setParams] = useState<LensImagingRequest>(DEFAULT_PARAMS);
  const [response, setResponse] = useState<LensImagingResponse | null>(null);
  const [loading, setLoading] = useState(false);

  // 计算成像
  const calculateImaging = async () => {
    setLoading(true);
    try {
      const result = await OpticsService.calculateLensImaging(params);
      if (result.success) {
        setResponse(result.data);
      }
    } catch (err) {
      console.error('计算成像失败:', err);
    } finally {
      setLoading(false);
    }
  };

  // 初始计算
  useEffect(() => {
    calculateImaging();
  }, []);

  // 更新参数
  const updateParam = <K extends keyof LensImagingRequest>(
    key: K,
    value: LensImagingRequest[K]
  ) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  // 判断像的性质
  const getImageNatureColor = () => {
    if (!response) return '#6366f1';
    if (response.image_type.includes('实像')) return '#10b981'; // 绿色
    if (response.image_type.includes('虚像')) return '#f59e0b'; // 橙色
    return '#ef4444'; // 红色
  };

  return (
    <div className="flex flex-col gap-4 p-4 bg-white/10 dark:bg-black/20 rounded-lg backdrop-blur-sm">
      {/* 标题 */}
      <div>
        <h2 className="text-xl font-bold text-gray-800 dark:text-white">
          透镜成像
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          1/f = 1/u + 1/v | M = -v/u = hᵢ/hₒ
        </p>
      </div>

      {/* 透镜类型选择 */}
      <div className="flex items-center gap-4">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
          透镜类型:
        </label>
        <select
          value={params.lens_type}
          onChange={(e) => updateParam('lens_type', e.target.value as 'convex' | 'concave')}
          className="px-3 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded-md text-sm"
        >
          <option value="convex">凸透镜</option>
          <option value="concave">凹透镜</option>
        </select>
      </div>

      {/* 参数控制面板 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* 焦距 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            焦距 f (cm) {params.lens_type === 'convex' ? '正' : '负'}
          </label>
          <input
            type="number"
            step="1"
            min={params.lens_type === 'convex' ? 1 : -50}
            max={params.lens_type === 'convex' ? 50 : -1}
            value={params.focal_length}
            onChange={(e) => updateParam('focal_length', parseFloat(e.target.value) || 10.0)}
            className="px-2 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>

        {/* 物距 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            物距 u (cm)
          </label>
          <input
            type="number"
            step="1"
            min="1"
            max="200"
            value={params.object_distance}
            onChange={(e) => updateParam('object_distance', parseFloat(e.target.value) || 15.0)}
            className="px-2 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>

        {/* 物体高度 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            物体高度 hₒ (cm)
          </label>
          <input
            type="number"
            step="0.5"
            min="0.1"
            max="20"
            value={params.object_height}
            onChange={(e) => updateParam('object_height', parseFloat(e.target.value) || 2.0)}
            className="px-2 py-1 bg-white/50 dark:bg/black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>

        {/* 计算按钮 */}
        <div className="flex items-end">
          <button
            onClick={calculateImaging}
            disabled={loading}
            className="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white rounded-md font-medium transition-colors"
          >
            {loading ? '计算中...' : '计算成像'}
          </button>
        </div>
      </div>

      {/* 成像结果 */}
      {response && (
        <>
          {/* 像的性质 */}
          <div
            className="px-4 py-2 rounded-md text-sm font-medium"
            style={{ backgroundColor: getImageNatureColor() + '20', color: getImageNatureColor() }}
          >
            像的性质: {response.image_type}
          </div>

          {/* 计算结果 */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 px-4 py-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-md">
            <div className="flex flex-col">
              <span className="text-xs text-gray-600 dark:text-gray-400">像距 v</span>
              <span className="text-sm font-mono font-bold text-indigo-700 dark:text-indigo-300">
                {Math.abs(response.image_distance) === Infinity ? '∞' : `${response.image_distance.toFixed(2)} cm`}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-gray-600 dark:text-gray-400">放大倍数 M</span>
              <span className="text-sm font-mono font-bold text-indigo-700 dark:text-indigo-300">
                {Math.abs(response.magnification) === Infinity ? '∞' : response.magnification.toFixed(2)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-gray-600 dark:text-gray-400">像高 hᵢ</span>
              <span className="text-sm font-mono font-bold text-indigo-700 dark:text-indigo-300">
                {Math.abs(response.image_height) === Infinity ? '∞' : `${response.image_height.toFixed(2)} cm`}
              </span>
            </div>
          </div>

          {/* 光路示意 */}
          <div className="relative h-32 bg-gray-100 dark:bg-gray-800 rounded-md overflow-hidden">
            {/* 光轴 */}
            <div className="absolute top-1/2 left-0 right-0 h-px bg-gray-400 dark:bg-gray-600" />

            {/* 透镜 */}
            <div className="absolute top-0 bottom-0 left-1/2 w-2 bg-blue-400 dark:bg-blue-600 rounded" style={{ transform: 'translateX(-50%)' }} />

            {/* 焦点 */}
            {params.focal_length > 0 && (
              <div className="absolute top-1/2 left-1/2 w-2 h-2 bg-yellow-500 rounded-full" style={{ transform: `translate(${params.focal_length * 3}px, -50%)` }} />
            )}
            {params.focal_length < 0 && (
              <div className="absolute top-1/2 left-1/2 w-2 h-2 bg-yellow-500 rounded-full" style={{ transform: `translate(${params.focal_length * 3}px, -50%)` }} />
            )}

            {/* 物体 */}
            <div className="absolute top-1/2 flex items-end justify-center" style={{ left: 0, transform: `translateY(-${params.object_height * 2}px)` }}>
              <div className="w-3 h-3 bg-green-500 rounded-full" />
              <span className="text-xs ml-1">物体</span>
            </div>

            {/* 像 */}
            {response.image_distance !== null && Math.abs(response.image_distance) !== Infinity && (
              <div
                className="absolute top-1/2 flex items-end justify-center"
                style={{
                  left: '50%',
                  transform: `translateX(${response.image_distance * 3}px) translateY(-${Math.abs(response.image_height) * 2}px)`
                }}
              >
                <div className="w-3 h-3 bg-orange-500 rounded-full" />
                <span className="text-xs ml-1">像</span>
              </div>
            )}
          </div>
        </>
      )}

      {/* 物理说明 */}
      <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800/50 rounded-md text-sm text-gray-700 dark:text-gray-300">
        <h4 className="font-semibold mb-2">透镜成像规律:</h4>
        <ul className="list-disc list-inside space-y-1">
          <li><strong>透镜成像公式</strong>: 1/f = 1/u + 1/v</li>
          <li><strong>放大倍数</strong>: M = -v/u = hᵢ/hₒ</li>
          <li><strong>凸透镜</strong>:
            <ul className="list-disc list-inside ml-4 text-xs">
              <li>u &gt; 2f: 倒立、缩小、实像（照相机）</li>
              <li>u = 2f: 倒立、等大、实像</li>
              <li>f &lt; u &lt; 2f: 倒立、放大、实像（投影仪）</li>
              <li>u &lt; f: 正立、放大、虚像（放大镜）</li>
            </ul>
          </li>
          <li><strong>凹透镜</strong>: 正立、缩小、虚像（近视眼镜）</li>
        </ul>
      </div>
    </div>
  );
}
