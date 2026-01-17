import React, { ReactNode, MouseEvent } from 'react';
import { classNames } from '@/utils/string';

export type StepStatus = 'pending' | 'in_progress' | 'completed' | 'error';
export type StepDirection = 'horizontal' | 'vertical';
export type StepVariant = 'default' | 'simple' | 'outlined';

export interface Step {
  id: string;
  title: string;
  description?: string;
  icon?: ReactNode;
  status?: StepStatus;
  disabled?: boolean;
}

export interface ProgressStepsProps {
  steps: Step[];
  currentStep: number;
  direction?: StepDirection;
  variant?: StepVariant;
  clickable?: boolean;
  showStepNumbers?: boolean;
  className?: string;
  onStepClick?: (stepIndex: number, step: Step) => void;
  dataTestId?: string;
}

/**
 * ProgressSteps 步骤条组件
 *
 * 用于引导用户完成多步骤流程
 */
export function ProgressSteps({
  steps,
  currentStep,
  direction = 'horizontal',
  variant = 'default',
  clickable = false,
  showStepNumbers = true,
  className,
  onStepClick,
  dataTestId = 'progress-steps',
}: ProgressStepsProps) {
  const handleStepClick = (stepIndex: number, step: Step): void => {
    if (!clickable || step.disabled) return;
    onStepClick?.(stepIndex, step);
  };

  const isVertical = direction === 'vertical';

  return (
    <div
      data-testid={dataTestId}
      className={classNames(
        'flex',
        isVertical ? 'flex-col gap-0' : 'flex-row items-center',
        className,
      )}
      role="navigation"
      aria-label="进度导航"
    >
      {steps.map((step, index) => {
        const status = step.status || getStepStatus(index, currentStep);
        const isClickable = clickable && !step.disabled;
        const isLast = index === steps.length - 1;

        return (
          <div
            key={step.id}
            className={classNames(
              'flex',
              isVertical ? 'flex-col gap-0' : 'flex-1 items-center',
            )}
          >
            <div
              data-testid={`${dataTestId}-step-${index}`}
              className={classNames(
                'flex items-center',
                isVertical ? 'flex-col gap-2 py-2' : 'w-full',
                isClickable && 'cursor-pointer',
                step.disabled && 'opacity-50 cursor-not-allowed',
              )}
              onClick={() => handleStepClick(index, step)}
              role={isClickable ? 'button' : 'presentation'}
              tabIndex={isClickable ? 0 : -1}
              aria-current={status === 'in_progress' ? 'step' : undefined}
              aria-disabled={step.disabled}
            >
              {/* 步骤图标/数字 */}
              {variant === 'default' && (
                <StepIndicator
                  status={status}
                  index={index}
                  icon={step.icon}
                  showNumber={showStepNumbers}
                  stepId={step.id}
                />
              )}

              {/* 步骤信息 */}
              <div
                className={classNames(
                  'flex-1',
                  isVertical ? 'text-left' : 'ml-3',
                  variant === 'simple' && 'ml-0',
                  variant === 'outlined' && 'ml-0 text-center',
                )}
              >
                {variant !== 'simple' && (
                  <>
                    <h4
                      className={classNames(
                        'font-medium',
                        status === 'completed' && 'text-green-600 dark:text-green-400',
                        status === 'in_progress' && 'text-indigo-600 dark:text-indigo-400',
                        status === 'error' && 'text-red-600 dark:text-red-400',
                        status === 'pending' && 'text-gray-500 dark:text-gray-400',
                        variant === 'outlined' && 'text-sm',
                      )}
                    >
                      {step.title}
                    </h4>
                    {step.description && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                        {step.description}
                      </p>
                    )}
                  </>
                )}

                {variant === 'simple' && (
                  <div
                    className={classNames(
                      'text-sm font-medium',
                      status === 'completed' && 'text-green-600 dark:text-green-400',
                      status === 'in_progress' && 'text-indigo-600 dark:text-indigo-400',
                      status === 'error' && 'text-red-600 dark:text-red-400',
                      status === 'pending' && 'text-gray-500 dark:text-gray-400',
                    )}
                  >
                    {step.title}
                  </div>
                )}

                {variant === 'outlined' && (
                  <div
                    className={classNames(
                      'px-3 py-1 border rounded-md text-sm',
                      status === 'completed' && 'border-green-300 bg-green-50 dark:border-green-700 dark:bg-green-900/20',
                      status === 'in_progress' && 'border-indigo-300 bg-indigo-50 dark:border-indigo-700 dark:bg-indigo-900/20',
                      status === 'error' && 'border-red-300 bg-red-50 dark:border-red-700 dark:bg-red-900/20',
                      status === 'pending' && 'border-gray-300 bg-gray-50 dark:border-gray-700 dark:bg-gray-900/20',
                    )}
                  >
                    {step.title}
                  </div>
                )}
              </div>
            </div>

            {/* 连接线 */}
            {!isLast && <StepConnector status={status} direction={direction} />}
          </div>
        );
      })}
    </div>
  );
}

