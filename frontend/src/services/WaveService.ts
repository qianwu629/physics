/**
 * WaveService - 波动与传播 API 服务
 *
 * 调用后端 /api/v1/wave 端点
 */

// API 基础 URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// ============== 类型定义 ==============

export interface MechanicalWaveRequest {
  amplitude: number;
  frequency: number;
  wave_speed: number;
  num_points: number;
  length: number;
  duration: number;
}

export interface MechanicalWaveResponse {
  amplitude: number;
  frequency: number;
  wave_speed: number;
  angular_frequency: number;
  wave_number: number;
  wavelength: number;
  time: number;
  x: number[];
  y: number[];
}

export interface WaveSuperpositionRequest {
  wave1_amplitude: number;
  wave1_frequency: number;
  wave1_phase: number;
  wave2_amplitude: number;
  wave2_frequency: number;
  wave2_phase: number;
  wave_speed: number;
  num_points: number;
  length: number;
}

export interface WaveSuperpositionResponse {
  wave1: {
    amplitude: number;
    frequency: number;
    phase: number;
    y: number[];
  };
  wave2: {
    amplitude: number;
    frequency: number;
    phase: number;
    y: number[];
  };
  superposition: {
    y: number[];
  };
  time: number;
  x: number[];
}

export interface StandingWaveRequest {
  amplitude: number;
  frequency: number;
  wave_speed: number;
  harmonic: number;
  num_points: number;
  length: number;
}

export interface StandingWaveResponse {
  amplitude: number;
  frequency: number;
  harmonic: number;
  wavelength: number;
  angular_frequency: number;
  wave_number: number;
  nodes: number[];
  antinodes: number[];
  time: number;
  x: number[];
  y: number[];
}

export interface DopplerEffectRequest {
  source_frequency: number;
  wave_speed: number;
  source_velocity: number;
  observer_velocity: number;
}

export interface DopplerEffectResponse {
  source_frequency: number;
  observed_frequency: number;
  frequency_shift: number;
  frequency_shift_percent: number;
  wavelength_source: number;
  wavelength_observed: number;
  wave_speed: number;
  source_velocity: number;
  observer_velocity: number;
}

export interface WaveTypeRequest {
  wave_type: 'transverse' | 'longitudinal';
  amplitude: number;
  frequency: number;
  wave_speed: number;
  num_points: number;
  length: number;
}

export interface WaveTypeResponse {
  wave_type: string;
  description: string;
  equilibrium_x?: number[];
  displacement_y?: number[];
  actual_x?: number[];
  displacement?: number[];
  strain?: number[];
  amplitude: number;
  frequency: number;
  wavelength: number;
  time: number;
}

export interface WavePreset {
  preset_id: string;
  name: string;
  endpoint: string;
  description: string;
  params: any;
}

// ============== WaveService 单例类 ==============

class WaveServiceClass {
  private baseUrl: string;

  constructor() {
    this.baseUrl = `${API_BASE_URL}/api/v1/wave`;
  }

  /**
   * 模拟机械波传播
   */
  async simulateMechanicalWave(request: MechanicalWaveRequest, time: number): Promise<{
    success: boolean;
    data: MechanicalWaveResponse;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/mechanical?time=${time}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('模拟机械波失败:', error);
      throw error;
    }
  }

  /**
   * 模拟波的叠加
   */
  async simulateWaveSuperposition(request: WaveSuperpositionRequest, time: number): Promise<{
    success: boolean;
    data: WaveSuperpositionResponse;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/superposition?time=${time}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('模拟波的叠加失败:', error);
      throw error;
    }
  }

  /**
   * 模拟驻波
   */
  async simulateStandingWave(request: StandingWaveRequest, time: number): Promise<{
    success: boolean;
    data: StandingWaveResponse;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/standing?time=${time}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('模拟驻波失败:', error);
      throw error;
    }
  }

  /**
   * 计算多普勒效应
   */
  async calculateDoppler(request: DopplerEffectRequest): Promise<{
    success: boolean;
    data: DopplerEffectResponse;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/doppler`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('计算多普勒效应失败:', error);
      throw error;
    }
  }

  /**
   * 模拟横波或纵波
   */
  async simulateWaveType(request: WaveTypeRequest, time: number): Promise<{
    success: boolean;
    data: WaveTypeResponse;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/wave-type?time=${time}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('模拟波动类型失败:', error);
      throw error;
    }
  }

  /**
   * 获取预设场景列表
   */
  async getPresets(): Promise<{
    success: boolean;
    data: { presets: WavePreset[] };
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/presets`);

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('获取预设场景失败:', error);
      throw error;
    }
  }

  /**
   * 获取理论说明
   */
  async getTheory(): Promise<{
    success: boolean;
    data: any;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/theory`);

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('获取理论说明失败:', error);
      throw error;
    }
  }
}

// 导出单例
export const WaveService = new WaveServiceClass();
