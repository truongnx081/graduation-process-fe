import { apiClient } from './apiClient'

export interface Page<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number }
export interface Person { id: string; fullName: string; username: string; userType: string }
export interface Thesis { id: string; title: string; titleEn?: string; description: string; student?: Person; lecturer?: Person; phaseId: string; processInstanceId?: string; currentStatus?: string; currentStatusLabel?: string; createdDate?: string; guidanceApproved?: boolean; guidanceRespondedAt?: string; guidanceComment?: string; explanation?: string }
export interface Task { canClaim: boolean; canComplete: boolean; id: string; name: string; taskDefinitionKey: string; assignee?: string; assigneeName?: string; thesisId?: string; thesisTitle?: string; studentName?: string; lockedBy?: string; stepConfig?: string; phase?: 'APPROVAL' | 'EXECUTION'; processInstanceId: string; createTime?: string; dueDate?: string; kind?: 'SUBMIT' | 'REVIEW' | 'TASK' }
export interface Department { id: string; deptCode: string; deptName: string }
export interface AuditLog { id: string; processInstanceId: string; actor?: Person; actionName: string; stepName: string; payload?: string; executionTime?: string }
export interface Activity { activityId: string; activityName?: string; activityType: string; assignee?: string; startTime?: string; endTime?: string }
/** A student of the group and whether they have signed the approved proposal; the image only comes back for the caller's own row. */
export interface ProposalSigner { userId: string; fullName: string; signed: boolean; signature?: string | null }
export interface ThesisMember { userId: string; thesisId: string; user?: Person; locked?: boolean }
export interface SearchParams { keyword?: string; studentId?: string; lecturerId?: string; status?: string; stage?: 'APPROVAL' | 'EXECUTION'; phaseId?: string; page?: number; size?: number; sortBy?: string; direction?: string }
export interface AcademicYear { id: string; code: string; start_year: number; end_year: number; starts_on: string; ends_on: string }
export interface Semester { id: string; academic_year_id: string; academic_year_code: string; number: number; starts_on: string; ends_on: string }
export interface Round { id: string; code: string; name: string; active: boolean; semester_id: string; semester_number: number; academic_year_code: string; semester_starts_on?: string; semester_ends_on?: string; registration_opens_at: string; registration_closes_at: string; workflow_definition_id?: string; workflow_name?: string; workflow_version?: number }
export interface RoundLecturer { id: string; round_id: string; lecturer_id: string; full_name: string; email: string; phone?: string; orientation?: string; active: boolean }
export interface WorkflowTemplate { id: string; name: string; version: number; status: 'DRAFT' | 'PUBLISHED'; process_definition_id?: string; published_at?: string }
/** Form and document-template settings of a step; editable even after the template is published. */
/** Where a select field gets its choices: a typed-in list, or data the system already holds for the round. */
export type FieldSource = 'STATIC' | 'LECTURERS' | 'STUDENTS'
/** A column of a table field; `tag` is the name used for it inside the table's row loop in a docx template. */
export interface StepColumn { label: string; tag: string }
/** `tag` is the name a docx template uses for the field: {tag}; rich text is {@tag}; a table field's tag is its row loop {#tag}{no} {column tags}{/tag}. */
export interface StepField { label: string; type: 'text' | 'textarea' | 'richtext' | 'table' | 'date' | 'select' | 'file'; required?: boolean; tag?: string; /** Guidance shown with the field. */ hint?: string; /** Show the answer to the reviewers (left column of the reader). Default: shown. */ reviewerView?: boolean; columns?: StepColumn[]; /** For select fields: where the choices come from (default STATIC) and, for STATIC, the choices. */ source?: FieldSource; options?: string[]; /** 1-based page of a multi-page form (see StepConfig.pages). */ page?: number }
/** Who signs at a step: nobody, the person handling it, or every student of the group (1 or 2 signatures). */
export type SignatureMode = 'NONE' | 'ACTOR' | 'EACH_STUDENT'
/** A docx template and the group size it applies to (omitted = any group), e.g. GIAITRINH_1 for 1 student, GIAITRINH_2 for 2. */
export interface StepDocument { code: string; students?: 1 | 2 }
export interface StepConfig { reviewMode?: 'APPROVAL' | 'FEEDBACK'; /** Template shown first when the step has several. */ defaultDocument?: string; /** Titles of the form's pages, in order; omitted = one page. */ pages?: string[]; documents?: StepDocument[]; requireUpload?: boolean; signatureMode?: SignatureMode; fields?: StepField[] }
export interface WorkflowStep { id?: string; step_key: string; label: string; sort_order: number; kind: 'SUBMIT' | 'REVIEW' | 'TASK'; assignee_role: 'STUDENT' | 'LECTURER' | 'FACULTY_STAFF' | 'COMMITTEE'; due_days?: number; email_enabled?: boolean; next_key?: string; reject_key?: string; module_type?: string | null; config?: string | null; phase?: 'APPROVAL' | 'EXECUTION' | null }
export interface Submission { id: string; step_key: string; step_name?: string; content: string; explanation?: string; signature?: string; signature2?: string; attachment_url?: string; form_data?: string | null; form_config?: string | null; submitted_at: string; submitted_by: string; submitted_by_id?: string }
export interface ReviewRecord { id: string; step_key: string; approved: boolean; comment: string; signature?: string; reviewed_at: string; reviewer: string; thesis_id: string; thesis_title: string; student_name: string }
export interface DocumentTemplate { code: string; name: string; file_name: string | null; is_default: boolean; built_in?: boolean; updated_at?: string; updated_by?: string }
export interface Feedback { id: string; step_key: string; step_name?: string; approved: boolean; comment: string; signature?: string; reviewed_at: string; reviewer: string; reviewer_id?: string }
export interface SimilarityResult { id: string; percentage: number; file_name: string; recorded_at: string; recorded_by: string }
export interface OverdueTask { id: string; title: string; student_name: string; lecturer_name: string; task_id: string; task_name: string; due_date: string }
export interface StepWindow { id: string; round_id: string; step_key: string; opens_at: string; closes_at: string; before_open_hours?: number; before_close_hours?: number | null; after_close_hours?: number | null }
export interface DefenseSchedule { defense_at: string; room: string; council_name: string; notes?: string; published_at: string }
export interface RoundMailSettings { round_id: string; remind_before_hours: number; remind_after_hours: number }
export type MailAudience = 'STUDENT' | 'LECTURER' | 'ALL'
export interface RoundMailCampaign { id: string; subject: string; message: string; scheduled_at: string; status: 'SCHEDULED' | 'QUEUED' | 'CANCELLED' | string; recipient_count: number; created_at: string; queued_at?: string; audience?: MailAudience; step_key?: string; priority?: string; cc?: string; bcc?: string; created_by_name?: string }
export interface RoundMailDelivery { id: string; recipient_email: string; cc?: string; subject: string; priority?: string; event_key?: string; status: 'PENDING' | 'SENT' | 'FAILED' | string; attempts: number; last_error?: string; created_at: string; sent_at?: string }
export interface MailCampaignInput { subject: string; message: string; scheduledAt?: string; audience: MailAudience; stepKey?: string; priority: string; cc?: string; bcc?: string; mode?: 'DRAFT' | 'NOW' | 'SCHEDULED'; draftId?: string }
export interface MailPreview { subject: string; html: string; recipientCount: number; emailCount: number; missingEmailCount: number; mailEnabled: boolean }
export interface NotificationStudent { id: string; username: string; full_name: string; email?: string; status: string; selected: boolean }

