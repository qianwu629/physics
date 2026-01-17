/**
 * ResonanceService - 共振现象 API 服务
 *
 * 调用后端 /api/v1/amplitude-frequency 端点
 */

// API 基础 URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// 请求参数类型
export interface AmplitudeFrequencyRequest {
  mass: number;
  spring_constant: number;
  damping: number;
  driving_amplitude: number;
  freq_min: number;
  freq_max: number;
  num_points: number;
}

// 响应数据类型
export interface AmplitudeFrequencyResponse {
  mass: number;
  spring_constant: number;
  damping: number;
  driving_amplitude: number;
  natural_frequency: number;
  damping_ratio: number;
  resonance_frequency: number;
  max_amplitude: number;
  frequencies: number[];
  amplitudes: number[];
  phases: number[];
  resonance_point: {
    frequency: number;
    amplitude: number;
    phase: number;
  } | null;
}

export interface ResonancePreset {
  preset_id: string;
  name: string;
  description: string;
  params: AmplitudeFrequencyRequest;
  theory: {
    natural_frequency: number;
    damping_ratio: number;
    resonance_frequency: number;
    note: string;
  };
}

/**
 * ResonanceService 单例类
 */
class ResonanceServiceClass {
  private baseUrl: string;

  constructor() {
    this.baseUrl = `${API_BASE_URL}/api/v1/amplitude-frequency`;
  }

  /**
   * 计算幅频特性曲线
   */
  async calculateCurve(request: AmplitudeFrequencyRequest): Promise<{
    success: boolean;
    data: AmplitudeFrequencyResponse;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/calculate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('计算幅频特性曲线失败:', error);
      throw error;
    }
  }

  /**
   * 获取预设场景列表
   */
  async getPresets(): Promise<{
    success: boolean;
    data: { presets: ResonancePreset[] };
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/presets`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('获取预设场景失败:', error);
      throw error;
    }
  }

  /**
   * 从预设计算幅频特性曲线
   */
  async calculateFromPreset(presetId: string): Promise<{
    success: boolean;
    data: {
      preset: ResonancePreset;
      response: AmplitudeFrequencyResponse;
    };
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/presets/${presetId}`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('从预设计算失败:', error);
      throw error;
    }
  }

  /**
   * 获取理论说明
   */
  async getTheory(): Promise<{
    success: boolean;
    data: {
      title: string;
      description: string;
      parameters: Record<string, unknown>;
      formulas: Record<string, unknown>;
      regimes: Record<string, unknown>;
      applications: string[];
    };
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/theory`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('获取理论说明失败:', error);
      throw error;
    }
  }
}

// 导出单例
export const ResonanceService = new ResonanceServiceClass();
