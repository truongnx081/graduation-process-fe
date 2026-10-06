import { forwardRef, type ReactNode, type ComponentRef } from 'react'
import { getButtonActionIcon, type ButtonAction } from './actions'
import { Button as AntButton, type ButtonProps as AntButtonProps } from 'antd'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'
export interface ButtonProps extends Omit<AntButtonProps, 'size' | 'type' | 'variant'> {
  action?: ButtonAction
  variant?: ButtonVariant
  size?: AntButtonProps['size'] | ButtonSize
  type?: AntButtonProps['type'] | 'button' | 'submit' | 'reset'
  isLoading?: boolean
  isFullWidth?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

/** Legacy login props map to the same controls used by management pages. */
export const Button = forwardRef<ComponentRef<typeof AntButton>, ButtonProps>(function Button(
  { action, variant, size, type, htmlType, isLoading, isFullWidth, leftIcon, rightIcon, children, loading, block, icon, danger, ...props }, ref,
) {
  const nativeType = type === 'button' || type === 'submit' || type === 'reset' ? type : undefined
  const buttonType = nativeType ? undefined : type as AntButtonProps['type']
  const sizes = { sm: 'small', md: 'middle', lg: 'large' } as const
  const variants = { primary: 'primary', secondary: 'default', outline: 'default', ghost: 'text', danger: 'primary' } as const
  return <AntButton {...props} ref={ref}
    type={buttonType ?? (variant ? variants[variant] : 'default')}
    htmlType={htmlType ?? nativeType ?? 'button'}
    size={size === 'sm' || size === 'md' || size === 'lg' ? sizes[size] : size}
    loading={loading ?? isLoading} block={block ?? isFullWidth}
    danger={danger ?? variant === 'danger'} icon={icon ?? leftIcon ?? (action ? getButtonActionIcon(action) : undefined)}
  >{children}{rightIcon}</AntButton>
})
