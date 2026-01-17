/**
 * 自定义 React Hooks 统一导出
 *
 * 使用方式:
 * import { useToggle, useLocalStorage, useDebounce } from '@/hooks';
 */

export { useToggle } from './useToggle';
export { useLocalStorage } from './useLocalStorage';
export { useDebounce } from './useDebounce';
export { useInterval } from './useInterval';
export { usePrevious } from './usePrevious';
export { useIntersectionObserver } from './useIntersectionObserver';
export { useMediaQuery } from './useMediaQuery';
export { useWindowSize } from './useWindowSize';
export { useOnClickOutside } from './useOnClickOutside';
export { useFetch } from './useFetch';
export { useCopyToClipboard } from './useCopyToClipboard';
export { useLogger } from './useLogger';
export { useKeyboardShortcuts, createShortcut, getShortcutDisplayText } from './useKeyboardShortcuts';
export type { KeyboardShortcut, KeyboardShortcutMap } from './useKeyboardShortcuts';
export { useHotkey } from './useHotkey';
export type { HotkeyOptions } from './useHotkey';

// 参数同步 Hooks
export { useParameterSync, useParameterSyncForBody, useParameterChangeListener } from './useParameterSync';
export type { ParameterConfig, ParameterChangeListener } from './useParameterSync';

// 测量工具 Hooks
export { useMeasurementTool } from './useMeasurementTool';
export type { MeasurementToolConfig, Measurement, MeasurementPoint, MeasurementType } from './useMeasurementTool';
export { DistanceMeasurement, AngleMeasurement, VelocityMeasurement } from './useMeasurementTool';

// 截图 Hooks
export { useScreenshot, useScreenshotWithButton } from './useScreenshot';
export type { ScreenshotOptions, UseScreenshotReturn, UseScreenshotWithButtonReturn } from './useScreenshot';

// 用户设置 Hooks
export {
  useSettings,
  useThemeSettings,
  useSimulationSettings,
  useViewportSettings,
  useDataSettings,
  clearUserSettings,
  getDefaultSettings,
  validateSettings,
} from './useSettings';
export type {
  UserSettings,
  ThemeSettings,
  SimulationSettings,
  ViewportSettings,
  DataSettings,
  UseSettingsReturn,
} from './useSettings';

// 限流 Hooks
export {
  useThrottle,
  useDebounceFn,
  useTokenBucket,
  useSlidingWindow,
  TokenBucket,
  SlidingWindow,
  WebSocketRateLimiter,
} from './useRateLimit';
export type {
  UseThrottleReturn,
  UseDebounceFnReturn,
  TokenBucketConfig,
  TokenBucketState,
  UseTokenBucketReturn,
  SlidingWindowConfig,
  UseSlidingWindowReturn,
  WebSocketRateLimitConfig,
} from './useRateLimit';

// 数据缓存 Hooks
export {
  useDataCache,
  useCachedFetch,
  DataCache,
} from './useDataCache';
export type {
  CacheItem,
  CacheConfig,
  CacheOptions,
  CacheStats,
  UseDataCacheReturn,
  UseCachedFetchReturn,
} from './useDataCache';

// 分页 Hooks
export {
  usePagination,
  useInfiniteScroll,
} from './usePagination';
export type {
  PaginationConfig,
  PaginationState,
  PaginatedData,
  FetchDataFn,
  UsePaginationReturn,
  UseInfiniteScrollReturn,
} from './usePagination';

// MDI 管理器 Hooks
export { useMDIManager } from './useMDIManager';
export type {
  SceneWindowConfig,
  SceneWindow,
  SyncConfig,
  UseMDIManagerReturn,
  WindowState,
  WindowLayout,
} from './useMDIManager';

// 多场景同步控制 Hooks
export { useMultiSceneSync } from './useMultiSceneSync';
export type {
  SyncEvent,
  SyncEventListener,
  SyncEventType,
  PlaybackState,
  ParameterChangeData,
  UseMultiSceneSyncReturn,
} from './useMultiSceneSync';

// 场景编辑器 Hooks
export { useSceneEditor } from './useSceneEditor';
export type {
  SceneObject,
  SceneData,
  ObjectType,
  EditMode,
  Transform,
  PhysicsProperties,
  UseSceneEditorReturn,
} from './useSceneEditor';

// 场景点击检测 Hook
export { useSceneClick } from './useSceneClick';
export type { UseSceneClickOptions, UseSceneClickReturn } from './useSceneClick';

// 场景录制与回放 Hooks
export { useSceneRecorder } from './useSceneRecorder';
export type {
  RecordingStatus,
  Keyframe,
  ObjectState,
  RecordingConfig,
  RecordingData,
  PlaybackState,
  UseSceneRecorderReturn,
} from './useSceneRecorder';

// 电磁场 Hooks
export { useElectromagneticField } from './useElectromagneticField';
export {
  sineFunction,
  cosineFunction,
  constantFunction,
  linearFunction,
  exponentialDecayFunction,
} from './useElectromagneticField';
export {
  calculateElectricField,
  calculateMagneticFieldWire,
  calculateLorentzForce,
  calculateMagneticFlux,
  calculateInducedEMF,
  PHYSICS_CONSTANTS,
} from './useElectromagneticField';
export type {
  FieldType,
  TimeVaryingFunction,
  TimeVaryingFieldConfig,
  ElectricField,
  MagneticField,
  ChargeState,
  LorentzForce,
  ElectromagneticInduction,
  UseElectromagneticFieldReturn,
} from './useElectromagneticField';
