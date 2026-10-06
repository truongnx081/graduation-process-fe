import { forwardRef, useId, type ReactNode } from 'react'
import { Input as AntInput, type InputProps as AntInputProps, type InputRef } from 'antd'
import { Button } from '../Button'
import styles from './Input.module.scss'

export type InputSize = 'sm' | 'md' | 'lg'
export interface InputProps extends AntInputProps {
  label?: ReactNode
  error?: string
  helperText?: string
  startIcon?: ReactNode
  endIcon?: ReactNode
  onEndIconClick?: () => void
  endIconLabel?: string
  inputSize?: InputSize
  containerClassName?: string
}
export const TextInput = forwardRef<InputRef, InputProps>(function Input(
  { label, error, helperText, startIcon, endIcon, onEndIconClick, endIconLabel = 'Hiện hoặc ẩn mật khẩu', inputSize, containerClassName, id, required, prefix, suffix, size, status, ...props }, ref,
) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const feedbackId = `${inputId}-feedback`
  const describedBy = [props['aria-describedby'], (error || helperText) && feedbackId].filter(Boolean).join(' ') || undefined
  const control = <AntInput {...props} ref={ref} id={inputId} required={required}
    size={size ?? (inputSize === 'sm' ? 'small' : inputSize === 'lg' ? 'large' : undefined)}
    status={error ? 'error' : status} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={describedBy}
    prefix={prefix ?? startIcon}
    suffix={suffix ?? (onEndIconClick ? <Button type="text" size="small" aria-label={endIconLabel} disabled={props.disabled} onClick={onEndIconClick} icon={endIcon} /> : endIcon)}
  />
  if (!label && !error && !helperText && !containerClassName) return control
  return <div className={`${styles.field} ${containerClassName ?? ''}`}>
    {label && <label className={styles.label} htmlFor={inputId}>{label}{required && <span aria-hidden="true" className={styles.required}> *</span>}</label>}
    {control}
    {(error || helperText) && <div id={feedbackId} className={error ? styles.error : styles.hint} role={error ? 'alert' : undefined}>{error || helperText}</div>}
  </div>
})
