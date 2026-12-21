import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen, waitFor, within } from '@testing-library/react'
import { renderWithProviders } from '@/test/utils'
import { workflowService, type AcademicYear, type Semester } from '@/services/api/workflowService'
import { calendarPermissions } from './AcademicCalendar.permissions'
import { AcademicCalendarView } from './AcademicCalendarView'

vi.mock('@/services/api/workflowService', () => ({
  workflowService: {
    core: {
      years: vi.fn(), semesters: vi.fn(), addYear: vi.fn(), updateYear: vi.fn(), addSemester: vi.fn(), updateSemester: vi.fn(),
    },
  },
}))

const currentYear = new Date().getFullYear()
const years: AcademicYear[] = [
  { id: 'y1', code: `${currentYear}-${currentYear + 1}`, start_year: currentYear, end_year: currentYear + 1, starts_on: `${currentYear}-09-01`, ends_on: `${currentYear + 1}-08-31` },
  { id: 'y0', code: `${currentYear - 1}-${currentYear}`, start_year: currentYear - 1, end_year: currentYear, starts_on: `${currentYear - 1}-09-01`, ends_on: `${currentYear}-08-31` },
]
const semesters: Semester[] = [
  { id: 's1', academic_year_id: 'y1', academic_year_code: years[0].code, number: 1, starts_on: `${currentYear}-09-01`, ends_on: `${currentYear}-12-31` },
]

const user = { id: 'u1', username: 'admin', roles: [] } as unknown as import('@/features/auth/types').User

describe('AcademicCalendarView', () => {
  it('tải và hiển thị năm học hiện tại cùng học kỳ tương ứng', async () => {
    vi.mocked(workflowService.core.years).mockResolvedValue(years)
    vi.mocked(workflowService.core.semesters).mockResolvedValue(semesters)
    renderWithProviders(<AcademicCalendarView currentUser={user} />)
    expect((await screen.findAllByText(years[0].code)).length).toBeGreaterThan(0)
    expect(await screen.findByText(`Học kỳ · ${years[0].code}`)).toBeInTheDocument()
    expect(screen.getByText('Học kỳ 1')).toBeInTheDocument()
  })

  it('hiển thị lỗi và cho phép thử lại khi tải thất bại', async () => {
    vi.mocked(workflowService.core.years).mockRejectedValueOnce(new Error('Lỗi mạng')).mockResolvedValue(years)
    vi.mocked(workflowService.core.semesters).mockResolvedValue(semesters)
    const userEv = userEvent.setup()
    renderWithProviders(<AcademicCalendarView currentUser={user} />)
    expect(await screen.findByText('Lỗi mạng')).toBeInTheDocument()
    await userEv.click(screen.getByRole('button', { name: 'Thử lại' }))
    await waitFor(() => expect(screen.queryByText('Lỗi mạng')).not.toBeInTheDocument())
  })

  it('nút Thêm/Sửa năm học bị vô hiệu khi không có quyền', async () => {
    vi.mocked(workflowService.core.years).mockResolvedValue(years)
    vi.mocked(workflowService.core.semesters).mockResolvedValue(semesters)
    renderWithProviders(<AcademicCalendarView currentUser={user} />)
    await screen.findAllByText(years[0].code)
    expect(screen.getByRole('button', { name: 'Thêm năm học' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Sửa năm học' })).toBeDisabled()
  })

  it('mở popup thêm năm học: form điền sẵn năm hiện tại, báo lỗi trùng năm học khi lưu', async () => {
    vi.mocked(workflowService.core.years).mockResolvedValue(years)
    vi.mocked(workflowService.core.semesters).mockResolvedValue(semesters)
    const userEv = userEvent.setup()
    renderWithProviders(<AcademicCalendarView currentUser={user} />, { permissions: [calendarPermissions.create, calendarPermissions.update] })
    await screen.findAllByText(years[0].code)
    await userEv.click(screen.getByRole('button', { name: 'Thêm năm học' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Thêm năm học')).toBeInTheDocument()
    // The form defaults to the current year, which already exists in the list, so saving as-is should fail validation.
    await userEv.click(within(dialog).getByRole('button', { name: /Lưu/ }))
    expect(await within(dialog).findByText('Năm học này đã tồn tại')).toBeInTheDocument()
    expect(workflowService.core.addYear).not.toHaveBeenCalled()
  })

  it('mở popup sửa học kỳ khi đã chọn học kỳ, với số liệu điền sẵn', async () => {
    vi.mocked(workflowService.core.years).mockResolvedValue(years)
    vi.mocked(workflowService.core.semesters).mockResolvedValue(semesters)
    const userEv = userEvent.setup()
    renderWithProviders(<AcademicCalendarView currentUser={user} />, { permissions: [calendarPermissions.create, calendarPermissions.update] })
    await screen.findAllByText(years[0].code)
    await userEv.click(screen.getByRole('row', { name: 'Chọn học kỳ 1' }))
    await userEv.click(screen.getByRole('button', { name: 'Sửa học kỳ' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(years[0].code)).toBeInTheDocument()
  })

  it('nút Thêm học kỳ bị vô hiệu khi năm học đã có đủ 3 học kỳ', async () => {
    const fullSemesters: Semester[] = [1, 2, 3].map(number => ({ id: `s${number}`, academic_year_id: 'y1', academic_year_code: years[0].code, number, starts_on: `${currentYear}-01-01`, ends_on: `${currentYear}-02-01` }))
    vi.mocked(workflowService.core.years).mockResolvedValue(years)
    vi.mocked(workflowService.core.semesters).mockResolvedValue(fullSemesters)
    renderWithProviders(<AcademicCalendarView currentUser={user} />, { permissions: [calendarPermissions.create] })
    await screen.findAllByText(years[0].code)
    expect(screen.getByRole('button', { name: 'Thêm học kỳ' })).toBeDisabled()
  })

  it('làm mới danh sách khi bấm nút Làm mới', async () => {
    vi.mocked(workflowService.core.years).mockResolvedValue(years)
    vi.mocked(workflowService.core.semesters).mockResolvedValue(semesters)
    const userEv = userEvent.setup()
    renderWithProviders(<AcademicCalendarView currentUser={user} />)
    await screen.findAllByText(years[0].code)
    await userEv.click(screen.getByRole('button', { name: 'Làm mới' }))
    await waitFor(() => expect(workflowService.core.years).toHaveBeenCalledTimes(2))
  })
})