function unwrap<T>(response: unknown): T {
  return (response as { data: T }).data
}

export const workflowService = {
  similarity: {
    list: async (thesisId: string) => unwrap<SimilarityResult[]>(await apiClient.get(`/theses/${thesisId}/similarity-results`)),
    save: async (taskId: string, percentage: number, file: File) => {
      const form = new FormData(); form.append('percentage', String(percentage)); form.append('file', file)
      await apiClient.post(`/tasks/${taskId}/similarity-result`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
    },
    download: async (thesisId: string, resultId: string) => (await apiClient.get(`/theses/${thesisId}/similarity-results/${resultId}/file`, { responseType: 'arraybuffer' })) as unknown as ArrayBuffer,
  },
  core: {
    years: async () => unwrap<AcademicYear[]>(await apiClient.get('/core/years')),
    addYear: async (code: string, startYear: number, startsOn: string, endsOn: string) => { await apiClient.post('/core/years', { code, startYear, startsOn, endsOn }) },
    updateYear: async (id: string, code: string, startYear: number, startsOn: string, endsOn: string) => { await apiClient.put(`/core/years/${id}`, { code, startYear, startsOn, endsOn }) },
    updateSemester: async (id: string, academicYearId: string, number: number, startsOn: string, endsOn: string) => { await apiClient.put(`/core/semesters/${id}`, { academicYearId, number, startsOn, endsOn }) },
    semesters: async () => unwrap<Semester[]>(await apiClient.get('/core/semesters')),
    addSemester: async (academicYearId: string, number: number, startsOn: string, endsOn: string) => { await apiClient.post('/core/semesters', { academicYearId, number, startsOn, endsOn }) },
    rounds: async () => unwrap<Round[]>(await apiClient.get('/core/rounds')),
    roundSteps: async (id: string) => unwrap<WorkflowStep[]>(await apiClient.get(`/core/rounds/${id}/steps`)),
    overdue: async () => unwrap<OverdueTask[]>(await apiClient.get('/core/overdue')),
    addRound: async (payload: Record<string, unknown>) => { await apiClient.post('/core/rounds', payload) },
    updateRound: async (id: string, payload: Record<string, unknown>) => { await apiClient.put(`/core/rounds/${id}`, payload) },
    lecturers: async (id: string) => unwrap<RoundLecturer[]>(await apiClient.get(`/core/rounds/${id}/lecturers`)),
    windows: async (id: string) => unwrap<StepWindow[]>(await apiClient.get(`/core/rounds/${id}/windows`)),
    saveWindow: async (id: string, payload: { stepKey: string; opensAt: string; closesAt: string }) => { await apiClient.put(`/core/rounds/${id}/windows`, payload) },
    mailSettings: async (id: string) => unwrap<RoundMailSettings>(await apiClient.get(`/core/rounds/${id}/mail-settings`)),
    saveMailSettings: async (id: string, remindBeforeHours: number, remindAfterHours: number) => { await apiClient.put(`/core/rounds/${id}/mail-settings`, { remindBeforeHours, remindAfterHours }) },
    mailCampaigns: async (id: string) => unwrap<RoundMailCampaign[]>(await apiClient.get(`/core/rounds/${id}/mail-campaigns`)),
    scheduleMail: async (id: string, payload: MailCampaignInput) => unwrap<string>(await apiClient.post(`/core/rounds/${id}/mail-campaigns`, payload)),
    previewMail: async (id: string, payload: MailCampaignInput) => unwrap<MailPreview>(await apiClient.post(`/core/rounds/${id}/mail-preview`, payload)),
    notificationStudents: async (id: string) => unwrap<NotificationStudent[]>(await apiClient.get(`/core/rounds/${id}/notification-students`)),
    saveNotificationStudents: async (id: string, userIds: string[]) => { await apiClient.put(`/core/rounds/${id}/notification-students`, { userIds }) },
    saveReminder: async (id: string, stepKey: string, payload: { beforeOpenHours: number; beforeCloseHours: number; afterCloseHours: number }) => { await apiClient.put(`/core/rounds/${id}/reminders/${encodeURIComponent(stepKey)}`, payload) },
    cancelMail: async (id: string, campaignId: string) => { await apiClient.post(`/core/rounds/${id}/mail-campaigns/${campaignId}/cancel`) },
    mailDeliveries: async (id: string) => unwrap<RoundMailDelivery[]>(await apiClient.get(`/core/rounds/${id}/mail-deliveries`)),
    lecturerCandidates: async () => unwrap<{ id: string; full_name: string; email: string }[]>(await apiClient.get('/core/lecturer-candidates')),
    studentCandidates: async (id: string) => unwrap<{ id: string; full_name: string; username: string }[]>(await apiClient.get(`/core/rounds/${id}/student-candidates`)),
    addLecturer: async (id: string, payload: Record<string, unknown>) => { await apiClient.post(`/core/rounds/${id}/lecturers`, payload) },
    removeLecturer: async (id: string, lecturerId: string) => { await apiClient.delete(`/core/rounds/${id}/lecturers/${lecturerId}`) },
    templates: async () => unwrap<WorkflowTemplate[]>(await apiClient.get('/core/templates')),
    steps: async (id: string) => unwrap<WorkflowStep[]>(await apiClient.get(`/core/templates/${id}/steps`)),
    draft: async (name: string, sourceId?: string) => unwrap<string>(await apiClient.post('/core/templates', { name, sourceId })),
    saveSteps: async (id: string, steps: WorkflowStep[]) => { await apiClient.put(`/core/templates/${id}/steps`, steps.map(s => ({ key: s.step_key, label: s.label, kind: s.kind, role: s.assignee_role, dueDays: s.due_days ?? null, emailEnabled: s.email_enabled ?? true, nextKey: s.next_key || null, rejectKey: s.reject_key || null, moduleType: s.module_type || null, phase: s.phase || null }))) },
    saveStepConfig: async (id: string, stepKey: string, config: StepConfig) => { await apiClient.put(`/core/templates/${id}/steps/${stepKey}/config`, config) },
    publish: async (id: string) => unwrap<string>(await apiClient.post(`/core/templates/${id}/publish`)),
    assign: async (roundId: string, templateId: string) => { await apiClient.put(`/core/rounds/${roundId}/workflow`, { templateId }) },
  },
  theses: {
    search: async (params: SearchParams) => unwrap<Page<Thesis>>(await apiClient.get('/theses', { params })),
    get: async (id: string) => unwrap<Thesis>(await apiClient.get(`/theses/${id}`)),
    create: async (payload: { title: string; titleEn?: string; studentId: string; lecturerId: string; phaseId: string; proposalContent: string; partnerStudentId?: string; formData?: Record<string, unknown> }) => unwrap<Thesis>(await apiClient.post('/theses', payload)),
    confirmGuidance: async (id: string, approved: boolean, comment?: string) => unwrap<Thesis>(await apiClient.post(`/theses/${id}/guidance-confirmation`, { approved, comment })),
    retryRegistration: async (id: string) => unwrap<Thesis>(await apiClient.post(`/theses/${id}/registration-retry`)),
    submitProposal: async (id: string, content: string) => unwrap<Thesis>(await apiClient.post(`/theses/${id}/proposal`, { content })),
    update: async (id: string, payload: { title?: string; titleEn?: string; description?: string; lecturerId?: string; phaseId?: string }) => unwrap<Thesis>(await apiClient.put(`/theses/${id}`, payload)),
    remove: async (id: string) => { await apiClient.delete(`/theses/${id}`) },
    tasks: async (id: string) => unwrap<Task[]>(await apiClient.get(`/theses/${id}/tasks`)),
    /** Uploads a PDF for a SUBMIT step; pass the returned url as `attachmentUrl` when completing the task. */
    uploadAttachment: async (id: string, file: File) => {
      const form = new FormData()
      form.append('file', file)
      return unwrap<{ url: string; fileName: string }>(await apiClient.post(`/theses/${id}/attachments`, form, { headers: { 'Content-Type': 'multipart/form-data' } }))
    },
    /** Opens an uploaded attachment (needs the auth header, so it is fetched as a blob). */
    attachmentBlobUrl: async (url: string) => {
      const data = (await apiClient.get(url.replace(/^\/api/, ''), { responseType: 'blob' })) as unknown as Blob
      return URL.createObjectURL(new Blob([data], { type: 'application/pdf' }))
    },
    openAttachment: async (url: string) => { window.open(await workflowService.theses.attachmentBlobUrl(url), '_blank') },
    history: async (id: string) => unwrap<Activity[]>(await apiClient.get(`/theses/${id}/history`)),
    auditLogs: async (id: string, page = 1, size = 10) => unwrap<Page<AuditLog>>(await apiClient.get(`/theses/${id}/audit-logs`, { params: { page, size } })),
    reviews: async (stepKeys: string[]) => unwrap<ReviewRecord[]>(await apiClient.get('/theses/reviews', { params: { stepKeys: stepKeys.join(',') } })),
    proposalSignatures: async (id: string) => unwrap<ProposalSigner[]>(await apiClient.get(`/theses/${id}/proposal-signatures`)),
    signProposal: async (id: string, signature: string) => unwrap<ProposalSigner[]>(await apiClient.post(`/theses/${id}/proposal-signature`, { signature })),
    members: async (id: string) => unwrap<ThesisMember[]>(await apiClient.get(`/theses/${id}/members`)),
    /** Group leader only: locks a groupmate out of the thesis (or lets them back in). */
    /** Advising lecturer only: makes another member of the group the leader. */
    changeLeader: async (id: string, userId: string) => unwrap<ThesisMember[]>(await apiClient.put(`/theses/${id}/leader`, { userId })),
    setMemberLocked: async (id: string, userId: string, locked: boolean) => unwrap<ThesisMember[]>(await apiClient.put(`/theses/${id}/members/${userId}/lock`, { locked })),
    addMember: async (id: string, userId: string) => unwrap<ThesisMember[]>(await apiClient.post(`/theses/${id}/members/${userId}`)),
    removeMember: async (id: string, userId: string) => unwrap<ThesisMember[]>(await apiClient.delete(`/theses/${id}/members/${userId}`)),
    submissions: async (id: string) => unwrap<Submission[]>(await apiClient.get(`/theses/${id}/submissions`)),
    feedback: async (id: string) => unwrap<Feedback[]>(await apiClient.get(`/theses/${id}/feedback`)),
    defenseSchedule: async (id: string) => unwrap<DefenseSchedule[]>(await apiClient.get(`/theses/${id}/defense-schedule`)),
  },
  tasks: {
    search: async (params: { assignee?: string; candidateGroup?: string }) => unwrap<Task[]>(await apiClient.get('/tasks', { params })),
    get: async (id: string) => unwrap<Task>(await apiClient.get(`/tasks/${id}`)),
    claim: async (id: string, userId: string) => unwrap<Task>(await apiClient.post(`/tasks/${id}/claim`, null, { params: { userId } })),
    complete: async (id: string, variables: Record<string, unknown>) => unwrap<Thesis>(await apiClient.post(`/tasks/${id}/complete`, { variables })),
  },
  documents: {
    list: async () => unwrap<DocumentTemplate[]>(await apiClient.get('/document-templates')),
    // the response interceptor already returns the body, which for a download is the file itself
    download: async (code: string) => (await apiClient.get(`/document-templates/${code}/file`, { responseType: 'arraybuffer' })) as unknown as ArrayBuffer,
    create: async (code: string, name: string, file?: File | null) => {
      const form = new FormData()
      form.append('code', code); form.append('name', name); if (file) form.append('file', file)
      return unwrap<{ code: string; hasFile: boolean }>(await apiClient.post('/document-templates', form, { headers: { 'Content-Type': 'multipart/form-data' } }))
    },
    remove: async (code: string) => { await apiClient.delete(`/document-templates/${code}`) },
    upload: async (code: string, file: File) => {
      const form = new FormData()
      form.append('file', file)
      return unwrap<{ code: string; fileName: string }>(await apiClient.put(`/document-templates/${code}/file`, form, { headers: { 'Content-Type': 'multipart/form-data' } }))
    },
    /** Converts a filled Word file to PDF on the server (docx4j), keeping selectable text and the Word layout. */
    toPdf: async (docx: Blob) => (await apiClient.post('/reports/convert', await docx.arrayBuffer(), {
      responseType: 'arraybuffer',
      headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
      timeout: 120_000,
    })) as unknown as ArrayBuffer,
    reset: async (code: string) => unwrap<{ code: string }>(await apiClient.post(`/document-templates/${code}/reset`)),
  },
  departments: {
    search: async (params: { keyword?: string; page?: number; size?: number; sortBy?: string; direction?: string }) => unwrap<Page<Department>>(await apiClient.get('/departments', { params })),
    get: async (id: string) => unwrap<Department>(await apiClient.get(`/departments/${id}`)),
    create: async (payload: { deptCode: string; deptName: string }) => unwrap<Department>(await apiClient.post('/departments', payload)),
    update: async (id: string, payload: { deptCode?: string; deptName?: string }) => unwrap<Department>(await apiClient.put(`/departments/${id}`, payload)),
    remove: async (id: string) => { await apiClient.delete(`/departments/${id}`) },
  },
  auditLogs: {
    search: async (params: { processInstanceId?: string; actorId?: string; actionName?: string; from?: string; to?: string; page?: number; size?: number; sortBy?: string; direction?: string }) => unwrap<Page<AuditLog>>(await apiClient.get('/audit-logs', { params })),
    get: async (id: string) => unwrap<AuditLog>(await apiClient.get(`/audit-logs/${id}`)),
    create: async (payload: { processInstanceId: string; actorId: string; actionName: string; stepName: string; payload?: string }) => unwrap<AuditLog>(await apiClient.post('/audit-logs', payload)),
  },
}
