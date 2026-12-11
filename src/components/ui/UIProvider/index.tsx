import type { ReactNode } from 'react'
import { ConfigProvider, App } from 'antd'
import viVN from 'antd/locale/vi_VN'
import './ui.scss'
import { getButtonActionIcon } from '../Button/actions'
import { themeConfig } from './theme'
import { uiCssVariables } from './tokens'

/** One locale, theme and feedback context for every application screen. */
export function UIProvider({ children }: { children: ReactNode }) {
  return <><style>{`:root{${uiCssVariables}}`}</style><ConfigProvider locale={viVN} theme={themeConfig} modal={{ okButtonProps: { icon: getButtonActionIcon('confirm') }, cancelButtonProps: { icon: getButtonActionIcon('cancel') } }} form={{ scrollToFirstError: { block: 'center', behavior: 'smooth' }, validateMessages: {
    required: 'Vui lòng nhập ${label}',
    types: { email: '${label} không đúng định dạng email' },
    string: { min: '${label} cần ít nhất ${min} ký tự', max: '${label} không được quá ${max} ký tự' },
  } }}><App>{children}</App></ConfigProvider></>
}
