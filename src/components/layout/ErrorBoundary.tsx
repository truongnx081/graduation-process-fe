import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button, Result } from '@/components/ui'

interface Props { children: ReactNode; /** Changing this (for example the current page) clears a previous error. */ resetKey?: string }
interface State { error: Error | null; resetKey?: string }

/** Keeps a crashing screen from blanking the whole app: shows a message with a way back instead. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, resetKey: this.props.resetKey }

  static getDerivedStateFromError(error: Error): Partial<State> { return { error } }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey !== state.resetKey ? { error: null, resetKey: props.resetKey } : null
  }

  componentDidCatch(error: Error, info: ErrorInfo) { console.error('Screen crashed', error, info.componentStack) }

  render() {
    if (!this.state.error) return this.props.children
    return <div style={{ padding: 24, display: 'grid', placeItems: 'center', minHeight: 320 }}>
      <Result status="error" title="Màn hình này gặp lỗi" subTitle="Dữ liệu hoặc giao diện của trang bị lỗi. Các trang khác vẫn dùng bình thường."
        extra={[
          <Button key="retry" type="primary" onClick={() => this.setState({ error: null })}>Thử lại</Button>,
          <Button key="reload" onClick={() => window.location.reload()}>Tải lại trang</Button>,
        ]}>
        <details style={{ whiteSpace: 'pre-wrap', color: '#8a94a6', fontSize: 12, maxWidth: 560 }}>
          <summary style={{ cursor: 'pointer' }}>Chi tiết kỹ thuật</summary>
          {this.state.error.message}
        </details>
      </Result>
    </div>
  }
}
