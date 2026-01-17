import React from 'react';
import { Modal, ModalFooter } from './Modal';
import { createLogger } from '@/utils/logger';

const logger = createLogger('ConfirmDialog');

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}

const typeConfig: Record<
  NonNullable<ConfirmDialogProps['type']>,
  { confirmBgColor: string; icon: string }
> = {
  danger: { confirmBgColor: 'bg-red-600 hover:bg-red-700', icon: '⚠️' },
  warning: { confirmBgColor: 'bg-yellow-600 hover:bg-yellow-700', icon: '⚠️' },
  info: { confirmBgColor: 'bg-blue-600 hover:bg-blue-700', icon: 'ℹ️' },
};

/**
 * 确认对话框组件
 * 用于需要用户确认的操作（删除、保存等）
 */
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = '确认',
  cancelText = '取消',
  type = 'danger',
}: ConfirmDialogProps) {
  const handleConfirm = (): void => {
    logger.debug('确认对话框 - 用户点击确认');
    onConfirm();
    onClose();
  };

  const config = typeConfig[type];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      dataTestId="confirm-dialog"
    >
      <div className="flex items-start gap-4">
        <span className="text-3xl flex-shrink-0" aria-label={`${type} icon`}>
          {config.icon}
        </span>
        <div className="flex-1">
          <p className="text-gray-200">{message}</p>
        </div>
      </div>

      <ModalFooter>
        <button
          onClick={onClose}
          className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white transition-colors"
        >
          {cancelText}
        </button>
        <button
          onClick={handleConfirm}
          className={`px-4 py-2 rounded-lg ${config.confirmBgColor} text-white transition-colors`}
        >
          {confirmText}
        </button>
      </ModalFooter>
    </Modal>
  );
}
