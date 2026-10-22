import dayjs, { type Dayjs } from 'dayjs'
import utc from 'dayjs/plugin/utc'

dayjs.extend(utc)

export function validateCalendarTime(value: Dayjs | undefined, startsOn?: string, endsOn?: string): Promise<void> {
  if (!value) return Promise.resolve()
  if (!startsOn || !endsOn) return Promise.reject(new Error('Cần thiết lập thời gian học kỳ trước'))
  const date = value.utcOffset(7 * 60).format('YYYY-MM-DD')
  if (date < startsOn.slice(0, 10) || date > endsOn.slice(0, 10))
    return Promise.reject(new Error(`Thời gian phải nằm trong học kỳ: ${dayjs(startsOn).format('DD/MM/YYYY')} – ${dayjs(endsOn).format('DD/MM/YYYY')}`))
  return Promise.resolve()
}

export function outsideCalendarDay(value: Dayjs, startsOn?: string, endsOn?: string): boolean {
  return !startsOn || !endsOn || value.isBefore(dayjs(startsOn), 'day') || value.isAfter(dayjs(endsOn), 'day')
}
