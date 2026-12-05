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

import type { JSONContent } from '@tiptap/core'

export interface Chapter {
  id: string
  story_id: string
  user_id: string
  title: string
  content_json: JSONContent
  content_text: string
  order_index: number
  word_count: number
  created_at: string
  updated_at: string
}

export interface ChapterSnapshot {
  id: string
  chapter_id: string
  user_id: string
  label: string
  content_json: JSONContent
  word_count: number
  created_at: string
}

export type CharacterRole = 'Protagonist' | 'Antagonist' | 'Supporting' | 'Side'

export interface Character {
  id: string
  story_id: string
  user_id: string
  name: string
  age: string
  role: CharacterRole
  height: string
  hair: string
  eyes: string
  scars: string
  signature_style: string
  appearance: string
  personality: string
  traits: string[]
  motivation: string
  flaw: string
  fears: string
  arc: string
  avatar_url: string | null
  vision_board_urls: string[]
  created_at: string
}

export interface CharacterRelationship {
  id: string
  story_id: string
  user_id: string
  source_character_id: string
  target_character_id: string
  relationship_label: string
}

export type PlotThread = 'main' | 'romance' | 'mystery' | 'character'

export interface PlotPoint {
  id: string
  story_id: string
  user_id: string
  title: string
  description: string
  thread_color: PlotThread
  linked_chapter_id: string | null
  pos_x: number
  pos_y: number
}

export interface PlotConnection {
  id: string
  story_id: string
  user_id: string
  source_node_id: string
  target_node_id: string
  label: string
  thread_color: PlotThread
}
