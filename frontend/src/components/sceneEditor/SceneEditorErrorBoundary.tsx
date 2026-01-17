/**
 * SceneEditorErrorBoundary - 场景编辑器错误边界
 *
 * 捕获场景编辑器中的渲染错误
 */

import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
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

    this.setState({
      error,
      errorInfo,
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#1f2937',
          color: '#ef4444',
          padding: '20px',
        }}>
          <h2>场景编辑器崩溃了</h2>
          <details style={{ marginTop: '20px', maxWidth: '800px' }}>
            <summary>错误详情 (点击查看)</summary>
            <pre style={{
              background: '#111827',
              padding: '16px',
              borderRadius: '8px',
              overflow: 'auto',
              marginTop: '16px',
              color: '#fca5a5',
            }}>
              {this.state.error?.toString()}
              {'\n\n'}
              {this.state.errorInfo?.componentStack}
            </pre>
          </details>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: '20px',
              padding: '10px 20px',
              background: '#6366f1',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            重新加载
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default SceneEditorErrorBoundary;
