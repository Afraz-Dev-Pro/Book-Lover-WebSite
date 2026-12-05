import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { SessionUser, Story, StoryDraft, StoryStats } from '../types/database'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null

const STORY_STORAGE_KEY = 'sv-demo-stories'
export const DEMO_AUTH_KEY = 'sv-demo-auth'
export const DEMO_USER: SessionUser = { id: 'local-demo-user', email: 'demo@starlight.local' }
const isDemoUser = (userId: string) => !supabase || userId === DEMO_USER.id

function readDemoStories(): Story[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORY_STORAGE_KEY) || '[]')
    return Array.isArray(value) ? value as Story[] : []
  } catch {
    return []
  }
}

function saveDemoStories(stories: Story[]) {
  localStorage.setItem(STORY_STORAGE_KEY, JSON.stringify(stories))
}

export async function listStories(userId: string): Promise<Story[]> {
  if (isDemoUser(userId)) return readDemoStories().filter((story) => story.user_id === userId).sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  const { data, error } = await supabase!.from('stories').select('*').eq('user_id', userId).order('updated_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Story[]
}

export async function saveStory(draft: StoryDraft, userId: string): Promise<Story> {
  const now = new Date().toISOString()
  const payload: Story = { ...draft, user_id: userId, id: draft.id ?? crypto.randomUUID(), created_at: draft.created_at ?? now, updated_at: now } as Story
  if (isDemoUser(userId)) {
    const stories = readDemoStories()
    const index = stories.findIndex((story) => story.id === payload.id && story.user_id === userId)
    if (index < 0) stories.unshift(payload)
    else stories[index] = payload
    saveDemoStories(stories)
    return payload
  }
  const { data, error } = await supabase!.from('stories').upsert(payload).select('*').single()
  if (error) throw error
  return data as Story
}

export async function setStoryWordCount(storyId: string, userId: string, wordCount: number): Promise<void> {
  if (isDemoUser(userId)) {
    const stories = readDemoStories().map(story => story.id === storyId && story.user_id === userId ? { ...story, word_count: wordCount, updated_at: new Date().toISOString() } : story)
    saveDemoStories(stories)
    return
  }
  const { error } = await supabase!.from('stories').update({ word_count: wordCount, updated_at: new Date().toISOString() }).eq('id', storyId).eq('user_id', userId)
  if (error) throw error
}

export async function createStory(userId: string): Promise<Story> {
  return saveStory({ user_id: userId, title: 'Untitled Story', synopsis: '', genre: '', status: 'Brainstorming', folder_group: 'Main Drafts', cover_url: null, cover_gradient: 'linear-gradient(145deg, #59337f, #211531)', word_count: 0 }, userId)
}

export async function deleteStory(storyId: string, userId: string): Promise<void> {
  if (isDemoUser(userId)) {
    saveDemoStories(readDemoStories().filter((story) => story.id !== storyId || story.user_id !== userId))
    return
  }
  const { error } = await supabase!.from('stories').delete().eq('id', storyId).eq('user_id', userId)
  if (error) throw error
}

export async function getStoryStats(storyId: string, userId: string): Promise<StoryStats> {
  if (isDemoUser(userId)) {
    const countRows=(key:string)=>{try{const value:unknown=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value.filter((row):row is {story_id?:string;user_id?:string}=>typeof row==='object'&&row!==null&&'story_id'in row&&'user_id'in row).filter(row=>row.story_id===storyId&&row.user_id===userId).length:0}catch{return 0}}
    return { chapters: countRows('sv-demo-chapters'), characters: countRows('sv-demo-characters') }
  }
  const [chapters, characters] = await Promise.all([
    supabase!.from('chapters').select('id', { count: 'exact', head: true }).eq('story_id', storyId).eq('user_id', userId),
    supabase!.from('characters').select('id', { count: 'exact', head: true }).eq('story_id', storyId).eq('user_id', userId),
  ])
  if (chapters.error) throw chapters.error
  if (characters.error) throw characters.error
  return { chapters: chapters.count ?? 0, characters: characters.count ?? 0 }
}

export async function uploadStoryCover(file: File, storyId: string, userId: string): Promise<{ path: string; previewUrl: string }> {
  if (isDemoUser(userId)) {
    const dataUrl = await fileAsDataUrl(file)
    return { path: dataUrl, previewUrl: dataUrl }
  }
  const safeName = file.name.toLowerCase().replace(/[^a-z0-9.-]+/g, '-')
  const path = `${userId}/${storyId}/${crypto.randomUUID()}-${safeName}`
  const { error } = await supabase!.storage.from('story-assets').upload(path, file, { upsert: false, contentType: file.type })
  if (error) throw error
  const { data, error: signedUrlError } = await supabase!.storage.from('story-assets').createSignedUrl(path, 60 * 60)
  if (signedUrlError) throw signedUrlError
  return { path, previewUrl: data.signedUrl }
}

export async function resolveStoryCover(path: string | null): Promise<string | null> {
  if (!path || path.startsWith('data:') || !supabase) return path
  const { data, error } = await supabase.storage.from('story-assets').createSignedUrl(path, 60 * 60)
  if (error) throw error
  return data.signedUrl
}

function fileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read this image.'))
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read this image.'))
    reader.readAsDataURL(file)
  })
}

export async function signInWithPassword(email: string, password: string): Promise<SessionUser> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  if (!data.user) throw new Error('The sign-in completed without a user profile.')
  return { id: data.user.id, email: data.user.email ?? email }
}

export async function signUpWithPassword(email: string, password: string): Promise<{ user: SessionUser | null; confirmationRequired: boolean }> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) throw error
  if (!data.session || !data.user) return { user: null, confirmationRequired: true }
  return { user: { id: data.user.id, email: data.user.email ?? email }, confirmationRequired: false }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  if (localStorage.getItem(DEMO_AUTH_KEY) === 'true') return DEMO_USER
  if (!supabase) return null
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  const user = data.session?.user
  return user ? { id: user.id, email: user.email ?? '' } : null
}

export async function signOut(): Promise<void> {
  localStorage.removeItem(DEMO_AUTH_KEY)
  if (!supabase) return
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}
