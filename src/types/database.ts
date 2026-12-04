export type StoryStatus = 'Brainstorming' | 'Drafting' | 'Editing' | 'Completed'

export interface Story {
  id: string
  user_id: string
  title: string
  synopsis: string
  genre: string
  status: StoryStatus
  folder_group: string
  cover_url: string | null
  cover_gradient: string
  word_count: number
  created_at: string
  updated_at: string
}

export interface StoryDraft extends Omit<Story, 'id' | 'created_at' | 'updated_at'> {
  id?: string
  created_at?: string
  updated_at?: string
}

export interface StoryStats {
  chapters: number
  characters: number
}

export interface SessionUser {
  id: string
  email: string
}
