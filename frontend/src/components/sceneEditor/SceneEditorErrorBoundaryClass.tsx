/**
 * SceneEditorErrorBoundary - 场景编辑器错误边界
 * 捕获渲染错误并显示友好提示
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class SceneEditorErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[SceneEditorErrorBoundary] 捕获到错误:', error);
    console.error('[SceneEditorErrorBoundary] 错误信息:', errorInfo);

    // 将错误保存到 window 对象，方便调试
    if (typeof window !== 'undefined') {
      (window as any).__lastSceneEditorError = {
        error: error.toString(),
        stack: error.stack,
        componentStack: errorInfo.componentStack,
      };
    }

    this.setState({
      error,
      errorInfo,
    });
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div style={{
          width: '100vw',
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#1e293b',
          color: 'white',
          fontFamily: 'monospace',
          padding: '20px',
        }}>
          <div style={{
            maxWidth: '600px',
            background: '#0f172a',
            padding: '24px',
            borderRadius: '12px',
            border: '2px solid #ef4444',
          }}>
            <h1 style={{ color: '#ef4444', marginBottom: '16px' }}>
              ⚠️ 场景编辑器遇到错误
            </h1>

            <div style={{ marginBottom: '16px', color: '#94a3b8', fontSize: '14px' }}>
              <strong>错误信息:</strong>
            </div>
            <pre style={{
              background: '#0f172a',
              padding: '12px',
              borderRadius: '6px',
              overflow: 'auto',
              fontSize: '12px',
              color: '#ef4444',
              marginBottom: '16px',
              maxHeight: '200px',
            }}>
              {this.state.error?.toString()}
            </pre>

            {this.state.errorInfo && (
              <details style={{ marginBottom: '16px' }}>
                <summary style={{ cursor: 'pointer', color: '#3b82f6', marginBottom: '8px' }}>
                  查看错误堆栈
                </summary>
                <pre style={{
                  background: '#0f172a',
                  padding: '12px',
                  borderRadius: '6px',
                  overflow: 'auto',
                  fontSize: '10px',
                  color: '#94a3b8',
                  maxHeight: '200px',
                }}>
                  {this.state.errorInfo.componentStack}
                </pre>
              </details>
            )}

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
              <button
                onClick={this.handleReset}
                style={{
                  padding: '10px 20px',
                  background: '#3b82f6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                }}
              >
                🔄 重试
              </button>
              <button
                onClick={() => window.location.reload()}
                style={{
                  padding: '10px 20px',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                🔃 刷新页面
              </button>
            </div>

            <div style={{ marginTop: '16px', fontSize: '12px', color: '#64748b' }}>
              💡 提示: 错误信息已保存到 <code>window.__lastSceneEditorError</code>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default SceneEditorErrorBoundary;
