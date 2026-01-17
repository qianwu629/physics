import React, {
  useState,
  useRef,
  useEffect,
  MouseEvent,
  KeyboardEvent,
  ReactNode,
  Children,
  cloneElement,
  isValidElement,
} from 'react';
import { classNames } from '@/utils/string';

export type DropdownPosition =
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'right-top'
  | 'right-center'
  | 'right-bottom'
  | 'left-top'
  | 'left-center'
  | 'left-bottom';

export interface DropdownProps {
  children: ReactNode;
  position?: DropdownPosition;
  disabled?: boolean;
  closeOnClick?: boolean;
  className?: string;
  onOpen?: () => void;
  onClose?: () => void;
  dataTestId?: string;
}

/**
 * Dropdown 下拉菜单组件
 */
export function Dropdown({
  children,
  position = 'bottom-left',
  disabled = false,
  closeOnClick = true,
  className,
  onOpen,
  onClose,
  dataTestId = 'dropdown',
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement>(null);

  // 处理点击外部关闭
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent): void => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        onClose?.();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside as unknown as EventListener);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside as unknown as EventListener);
      };
    }
  }, [isOpen, onClose]);

  // 处理 ESC 键关闭
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
        onClose?.();
        triggerRef.current?.focus();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape as unknown as EventListener);
      return () => {
        document.removeEventListener('keydown', handleEscape as unknown as EventListener);
      }
    }
  }, [isOpen, onClose]);

  const handleToggle = (): void => {
    if (disabled) return;
    const newState = !isOpen;
    setIsOpen(newState);
    if (newState) {
      onOpen?.();
    } else {
      onClose?.();
    }
  };

  const positionStyles: Record<DropdownPosition, string> = {
    'bottom-left': 'top-full left-0 mt-2',
    'bottom-center': 'top-full left-1/2 -translate-x-1/2 mt-2',
    'bottom-right': 'top-full right-0 mt-2',
    'top-left': 'bottom-full left-0 mb-2',
    'top-center': 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    'top-right': 'bottom-full right-0 mb-2',
    'right-top': 'left-full top-0 ml-2',
    'right-center': 'left-full top-1/2 -translate-y-1/2 ml-2',
    'right-bottom': 'left-full bottom-0 ml-2',
    'left-top': 'right-full top-0 mr-2',
    'left-center': 'right-full top-1/2 -translate-y-1/2 mr-2',
    'left-bottom': 'right-full bottom-0 mr-2',
  };

  // 提取 Trigger 和 Content
  const childrenArray = Children.toArray(children);
  const trigger = childrenArray.find(
    (child) => isValidElement(child) && child.type === DropdownTrigger,
  );
  const content = childrenArray.find(
    (child) => isValidElement(child) && child.type === DropdownContent,
  );

  return (
    <div
      ref={containerRef}
      data-testid={dataTestId}
      className={classNames('relative inline-block', className)}
    >
      {trigger &&
        cloneElement(trigger as React.ReactElement<any>, {
          onClick: handleToggle,
          isOpen,
          disabled,
          ref: triggerRef,
        })}
      {content &&
        cloneElement(content as React.ReactElement<any>, {
          isOpen,
          position: positionStyles[position],
          closeOnClick,
          onClose: () => {
            setIsOpen(false);
            onClose?.();
          },
        })}
    </div>
  );
}

/**
 * DropdownTrigger 触发器
 */
export interface DropdownTriggerProps {
  children: ReactNode;
  className?: string;
}

export function DropdownTrigger({ children, className }: DropdownTriggerProps) {
  return (
    <div className={className} tabIndex={0}>
      {children}
    </div>
  );
}

DropdownTrigger.displayName = 'DropdownTrigger';

/**
 * DropdownContent 菜单内容
 */
export interface DropdownContentProps {
  children: ReactNode;
  isOpen?: boolean;
  position?: string;
  closeOnClick?: boolean;
  onClose?: () => void;
  className?: string;
  align?: 'left' | 'right';
  minWidth?: string | number;
}

export function DropdownContent({
  children,
  isOpen = false,
  position,
  closeOnClick = true,
  onClose,
  className,
  align = 'left',
  minWidth = '12rem',
}: DropdownContentProps) {
  const minWidthStyle = typeof minWidth === 'number' ? `${minWidth}px` : minWidth;

  if (!isOpen) return null;

  return (
    <div
      className={classNames(
        'absolute z-50 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1',
        'animate-in fade-in zoom-in-95 duration-100',
        position,
        className,
      )}
      style={{ minWidth: minWidthStyle }}
      role="menu"
    >
      {Children.map(children, (child) => {
        if (isValidElement(child) && child.type === DropdownItem) {
          return cloneElement(child as React.ReactElement<any>, {
            closeOnClick,
            onClose,
          });
        }
        if (isValidElement(child) && child.type === DropdownDivider) {
          return child;
        }
        if (isValidElement(child) && child.type === DropdownHeader) {
          return child;
        }
        return child;
      })}
    </div>
  );
}

