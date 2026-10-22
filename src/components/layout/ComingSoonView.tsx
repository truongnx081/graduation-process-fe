import type { FC } from 'react'
import { Result } from '@/components/ui'
import { ToolOutlined } from '@ant-design/icons'

/** Placeholder for menus whose screen has not been built yet. */
export const ComingSoonView: FC<{ title?: string }> = ({ title }) => (
  <div style={{ padding: '48px 24px' }}>
    <Result
      icon={<ToolOutlined style={{ color: '#0051d5' }} />}
      title="Tính năng đang phát triển"
      subTitle={title ? `${title} sẽ sớm được cập nhật.` : 'Chức năng này sẽ sớm được cập nhật.'}
    />
  </div>
)
