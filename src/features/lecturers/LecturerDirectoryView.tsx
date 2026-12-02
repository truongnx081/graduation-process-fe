import { useEffect, useMemo, useState } from 'react'
import { Alert, Avatar, Collapse, Empty, ErrorState, Input, RichTextView, Select, Tag } from '@/components/ui'
import { lecturerDirectoryService, type LecturerEntry, type LecturerTopic } from '@/services/api/lecturerDirectoryService'
import styles from './LecturerDirectoryView.module.scss'

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase()
const initials = (name: string) => name.trim().split(/\s+/).slice(-2).map(w => w[0]).join('').toUpperCase()

function previewTopics(topics: LecturerTopic[]) {
  const featured = topics.filter(t => t.featured)
  return (featured.length ? featured : topics).slice(0, 3)
}

function LecturerCard({ lecturer }: { lecturer: LecturerEntry }) {
  const featured = lecturer.topics.some(t => t.featured)
  const preview = previewTopics(lecturer.topics)
  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <Avatar size={72} src={lecturer.photoUrl || undefined} className={styles.avatar}>{initials(lecturer.fullName)}</Avatar>
        <div className={styles.identity}>
          <h2>{lecturer.fullName}</h2>
          <a href={`mailto:${lecturer.email}`}>{lecturer.email}</a>
          <span className={styles.count}>{lecturer.topics.length} đề tài gợi ý</span>
        </div>
        <div className={styles.expertise}>
          <span className={styles.label}>Chuyên về</span>
          <div className={styles.tags}>
            {lecturer.expertise.length ? lecturer.expertise.map(tag => <Tag key={tag}>{tag}</Tag>) : <span className={styles.muted}>Chưa cập nhật</span>}
          </div>
        </div>
        <div className={styles.previewBox}>
          <span className={styles.label}>{featured ? 'Đề tài nổi bật' : 'Đề tài mới nhất'}</span>
          <ul className={styles.preview}>
            {preview.length ? preview.map(t => <li key={t.id}>{t.title}</li>) : <li className={styles.muted}>Chưa có đề tài gợi ý</li>}
          </ul>
        </div>
      </div>
      {lecturer.topics.length > 0 && (
        <Collapse ghost items={[{
          key: 'topics',
          label: 'Xem toàn bộ đề tài và yêu cầu',
          children: (
            <div className={styles.topicTable} role="table">
              <div className={`${styles.topicRow} ${styles.topicHead}`} role="row">
                <span>Tên đề tài</span><span>Nội dung đề tài</span><span>Yêu cầu đối với sinh viên</span><span>Số lượng SV</span>
              </div>
              {lecturer.topics.map(t => (
                <div key={t.id} className={styles.topicRow} role="row">
                  <strong>{t.title}{t.featured && <Tag color="gold" className={styles.star}>Nổi bật</Tag>}</strong>
                  <span>{t.description ? <RichTextView html={t.description} /> : <em className={styles.muted}>Chưa nêu</em>}</span>
                  <span>{t.requirements || <em className={styles.muted}>Chưa nêu</em>}</span>
                  <span>{t.maxStudents}</span>
                </div>
              ))}
            </div>
          ),
        }]} />
      )}
    </article>
  )
}

export function LecturerDirectoryView() {
  const [lecturers, setLecturers] = useState<LecturerEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<string>()

  useEffect(() => {
    lecturerDirectoryService.list().then(setLecturers).catch(e => setError((e as { message?: string })?.message || 'Không tải được danh sách giảng viên')).finally(() => setLoading(false))
  }, [])

  const tags = useMemo(() => [...new Set(lecturers.flatMap(l => l.expertise))].sort((a, b) => a.localeCompare(b, 'vi')), [lecturers])
  const filtered = useMemo(() => {
    const q = normalize(query.trim())
    return lecturers.filter(l => {
      if (tag && !l.expertise.includes(tag)) return false
      if (!q) return true
      const haystack = normalize([l.fullName, l.email, ...l.expertise, ...l.topics.flatMap(t => [t.title, t.description, t.requirements])].join(' '))
      return haystack.includes(q)
    })
  }, [lecturers, query, tag])

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1>Danh mục đề tài giảng viên</h1>
        <p>Tìm giảng viên và đề tài gợi ý phù hợp để chủ động liên hệ trước khi đăng ký đồ án.</p>
        <div className={styles.filters}>
          <Input allowClear value={query} onChange={e => setQuery(e.target.value)} placeholder="Tìm theo tên, email, chuyên môn hoặc đề tài…" />
          <Select allowClear value={tag} onChange={setTag} placeholder="Lọc theo chuyên môn" options={tags.map(t => ({ value: t, label: t }))} className={styles.tagFilter} />
          <span className={styles.muted}>{filtered.length}/{lecturers.length} giảng viên</span>
        </div>
      </header>
      <div className={styles.list}>
        {error && <ErrorState message={error} />}
        {!error && !loading && lecturers.length === 0 && <Alert type="info" showIcon title="Chưa có dữ liệu giảng viên" />}
        {!error && !loading && lecturers.length > 0 && filtered.length === 0 && <Empty description="Không tìm thấy giảng viên phù hợp" />}
        {filtered.map(l => <LecturerCard key={l.id} lecturer={l} />)}
      </div>
    </section>
  )
}
