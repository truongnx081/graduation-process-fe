import { apiClient } from './apiClient'

export interface LecturerTopic {
  id: string
  title: string
  description: string
  requirements: string
  maxStudents: number
  featured: boolean
}

export interface LecturerEntry {
  id: string
  username: string
  fullName: string
  email: string
  photoUrl?: string | null
  expertise: string[]
  topics: LecturerTopic[]
}

export interface TopicInput {
  lecturerId?: string
  title: string
  description: string
  requirements: string
  maxStudents: number
  featured: boolean
}

const unwrap = <T,>(response: unknown) => (response as { data: T }).data

export const lecturerDirectoryService = {
  list: async (includeEmpty = false) =>
    unwrap<LecturerEntry[]>(await apiClient.get('/lecturer-directory', { params: { includeEmpty } })),
  createTopic: (input: TopicInput) => apiClient.post('/lecturer-directory/topics', input),
  updateTopic: (id: string, input: TopicInput) => apiClient.put(`/lecturer-directory/topics/${id}`, input),
  deleteTopic: (id: string) => apiClient.delete(`/lecturer-directory/topics/${id}`),
  saveExpertise: (lecturerId: string, tags: string[]) =>
    apiClient.put(`/lecturer-directory/${lecturerId}/expertise`, { tags }),
}
