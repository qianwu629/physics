import React, { ReactNode, MouseEvent } from 'react';
import { classNames } from '@/utils/string';

export type CardVariant = 'default' | 'bordered' | 'shadow' | 'elevated' | 'outlined';
export type CardSize = 'sm' | 'md' | 'lg';
export type CardHoverEffect = 'none' | 'lift' | 'scale' | 'glow';

export interface CardProps {
  children: ReactNode;
  variant?: CardVariant;
  size?: CardSize;
  hoverEffect?: CardHoverEffect;
  clickable?: boolean;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (event: MouseEvent<HTMLDivElement>) => void;
  dataTestId?: string;
}

/**
 * Card 卡片组件
 *
 * 通用的内容容器组件，支持多种样式和交互效果
 */
export function Card({
  children,
  variant = 'default',
  size = 'md',
  hoverEffect = 'none',
  clickable = false,
  disabled = false,
  className,
  style,
  onClick,
  dataTestId = 'card',
}: CardProps) {
  const handleClick = (event: MouseEvent<HTMLDivElement>): void => {
    if (!disabled && clickable) {
      onClick?.(event);
    }
  };

  const variantStyles: Record<CardVariant, string> = {
    default: 'bg-white dark:bg-gray-800',
    bordered: 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700',
    shadow: 'bg-white dark:bg-gray-800 shadow-md',
    elevated: 'bg-white dark:bg-gray-800 shadow-lg rounded-xl',
    outlined: 'bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600',
  };

  const sizeStyles: Record<CardSize, string> = {
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
  };

  const hoverEffectStyles: Record<CardHoverEffect, string> = {
    none: '',
    lift: 'transition-transform hover:-translate-y-1',
    scale: 'transition-transform hover:scale-[1.02]',
    glow: 'transition-shadow hover:shadow-xl',
  };

  const clickableStyles = clickable
    ? 'cursor-pointer active:scale-[0.98] transition-transform'
    : '';
  const disabledStyles = disabled
    ? 'opacity-50 cursor-not-allowed pointer-events-none'
    : '';

  return (
    <div
      data-testid={dataTestId}
      onClick={handleClick}
      className={classNames(
        'rounded-lg',
        variantStyles[variant],
        sizeStyles[size],
        hoverEffectStyles[hoverEffect],
        clickableStyles,
        disabledStyles,
        className,
      )}
      style={style}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable && !disabled ? 0 : undefined}
      aria-disabled={disabled}
    >
      {children}
    </div>
  );
}

/**
 * CardHeader 卡片头部
 */
export interface CardHeaderProps {
  title?: string;
  subtitle?: string;
  avatar?: ReactNode;
  action?: ReactNode;
  className?: string;
  dataTestId?: string;
}

