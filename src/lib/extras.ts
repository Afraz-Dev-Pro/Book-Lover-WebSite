import { supabase } from './supabase'

export type UserPreferences={user_id:string;theme:'starlight-purple'|'book-parchment'|'midnight-teal';daily_word_goal:number;sound_enabled:boolean}
export type ScratchpadNote={id:string;user_id:string;story_id:string|null;content:string;updated_at:string}
const preferencesKey=(id:string)=>`sv-preferences-${id}`
const notesKey=(id:string,storyId:string|null)=>`sv-scratchpad-${id}-${storyId??'general'}`
const demoUser=(id:string)=>!supabase||id==='local-demo-user'

export async function loadPreferences(userId:string):Promise<UserPreferences>{
  if(demoUser(userId)){try{const value=JSON.parse(localStorage.getItem(preferencesKey(userId))||'{}') as Partial<UserPreferences>;const savedTheme=value.theme??localStorage.getItem('sv-theme');const theme=savedTheme==='book-parchment'||savedTheme==='midnight-teal'?savedTheme:'starlight-purple';return{user_id:userId,theme,daily_word_goal:value.daily_word_goal??500,sound_enabled:value.sound_enabled??true}}catch{return{user_id:userId,theme:'starlight-purple',daily_word_goal:500,sound_enabled:true}}}
  const {data,error}=await supabase!.from('user_preferences').select('*').eq('user_id',userId).maybeSingle()
  if(error)throw error
  return data?data as UserPreferences:{user_id:userId,theme:'starlight-purple',daily_word_goal:500,sound_enabled:true}
}
export async function savePreferences(preferences:UserPreferences):Promise<void>{
  if(demoUser(preferences.user_id)){localStorage.setItem(preferencesKey(preferences.user_id),JSON.stringify(preferences));return}
  const {error}=await supabase!.from('user_preferences').upsert(preferences,{onConflict:'user_id'})
  if(error)throw error
}
export async function loadScratchpad(userId:string,storyId:string|null):Promise<ScratchpadNote>{
  const fallback:ScratchpadNote={id:'',user_id:userId,story_id:storyId,content:'',updated_at:new Date().toISOString()}
  if(demoUser(userId)){try{return JSON.parse(localStorage.getItem(notesKey(userId,storyId))||'null') as ScratchpadNote??fallback}catch{return fallback}}
  let query=supabase!.from('scratchpad_notes').select('*').eq('user_id',userId)
  query=storyId?query.eq('story_id',storyId):query.is('story_id',null)
  const {data,error}=await query.order('updated_at',{ascending:false}).limit(1).maybeSingle()
  if(error)throw error
  return data as ScratchpadNote??fallback
}
export async function saveScratchpad(note:ScratchpadNote):Promise<ScratchpadNote>{
  const saved={...note,updated_at:new Date().toISOString()}
  if(demoUser(note.user_id)){localStorage.setItem(notesKey(note.user_id,note.story_id),JSON.stringify(saved));return saved}
  if(note.id){const {data,error}=await supabase!.from('scratchpad_notes').update({content:note.content,updated_at:saved.updated_at}).eq('id',note.id).eq('user_id',note.user_id).select('*').single();if(error)throw error;return data as ScratchpadNote}
  const {data,error}=await supabase!.from('scratchpad_notes').insert(saved).select('*').single();if(error)throw error;return data as ScratchpadNote
}
export function recordWordsToday(userId:string,delta:number){
  if(delta<=0)return
  const day=new Date().toLocaleDateString('en-CA')
  const key=`sv-words-${userId}-${day}`
  const next=(Number(localStorage.getItem(key))||0)+delta
  localStorage.setItem(key,String(next));window.dispatchEvent(new CustomEvent('sv-daily-words',{detail:next}))
}
export function readWordsToday(userId:string){return Number(localStorage.getItem(`sv-words-${userId}-${new Date().toLocaleDateString('en-CA')}`))||0}
