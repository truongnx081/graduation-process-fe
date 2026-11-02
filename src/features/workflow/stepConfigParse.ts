import type { StepConfig } from '@/services/api/workflowService'

/** Settings of a step as saved by the admin (JSON text from the server), or null when there are none. */
export const parseStepConfig = (raw?: string | null): StepConfig | null => { try { return raw ? JSON.parse(raw) as StepConfig : null } catch { return null } }