/**
 * StepIndicator 步骤指示器
 */
interface StepIndicatorProps {
  status: StepStatus;
  index: number;
  icon?: ReactNode;
  showNumber: boolean;
  stepId: string;
}

function StepIndicator({
  status,
  index,
  icon,
  showNumber,
  stepId,
}: StepIndicatorProps) {
  const sizeStyles = 'w-10 h-10 flex-shrink-0';

  const baseStyles = classNames(
    'rounded-full flex items-center justify-center font-medium transition-colors',
    sizeStyles,
  );

  const statusStyles: Record<StepStatus, string> = {
    completed: 'bg-green-500 text-white',
    in_progress: 'bg-indigo-500 text-white ring-4 ring-indigo-100 dark:ring-indigo-900',
    error: 'bg-red-500 text-white',
    pending: 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400',
  };

  if (status === 'completed') {
    return (
      <div className={classNames(baseStyles, statusStyles[status])}>
        {icon || (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className={classNames(baseStyles, statusStyles[status])}>
        {icon || (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        )}
      </div>
    );
  }

  return (
    <div className={classNames(baseStyles, statusStyles[status])}>
      {icon || (showNumber && <span>{index + 1}</span>)}
    </div>
  );
}

/**
 * StepConnector 步骤连接线
 */
interface StepConnectorProps {
  status: StepStatus;
  direction: StepDirection;
}

function StepConnector({ status, direction }: StepConnectorProps) {
  const isVertical = direction === 'vertical';

  const statusStyles: Record<StepStatus, string> = {
    completed: 'bg-green-500',
    in_progress: 'bg-indigo-500',
    error: 'bg-red-500',
    pending: 'bg-gray-300 dark:bg-gray-700',
  };

  return (
    <div
      className={classNames(
        'flex-shrink-0',
        statusStyles[status],
        isVertical
          ? 'w-0.5 h-8 my-1'
          : 'h-0.5 flex-1 mx-2',
      )}
      role="separator"
      aria-hidden="true"
    />
  );
}

/**
 * 获取步骤状态
 */
function getStepStatus(index: number, currentStep: number): StepStatus {
  if (index < currentStep) return 'completed';
  if (index === currentStep) return 'in_progress';
  return 'pending';
}

/**
 * StepWizard 步骤向导（带内容）
 */
export interface StepContent {
  stepId: string;
  content: ReactNode;
}

export interface StepWizardProps {
  steps: Step[];
  stepContents: StepContent[];
  currentStep: number;
  direction?: StepDirection;
  variant?: StepVariant;
  showStepNumbers?: boolean;
  className?: string;
  onNext?: () => void;
  onPrevious?: () => void;
  onStepClick?: (stepIndex: number, step: Step) => void;
  dataTestId?: string;
}

export function StepWizard({
  steps,
  stepContents,
  currentStep,
  direction = 'horizontal',
  variant = 'default',
  showStepNumbers = true,
  className,
  onNext,
  onPrevious,
  onStepClick,
  dataTestId = 'step-wizard',
}: StepWizardProps) {
  const currentStepContent = stepContents.find(sc => sc.stepId === steps[currentStep]?.id);

  return (
    <div className={className} data-testid={dataTestId}>
      {/* 步骤条 */}
      <ProgressSteps
        steps={steps}
        currentStep={currentStep}
        direction={direction}
        variant={variant}
        clickable={!!onStepClick}
        showStepNumbers={showStepNumbers}
        onStepClick={onStepClick}
      />

      {/* 步骤内容 */}
      <div className="mt-8" role="region" aria-live="polite">
        {currentStepContent?.content}
      </div>

      {/* 导航按钮 */}
      <div className="mt-8 flex justify-between">
        <button
          type="button"
          onClick={onPrevious}
          disabled={currentStep === 0}
          className={classNames(
            'px-4 py-2 rounded-md font-medium transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2',
            currentStep === 0
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600',
          )}
        >
          上一步
        </button>

        {currentStep < steps.length - 1 ? (
          <button
            type="button"
            onClick={onNext}
            className={classNames(
              'px-4 py-2 rounded-md font-medium transition-colors',
              'bg-indigo-600 text-white hover:bg-indigo-700',
              'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2',
            )}
          >
            下一步
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className={classNames(
              'px-4 py-2 rounded-md font-medium transition-colors',
              'bg-green-600 text-white hover:bg-green-700',
              'focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2',
            )}
          >
            完成
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * VerticalProgressSteps 垂直步骤条（别名）
 */
export const VerticalProgressSteps = (props: Omit<ProgressStepsProps, 'direction'>) => (
  <ProgressSteps {...props} direction="vertical" />
);

/**
 * SimpleProgressSteps 简单步骤条（别名）
 */
export const SimpleProgressSteps = (props: Omit<ProgressStepsProps, 'variant'>) => (
  <ProgressSteps {...props} variant="simple" />
);
