import type { ButtonHTMLAttributes } from 'react'
export function Backdrop(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" aria-label="Đóng bảng điều hướng" {...props} />
}
