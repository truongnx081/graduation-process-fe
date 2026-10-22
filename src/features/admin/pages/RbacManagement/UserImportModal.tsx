import { useState } from 'react'
import { Table, Upload } from '@/components/ui'
import type { ColumnsType } from 'antd/es/table'
import { DownloadOutlined, InboxOutlined } from '@ant-design/icons'
import { Alert, App, Button, Modal, Space, Tag } from '@/components/ui'
import { rbacService, type UserImportResult, type UserImportRow } from '@/services/api/rbacService'
import { friendlyError, userTypeLabel } from './rbacLabels'
import styles from './RbacSetupView.module.scss'

const statusTags: Record<UserImportRow['status'], { color: string; label: string }> = {
  VALID: { color: 'green', label: 'Hợp lệ' },
  INVALID: { color: 'red', label: 'Lỗi' },
  CREATED: { color: 'blue', label: 'Đã tạo' },
  FAILED: { color: 'volcano', label: 'Tạo thất bại' },
}

const columns: ColumnsType<UserImportRow> = [
  { title: 'Dòng', dataIndex: 'row', width: 60, align: 'center' },
  { title: 'Tên đăng nhập', dataIndex: 'username', width: 130 },
  { title: 'Họ tên', dataIndex: 'fullName', width: 160 },
  { title: 'Email', dataIndex: 'email', width: 200 },
  { title: 'Loại', dataIndex: 'userType', width: 100, render: value => userTypeLabel(value) },
  { title: 'Mã khoa', dataIndex: 'departmentCode', width: 90, render: value => value || '—' },
  { title: 'Kết quả', dataIndex: 'status', width: 110, render: (status: UserImportRow['status']) => <Tag color={statusTags[status].color}>{statusTags[status].label}</Tag> },
  { title: 'Ghi chú', dataIndex: 'message', width: 260, render: value => value || '—' },
]

/** Two-step import: picking a file runs a dry-run check, then the admin confirms to create only the valid rows. */
export function UserImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { message } = App.useApp()
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<UserImportResult | null>(null)
  const [busy, setBusy] = useState(false)

  const reset = () => { setFile(null); setResult(null) }
  const close = () => { if (!busy) { reset(); onClose() } }

  const check = async (picked: File) => {
    setFile(picked); setResult(null); setBusy(true)
    try { setResult(await rbacService.importUsers(picked, true)) }
    catch (error) { message.error(friendlyError(error, 'Không kiểm tra được file. Vui lòng thử lại.')); setFile(null) }
    finally { setBusy(false) }
  }

  const submit = async () => {
    if (!file || !result?.valid) return
    setBusy(true)
    try {
      const done = await rbacService.importUsers(file, false)
      setResult(done)
      if (done.failed) message.warning(`Đã tạo ${done.created} tài khoản, ${done.failed} dòng tạo thất bại`)
      else message.success(`Đã tạo ${done.created} tài khoản`)
    } catch (error) { message.error(friendlyError(error, 'Nhập tài khoản thất bại. Vui lòng thử lại.')) }
    finally { setBusy(false) }
  }

  const download = async () => {
    try { await rbacService.downloadUserImportTemplate() }
    catch (error) { message.error(friendlyError(error, 'Không tải được file mẫu.')) }
  }

  const finished = result && !result.dryRun
  const footer = finished
    ? [<Button key="new" onClick={reset}>Nhập file khác</Button>, <Button key="close" type="primary" onClick={close}>Đóng</Button>]
    : [<Button key="cancel" disabled={busy} onClick={close}>Hủy</Button>,
      <Button key="submit" type="primary" loading={busy && !!result} disabled={!result?.valid || busy} onClick={submit}>{`Nhập ${result?.valid || 0} dòng hợp lệ`}</Button>]

  return <Modal title="Nhập tài khoản từ Excel" open={open} onCancel={close} width={980} footer={footer} destroyOnHidden maskClosable={!busy}>
    <Space orientation="vertical" style={{ width: '100%' }}>
      <p className={styles.note}>
        Dùng file mẫu để nhập nhiều sinh viên/giảng viên cùng lúc. Hệ thống kiểm tra toàn bộ file trước; chỉ các dòng hợp lệ mới được tạo.{' '}
        <Button size="small" icon={<DownloadOutlined />} onClick={download}>Tải file mẫu</Button>
      </p>
      {!finished && <Upload.Dragger accept=".xlsx,.xls" multiple={false} showUploadList={false} disabled={busy}
        beforeUpload={picked => { void check(picked); return false }}>
        <p className="ant-upload-drag-icon"><InboxOutlined /></p>
        <p className="ant-upload-text">{file ? file.name : 'Kéo thả hoặc bấm để chọn file Excel (.xlsx, .xls)'}</p>
        <p className="ant-upload-hint">Tối đa 2000 dòng, dung lượng tối đa 6MB.</p>
      </Upload.Dragger>}
      {result && <Alert showIcon type={finished ? (result.failed ? 'warning' : 'success') : (result.invalid ? 'warning' : 'info')}
        title={finished
          ? `Đã tạo ${result.created}/${result.valid} tài khoản hợp lệ${result.failed ? `, ${result.failed} dòng thất bại` : ''}${result.invalid ? `, bỏ qua ${result.invalid} dòng lỗi` : ''}.`
          : `${result.total} dòng: ${result.valid} hợp lệ, ${result.invalid} lỗi.${result.invalid ? ' Sửa các dòng lỗi trong file rồi chọn lại, hoặc chỉ nhập các dòng hợp lệ.' : ''}`} />}
      {result && <Table<UserImportRow> rowKey="row" size="small" columns={columns} dataSource={result.rows} loading={busy}
        scroll={{ x: 1110, y: 360 }} pagination={{ defaultPageSize: 50, hideOnSinglePage: true }} />}
    </Space>
  </Modal>
}
