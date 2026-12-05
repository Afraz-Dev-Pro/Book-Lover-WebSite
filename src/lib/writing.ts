import type { JSONContent } from '@tiptap/core'
import { setStoryWordCount, supabase } from './supabase'
import type { Chapter, ChapterSnapshot } from '../types/database'

const CHAPTERS_KEY='sv-demo-chapters'
const SNAPSHOTS_KEY='sv-demo-snapshots'
const emptyDocument:JSONContent={type:'doc',content:[{type:'paragraph'}]}
const isDemoUser=(userId:string)=>!supabase||userId==='local-demo-user'

function readList<T>(key:string):T[]{
  try{const value:unknown=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value as T[]:[]}
  catch{return[]}
}
function writeList<T>(key:string,items:T[]){localStorage.setItem(key,JSON.stringify(items))}

export async function listChapters(storyId:string,userId:string):Promise<Chapter[]>{
  if(isDemoUser(userId))return readList<Chapter>(CHAPTERS_KEY).filter(chapter=>chapter.story_id===storyId&&chapter.user_id===userId).sort((a,b)=>a.order_index-b.order_index)
  const {data,error}=await supabase!.from('chapters').select('*').eq('story_id',storyId).eq('user_id',userId).order('order_index',{ascending:true})
  if(error)throw error
  return (data??[]) as Chapter[]
}

export async function createChapter(storyId:string,userId:string,existing:Chapter[]):Promise<Chapter>{
  const now=new Date().toISOString()
  const highestNumber=existing.reduce((max,item)=>Math.max(max,Number(item.title.match(/^chapter\s+(\d+)$/i)?.[1]??0)),0)
  const chapter:Chapter={id:crypto.randomUUID(),story_id:storyId,user_id:userId,title:`Chapter ${Math.max(existing.length,highestNumber)+1}`,content_json:emptyDocument,content_text:'',order_index:existing.length,word_count:0,created_at:now,updated_at:now}
  if(isDemoUser(userId)){writeList(CHAPTERS_KEY,[...readList<Chapter>(CHAPTERS_KEY),chapter]);return chapter}
  const {data,error}=await supabase!.from('chapters').insert(chapter).select('*').single()
  if(error)throw error
  return data as Chapter
}

export async function saveChapter(chapter:Chapter,contentJson:JSONContent,contentText:string,wordCount:number,userId:string):Promise<Chapter>{
  const updated:Chapter={...chapter,content_json:contentJson,content_text:contentText,word_count:wordCount,updated_at:new Date().toISOString()}
  if(isDemoUser(userId)){
    writeList(CHAPTERS_KEY,readList<Chapter>(CHAPTERS_KEY).map(item=>item.id===chapter.id&&item.user_id===userId?updated:item))
    const current=await listChapters(chapter.story_id,userId)
    await setStoryWordCount(chapter.story_id,userId,current.reduce((total,item)=>total+(item.id===updated.id?wordCount:item.word_count),0))
    return updated
  }
  const {data,error}=await supabase!.from('chapters').update({content_json:contentJson,content_text:contentText,word_count:wordCount,updated_at:updated.updated_at}).eq('id',chapter.id).eq('story_id',chapter.story_id).eq('user_id',userId).select('*').single()
  if(error)throw error
  const saved=data as Chapter
  const {data:rows,error:countError}=await supabase!.from('chapters').select('word_count').eq('story_id',chapter.story_id).eq('user_id',userId)
  if(countError)throw countError
  const total=(rows??[]).reduce((sum,row)=>sum+row.word_count,0)
  await setStoryWordCount(chapter.story_id,userId,total)
  return saved
}

export async function renameChapter(chapter:Chapter,title:string,userId:string):Promise<Chapter>{
  const updated={...chapter,title:title.trim()||chapter.title,updated_at:new Date().toISOString()}
  if(isDemoUser(userId)){writeList(CHAPTERS_KEY,readList<Chapter>(CHAPTERS_KEY).map(item=>item.id===chapter.id&&item.user_id===userId?updated:item));return updated}
  const {data,error}=await supabase!.from('chapters').update({title:updated.title,updated_at:updated.updated_at}).eq('id',chapter.id).eq('user_id',userId).select('*').single()
  if(error)throw error
  return data as Chapter
}

export async function reorderChapters(chapters:Chapter[],userId:string):Promise<Chapter[]>{
  const reordered=chapters.map((chapter,index)=>({...chapter,order_index:index}))
  if(isDemoUser(userId)){
    const ids=new Set(reordered.map(chapter=>chapter.id))
    writeList(CHAPTERS_KEY,[...readList<Chapter>(CHAPTERS_KEY).filter(item=>item.user_id!==userId||!ids.has(item.id)),...reordered])
    return reordered
  }
  await Promise.all(reordered.map(async chapter=>{
    const {error}=await supabase!.from('chapters').update({order_index:chapter.order_index}).eq('id',chapter.id).eq('user_id',userId)
    if(error)throw error
  }))
  return reordered
}

export async function deleteChapter(chapter:Chapter,userId:string):Promise<void>{
  if(isDemoUser(userId))writeList(CHAPTERS_KEY,readList<Chapter>(CHAPTERS_KEY).filter(item=>item.id!==chapter.id||item.user_id!==userId))
  else{
    const {error}=await supabase!.from('chapters').delete().eq('id',chapter.id).eq('user_id',userId)
    if(error)throw error
  }
  const remaining=await listChapters(chapter.story_id,userId)
  const reordered=remaining.map((item,index)=>({...item,order_index:index}))
  await reorderChapters(reordered,userId)
  await setStoryWordCount(chapter.story_id,userId,reordered.reduce((sum,item)=>sum+item.word_count,0))
}

export async function listSnapshots(chapterId:string,userId:string):Promise<ChapterSnapshot[]>{
  if(isDemoUser(userId))return readList<ChapterSnapshot>(SNAPSHOTS_KEY).filter(snapshot=>snapshot.chapter_id===chapterId&&snapshot.user_id===userId).sort((a,b)=>b.created_at.localeCompare(a.created_at))
  const {data,error}=await supabase!.from('chapter_snapshots').select('*').eq('chapter_id',chapterId).eq('user_id',userId).order('created_at',{ascending:false})
  if(error)throw error
  return (data??[]) as ChapterSnapshot[]
}

export async function createSnapshot(chapter:Chapter,contentJson:JSONContent,wordCount:number,userId:string):Promise<ChapterSnapshot>{
  const snapshot:ChapterSnapshot={id:crypto.randomUUID(),chapter_id:chapter.id,user_id:userId,label:`Snapshot · ${new Date().toLocaleString()}`,content_json:contentJson,word_count:wordCount,created_at:new Date().toISOString()}
  if(isDemoUser(userId)){writeList(SNAPSHOTS_KEY,[snapshot,...readList<ChapterSnapshot>(SNAPSHOTS_KEY)]);return snapshot}
  const {data,error}=await supabase!.from('chapter_snapshots').insert(snapshot).select('*').single()
  if(error)throw error
  return data as ChapterSnapshot
}