export function CardHeader({
  title,
  subtitle,
  avatar,
  action,
  className,
  dataTestId = 'card-header',
}: CardHeaderProps) {
  return (
    <div
      data-testid={dataTestId}
      className={classNames('flex items-start justify-between mb-4', className)}
    >
      <div className="flex items-center gap-3">
        {avatar && (
          <div className="flex-shrink-0">{avatar}</div>
        )}
        <div>
          {title && (
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {action && (
        <div className="flex-shrink-0">{action}</div>
      )}
    </div>
  );
}

/**
 * CardBody 卡片内容区
 */
export interface CardBodyProps {
  children: ReactNode;
  className?: string;
  dataTestId?: string;
}

export function CardBody({
  children,
  className,
  dataTestId = 'card-body',
}: CardBodyProps) {
  return (
    <div
      data-testid={dataTestId}
      className={classNames('text-gray-700 dark:text-gray-300', className)}
    >
      {children}
    </div>
  );
}

/**
 * CardFooter 卡片底部
 */
export interface CardFooterProps {
  children: ReactNode;
  align?: 'left' | 'center' | 'right' | 'space-between';
  className?: string;
  dataTestId?: string;
}

export function CardFooter({
  children,
  align = 'right',
  className,
  dataTestId = 'card-footer',
}: CardFooterProps) {
  const alignStyles: Record<CardFooterProps['align'], string> = {
    left: 'justify-start',
    center: 'justify-center',
    right: 'justify-end',
    'space-between': 'justify-between',
  };

  return (
    <div
      data-testid={dataTestId}
      className={classNames(
        'flex items-center gap-2 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700',
        alignStyles[align],
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * CardImage 卡片图片
 */
export interface CardImageProps {
  src: string;
  alt: string;
  height?: string | number;
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  className?: string;
  dataTestId?: string;
}

export function CardImage({
  src,
  alt,
  height = '200px',
  objectFit = 'cover',
  className,
  dataTestId = 'card-image',
}: CardImageProps) {
  const heightStyle = typeof height === 'number' ? `${height}px` : height;

  return (
    <div
      data-testid={dataTestId}
      className={classNames('w-full overflow-hidden rounded-t-lg', className)}
      style={{ height: heightStyle }}
    >
      <img
        src={src}
        alt={alt}
        className={classNames('w-full h-full', `object-${objectFit}`)}
        loading="lazy"
      />
    </div>
  );
}

/**
 * CardMedia 卡片媒体（通用）
 */
export interface CardMediaProps {
  children: ReactNode;
  height?: string | number;
  className?: string;
  dataTestId?: string;
}

export function CardMedia({
  children,
  height,
  className,
  dataTestId = 'card-media',
}: CardMediaProps) {
  const heightStyle = height && (typeof height === 'number' ? `${height}px` : height);

  return (
    <div
      data-testid={dataTestId}
      className={classNames('w-full overflow-hidden rounded-t-lg', className)}
      style={heightStyle ? { height: heightStyle } : undefined}
    >
      {children}
    </div>
  );
}

/**
 * CardTitle 卡片标题（单独使用）
 */
export interface CardTitleProps {
  children: ReactNode;
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  className?: string;
  dataTestId?: string;
}

export function CardTitle({
  children,
  level = 3,
  className,
  dataTestId = 'card-title',
}: CardTitleProps) {
  const Tag = `h${level}` as keyof JSX.IntrinsicElements;
  const levelStyles: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
    1: 'text-2xl',
    2: 'text-xl',
    3: 'text-lg',
    4: 'text-base',
    5: 'text-sm',
    6: 'text-xs',
  };

  return (
    <Tag
      data-testid={dataTestId}
      className={classNames(
        'font-semibold text-gray-900 dark:text-white',
        levelStyles[level],
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/**
 * CardSubtitle 卡片副标题
 */
export interface CardSubtitleProps {
  children: ReactNode;
  className?: string;
  dataTestId?: string;
}

export function CardSubtitle({
  children,
  className,
  dataTestId = 'card-subtitle',
}: CardSubtitleProps) {
  return (
    <p
      data-testid={dataTestId}
      className={classNames('text-sm text-gray-500 dark:text-gray-400 mt-1', className)}
    >
      {children}
    </p>
  );
}

/**
 * CardText 卡片文本
 */
export interface CardTextProps {
  children: ReactNode;
  muted?: boolean;
  className?: string;
  dataTestId?: string;
}

export function CardText({
  children,
  muted = false,
  className,
  dataTestId = 'card-text',
}: CardTextProps) {
  return (
    <p
      data-testid={dataTestId}
      className={classNames(
        'text-gray-700 dark:text-gray-300',
        muted && 'text-gray-500 dark:text-gray-400',
        className,
      )}
    >
      {children}
    </p>
  );
}

/**
 * CardAction 卡片操作按钮区
 */
export interface CardActionProps {
  children: ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
  dataTestId?: string;
}

export function CardAction({
  children,
  align = 'right',
  className,
  dataTestId = 'card-action',
}: CardActionProps) {
  const alignStyles: Record<CardActionProps['align'], string> = {
    left: 'justify-start',
    right: 'justify-end',
    center: 'justify-center',
  };

  return (
    <div
      data-testid={dataTestId}
      className={classNames('flex items-center gap-2', alignStyles[align], className)}
    >
      {children}
    </div>
  );
}

/**
 * CardDivider 卡片分隔线
 */
export interface CardDividerProps {
  className?: string;
  dataTestId?: string;
}

export function CardDivider({
  className,
  dataTestId = 'card-divider',
}: CardDividerProps) {
  return (
    <div
      data-testid={dataTestId}
      className={classNames('border-t border-gray-200 dark:border-gray-700 my-4', className)}
      role="separator"
    />
  );
}

/**
 * CardStats 统计数据卡片
 */
export interface CardStatsProps {
  title: string;
  value: string | number;
  change?: number;
  changeType?: 'increase' | 'decrease' | 'neutral';
  icon?: ReactNode;
  className?: string;
  dataTestId?: string;
}

export function CardStats({
  title,
  value,
  change,
  changeType = 'neutral',
  icon,
  className,
  dataTestId = 'card-stats',
}: CardStatsProps) {
  const changeColorStyles: Record<typeof changeType, string> = {
    increase: 'text-green-600',
    decrease: 'text-red-600',
    neutral: 'text-gray-600',
  };

  return (
    <div data-testid={dataTestId} className={classNames('p-4', className)}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
          <p className="text-2xl font-semibold text-gray-900 dark:text-white mt-1">
            {value}
          </p>
          {change !== undefined && (
            <p className={classNames('text-sm mt-1', changeColorStyles[changeType])}>
              {changeType === 'increase' && '↑'}
              {changeType === 'decrease' && '↓'}
              {changeType === 'neutral' && '•'}
              {' '}
              {Math.abs(change)}%
            </p>
          )}
        </div>
        {icon && (
          <div className="text-gray-400 dark:text-gray-500">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * CardPricing 定价卡片
 */
export interface CardPricingProps {
  title: string;
  price: string | number;
  period?: string;
  features: string[];
  highlighted?: boolean;
  action?: ReactNode;
  className?: string;
  dataTestId?: string;
}

export function CardPricing({
  title,
  price,
  period = '/月',
  features,
  highlighted = false,
  action,
  className,
  dataTestId = 'card-pricing',
}: CardPricingProps) {
  return (
    <div
      data-testid={dataTestId}
      className={classNames(
        'rounded-lg p-6',
        highlighted
          ? 'bg-indigo-600 text-white shadow-xl scale-105'
          : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700',
        'transition-all',
        className,
      )}
    >
      <h3 className={classNames(
        'text-lg font-semibold',
        highlighted ? 'text-white' : 'text-gray-900 dark:text-white'
      )}>
        {title}
      </h3>
      <div className="mt-4">
        <span className={classNames(
          'text-4xl font-bold',
          highlighted ? 'text-white' : 'text-gray-900 dark:text-white'
        )}>
          {price}
        </span>
        <span className={classNames(
          'text-gray-500 dark:text-gray-400',
          highlighted && 'text-indigo-200'
        )}>
          {' '}{period}
        </span>
      </div>
      <ul className="mt-6 space-y-3">
        {features.map((feature, index) => (
          <li key={index} className="flex items-start gap-2">
            <svg
              className={classNames(
                'w-5 h-5 flex-shrink-0 mt-0.5',
                highlighted ? 'text-indigo-200' : 'text-indigo-600'
              )}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span className={classNames(
              highlighted ? 'text-indigo-100' : 'text-gray-600 dark:text-gray-400'
            )}>
              {feature}
            </span>
          </li>
        ))}
      </ul>
      {action && (
        <div className="mt-8">
          {action}
        </div>
      )}
    </div>
  );
}
