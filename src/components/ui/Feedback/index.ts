import { Empty as AntEmpty } from 'antd'
import { EmptyState } from './Feedback'
export { Alert, EmptyState, ErrorState, AccessDenied, LoadingState } from './Feedback'
export const Empty = Object.assign(EmptyState, { PRESENTED_IMAGE_SIMPLE: AntEmpty.PRESENTED_IMAGE_SIMPLE, PRESENTED_IMAGE_DEFAULT: AntEmpty.PRESENTED_IMAGE_DEFAULT })
