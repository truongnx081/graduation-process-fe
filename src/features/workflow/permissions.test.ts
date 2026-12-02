import { describe, expect, it } from 'vitest'
import { taskPermissions } from './Task.permissions'
import { thesisPermissions } from './Thesis.permissions'
import { departmentPermissions } from './Department.permissions'
import { roundPermissions } from './RoundManagement.permissions'
import { calendarPermissions } from './AcademicCalendar.permissions'
import { schedulePermissions } from './RoundSchedule.permissions'
import { workflowPermissions } from './WorkflowEditor.permissions'
import { auditPermissions } from './AuditLog.permissions'

// Mỗi hằng số permission ánh xạ sang mã quyền hạn tương ứng ở backend.
describe('workflow permission maps', () => {
  it('taskPermissions chứa đủ mã quyền quy trình tác vụ', () => {
    expect(taskPermissions).toEqual({ view: 'VIEW_TAC_VU_QUY_TRINH', update: 'TASKS_UPDATE', approve: 'TASKS_APPROVE' })
  })
  it('thesisPermissions chứa đủ mã quyền hồ sơ đồ án', () => {
    expect(thesisPermissions.view).toBe('VIEW_DS_HO_SO_TIEN_DO')
    expect(thesisPermissions.delete).toBe('THESIS_DELETE')
  })
  it('departmentPermissions chứa đủ mã quyền khoa bộ môn', () => {
    expect(departmentPermissions.create).toBe('DEPARTMENTS_CREATE')
  })
  it('roundPermissions chứa đủ mã quyền đợt đồ án', () => {
    expect(roundPermissions.update).toBe('ROUNDS_UPDATE')
  })
  it('calendarPermissions chứa đủ mã quyền năm học', () => {
    expect(calendarPermissions.view).toBe('VIEW_NAM_HOC')
  })
  it('schedulePermissions chứa đủ mã quyền mốc nộp', () => {
    expect(schedulePermissions.create).toBe('SCHEDULE_CREATE')
  })
  it('workflowPermissions chứa đủ mã quyền cấu hình quy trình', () => {
    expect(workflowPermissions.approve).toBe('WORKFLOW_APPROVE')
  })
  it('auditPermissions chứa đủ mã quyền nhật ký thao tác', () => {
    expect(auditPermissions.view).toBe('VIEW_NHAT_KY_THAO_TAC')
  })
})
