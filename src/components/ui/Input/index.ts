import { Input as AntInput } from 'antd'
import { TextInput } from './Input'
export type { InputProps, InputSize } from './Input'
export const Input = Object.assign(TextInput, { Password: AntInput.Password, TextArea: AntInput.TextArea, Search: AntInput.Search, OTP: AntInput.OTP })
export const InputText = Input
export const TextArea = AntInput.TextArea
