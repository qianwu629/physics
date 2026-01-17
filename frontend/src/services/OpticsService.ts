/**
 * OpticsService - 光学现象 API 服务
 *
 * 调用后端 /api/v1/optics 端点
 */

// API 基础 URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// ============== 类型定义 ==============

export interface ReflectionRequest {
  incident_angle: number;
  surface_normal: number[];
}

export interface ReflectionResponse {
  incident_angle_deg: number;
  reflection_angle_deg: number;
  incident_vector: { x: number; y: number };
  reflected_vector: { x: number; y: number };
  normal_vector: { x: number; y: number };
}

export interface RefractionRequest {
  incident_angle: number;
  n1: number;
  n2: number;
}

export interface RefractionResponse {
  incident_angle_deg: number;
  refraction_angle_deg: number | null;
  n1: number;
  n2: number;
  incident_vector: { x: number; y: number };
  refracted_vector: { x: number; y: number } | null;
  is_total_reflection: boolean;
}

export interface TotalReflectionRequest {
  n1: number;
  n2: number;
  incident_angle: number;
}

export interface TotalReflectionResponse {
  n1: number;
  n2: number;
  incident_angle_deg: number;
  critical_angle_deg: number | null;
  is_total_reflection: boolean;
  has_refraction: boolean;
}

export interface LensImagingRequest {
  lens_type: 'convex' | 'concave';
  focal_length: number;
  object_distance: number;
  object_height: number;
}

export interface LensImagingResponse {
  lens_type: string;
  focal_length: number;
  object_distance: number;
  image_distance: number;
  magnification: number;
  object_height: number;
  image_height: number;
  image_type: string;
}

export interface OpticsPreset {
  preset_id: string;
  name: string;
  endpoint: string;
  description: string;
  params: any;
}

// ============== OpticsService 单例类 ==============

class OpticsServiceClass {
  private baseUrl: string;

  constructor() {
    this.baseUrl = `${API_BASE_URL}/api/v1/optics`;
  }

  /**
   * 计算光的反射
   */
  async calculateReflection(request: ReflectionRequest): Promise<{
    success: boolean;
    data: ReflectionResponse;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/reflection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('计算反射失败:', error);
      throw error;
    }
  }

  /**
   * 计算光的折射
   */
  async calculateRefraction(request: RefractionRequest): Promise<{
    success: boolean;
    data: RefractionResponse;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/refraction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('计算折射失败:', error);
      throw error;
    }
  }

  /**
   * 计算全反射
   */
  async calculateTotalReflection(request: TotalReflectionRequest): Promise<{
    success: boolean;
    data: TotalReflectionResponse;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/total-reflection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('计算全反射失败:', error);
      throw error;
    }
  }

  /**
   * 计算透镜成像
   */
  async calculateLensImaging(request: LensImagingRequest): Promise<{
    success: boolean;
    data: LensImagingResponse;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/lens-imaging`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error('计算透镜成像失败:', error);
      throw error;
    }
  }

  /**
   * 获取预设场景列表
   */
  async getPresets(): Promise<{
    success: boolean;
    data: { presets: OpticsPreset[] };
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
export const OpticsService = new OpticsServiceClass();