DropdownContent.displayName = 'DropdownContent';

/**
 * DropdownItem 菜单项
 */
export interface DropdownItemProps {
  children: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  danger?: boolean;
  closeOnClick?: boolean;
  onClose?: () => void;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  dataTestId?: string;
}

export function DropdownItem({
  children,
  icon,
  disabled = false,
  danger = false,
  closeOnClick = true,
  onClose,
  onClick,
  className,
  dataTestId = 'dropdown-item',
}: DropdownItemProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    if (disabled) return;
    onClick?.(event);
    if (closeOnClick && onClose) {
      onClose();
    }
  };

  return (
    <button
      data-testid={dataTestId}
      type="button"
      onClick={handleClick}
      disabled={disabled}
      className={classNames(
        'w-full px-4 py-2 text-left flex items-center gap-3 transition-colors',
        'focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-700',
        !disabled && !danger && 'hover:bg-gray-100 dark:hover:bg-gray-700',
        danger && 'hover:bg-red-50 dark:hover:bg-red-900/20',
        danger ? 'text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-gray-300',
        disabled && 'opacity-50 cursor-not-allowed',
        className,
      )}
      role="menuitem"
      tabIndex={-1}
    >
      {icon && (
        <span className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
          {icon}
        </span>
      )}
      <span className="flex-1">{children}</span>
    </button>
  );
}

DropdownItem.displayName = 'DropdownItem';

/**
 * DropdownDivider 分隔线
 */
export interface DropdownDividerProps {
  className?: string;
}

export function DropdownDivider({ className }: DropdownDividerProps) {
  return (
    <div
      className={classNames(
        'my-1 border-t border-gray-200 dark:border-gray-700',
        className,
      )}
      role="separator"
    />
  );
}

DropdownDivider.displayName = 'DropdownDivider';

/**
 * DropdownHeader 菜单头部
 */
export interface DropdownHeaderProps {
  children: ReactNode;
  className?: string;
}

export function DropdownHeader({ children, className }: DropdownHeaderProps) {
  return (
    <div
      className={classNames(
        'px-4 py-2 text-sm font-medium text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700',
        className,
      )}
    >
      {children}
    </div>
  );
}

DropdownHeader.displayName = 'DropdownHeader';

/**
 * DropdownMenu 简化的下拉菜单（预设样式）
 */
export interface DropdownMenuItem {
  key: string;
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

export interface DropdownMenuProps {
  trigger: ReactNode;
  items: DropdownMenuItem[];
  position?: DropdownPosition;
  disabled?: boolean;
  header?: string;
  className?: string;
  onOpen?: () => void;
  onClose?: () => void;
}

export function DropdownMenu({
  trigger,
  items,
  position = 'bottom-left',
  disabled = false,
  header,
  className,
  onOpen,
  onClose,
}: DropdownMenuProps) {
  return (
    <Dropdown
      position={position}
      disabled={disabled}
      onOpen={onOpen}
      onClose={onClose}
      className={className}
    >
      <DropdownTrigger>{trigger}</DropdownTrigger>
      <DropdownContent>
        {header && <DropdownHeader>{header}</DropdownHeader>}
        {items.map((item) => (
          <DropdownItem
            key={item.key}
            icon={item.icon}
            danger={item.danger}
            disabled={item.disabled}
            onClick={item.onClick}
          >
            {item.label}
          </DropdownItem>
        ))}
      </DropdownContent>
    </Dropdown>
  );
}

/**
 * DropdownButton 按钮下拉菜单
 */
export interface DropdownButtonProps {
  label?: string;
  icon?: ReactNode;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  items: DropdownMenuItem[];
  position?: DropdownPosition;
  disabled?: boolean;
  className?: string;
}

export function DropdownButton({
  label,
  icon,
  variant = 'secondary',
  size = 'md',
  items,
  position = 'bottom-left',
  disabled = false,
  className,
}: DropdownButtonProps) {
  const variantStyles: Record<typeof variant, string> = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 border-indigo-600',
    secondary: 'bg-gray-600 text-white hover:bg-gray-700 border-gray-600',
    outline: 'bg-white text-gray-700 hover:bg-gray-50 border-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700',
    ghost: 'bg-transparent text-gray-700 hover:bg-gray-100 border-transparent dark:text-gray-300 dark:hover:bg-gray-700',
  };

  const sizeStyles: Record<typeof size, string> = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  const trigger = (
    <button
      type="button"
      disabled={disabled}
      className={classNames(
        'inline-flex items-center gap-2 border rounded-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2',
        variantStyles[variant],
        sizeStyles[size],
        disabled && 'opacity-50 cursor-not-allowed',
        className,
      )}
    >
      {icon && <span className="flex-shrink-0">{icon}</span>}
      {label && <span>{label}</span>}
      <svg
        className="w-4 h-4 flex-shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M19 9l-7 7-7-7"
        />
      </svg>
    </button>
  );

  return <DropdownMenu trigger={trigger} items={items} position={position} disabled={disabled} />;
}
