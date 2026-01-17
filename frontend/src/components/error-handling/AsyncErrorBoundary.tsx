import React, { Component, ReactNode } from 'react';
import { createLogger } from '@/utils/logger';

const logger = createLogger('AsyncErrorBoundary');

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * 异步错误边界
 * 用于捕获异步操作中的错误（如 useEffect 中的异步操作）
 */
export class AsyncErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  componentDidMount(): void {
    // 全局未捕获的 Promise 拒绝
    const handleUnhandledRejection = (event: PromiseRejectionEvent): void => {
      logger.error('未捕获的 Promise 拒绝:', event.reason);
      this.setState({ hasError: true });
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex items-center justify-center min-h-screen bg-gray-900 text-white">
          <div className="max-w-md p-8 bg-gray-800 rounded-lg shadow-xl">
            <h2 className="text-2xl font-bold text-red-500 mb-4">异步操作错误</h2>
            <p className="text-gray-300 mb-4">异步操作遇到了意外错误</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              刷新页面
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
