/**
 * useLogger - 组件日志 Hook
 */
import { useEffect, useRef } from 'react';
import { createLogger } from '@/utils/logger';

export function useLogger(componentName: string) {
  const loggerRef = useRef(createLogger(componentName));
  const logger = loggerRef.current;

  useEffect(() => {
    logger.info(`${componentName} 组件已挂载`);

    return () => {
      logger.info(`${componentName} 组件已卸载`);
    };
  }, [componentName, logger]);

  return logger;
}
