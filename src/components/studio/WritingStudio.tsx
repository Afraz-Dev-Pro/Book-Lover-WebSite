import { useEffect, useRef, useState } from 'react'
import { BookOpenCheck, ChevronLeft, LoaderCircle } from 'lucide-react'
import { ChapterSidebar } from './ChapterSidebar'
import { TiptapEditor } from './TiptapEditor'
import { createChapter, deleteChapter, listChapters, renameChapter, reorderChapters, saveChapter } from '../../lib/writing'
import { listStories } from '../../lib/supabase'
import type { Chapter, Story } from '../../types/database'
import { recordWordsToday } from '../../lib/extras'

type Props={storyId:string|null;userId:string;focusMode:boolean;dailyGoal:number;onFocusChange:(focused:boolean)=>void;onBackToLibrary:()=>void}

export function WritingStudio({storyId,userId,focusMode,dailyGoal,onFocusChange,onBackToLibrary}:Props){
  const [story,setStory]=useState<Story|null>(null)
  const [chapters,setChapters]=useState<Chapter[]>([])
  const [activeChapterId,setActiveChapterId]=useState<string|null>(null)
  const [loading,setLoading]=useState(Boolean(storyId))
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const chaptersRef=useRef(chapters);chaptersRef.current=chapters

  useEffect(()=>{
    if(!storyId){setStory(null);setChapters([]);setActiveChapterId(null);setLoading(false);return}
    let active=true
    setLoading(true);setError('')
    void Promise.all([listStories(userId),listChapters(storyId,userId)]).then(([stories,items])=>{
      if(!active)return
      const selectedStory=stories.find(item=>item.id===storyId)??null
      setStory(selectedStory);setChapters(items)
      const storedChapter=localStorage.getItem('sv-active-chapter')
      setActiveChapterId(storedChapter&&items.some(item=>item.id===storedChapter)?storedChapter:items[0]?.id??null)
    }).catch(reason=>{if(active)setError(reason instanceof Error?reason.message:'Could not open this story.')}).finally(()=>{if(active)setLoading(false)})
    return()=>{active=false}
  },[storyId,userId])

  useEffect(()=>{if(activeChapterId)localStorage.setItem('sv-active-chapter',activeChapterId)},[activeChapterId])
  const activeChapter=chapters.find(chapter=>chapter.id===activeChapterId)??null
  const addChapter=async()=>{
    if(!storyId)return
    setBusy(true);setError('')
    try{const chapter=await createChapter(storyId,userId,chaptersRef.current);const next=[...chaptersRef.current,chapter];chaptersRef.current=next;setChapters(next);setActiveChapterId(chapter.id)}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not add a chapter.')}
    finally{setBusy(false)}
  }
  const handleSave=async(chapterId:string,json:Parameters<typeof saveChapter>[1],text:string,words:number)=>{
    const current=chaptersRef.current.find(chapter=>chapter.id===chapterId)
    if(!current)return
    const updated=await saveChapter(current,json,text,words,userId)
    recordWordsToday(userId,Math.max(0,words-current.word_count))
    const next=chaptersRef.current.map(chapter=>chapter.id===chapterId?updated:chapter)
    chaptersRef.current=next;setChapters(next)
  }
  const handleRename=async(chapter:Chapter,title:string)=>{
    setError('')
    try{const updated=await renameChapter(chapter,title,userId);const next=chaptersRef.current.map(item=>item.id===chapter.id?updated:item);chaptersRef.current=next;setChapters(next)}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not rename this chapter.')}
  }
  const handleReorder=async(next:Chapter[])=>{
    const previous=chaptersRef.current;chaptersRef.current=next;setChapters(next);setError('')
    try{const saved=await reorderChapters(next,userId);chaptersRef.current=saved;setChapters(saved)}
    catch(reason){chaptersRef.current=previous;setChapters(previous);setError(reason instanceof Error?reason.message:'Could not reorder the chapters.')}
  }
  const handleDelete=async(chapter:Chapter)=>{
    if(!window.confirm(`Delete “${chapter.title}”? This also removes its snapshots.`))return
    setError('')
    try{await deleteChapter(chapter,userId);const next=chaptersRef.current.filter(item=>item.id!==chapter.id);chaptersRef.current=next;setChapters(next);if(activeChapterId===chapter.id)setActiveChapterId(next[0]?.id??null)}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not delete this chapter.')}
  }

  if(loading)return <><aside className="page left-page studio-sidebar-page studio-loading"><LoaderCircle size={20}/> Opening your story…</aside><div className="spine" aria-hidden="true"/><section className="page right-page studio-editor-page"/></>
  if(!story)return <><aside className="page left-page studio-sidebar-page"><span className="studio-empty-icon"><BookOpenCheck size={25}/></span><div className="page-kicker">WRITING STUDIO</div><h2>Choose a story to begin.</h2><p className="muted">Open the Writing Studio from a story folder in your Library.</p><button className="small-button" onClick={onBackToLibrary}><ChevronLeft size={14}/> Return to Library</button></aside><div className="spine" aria-hidden="true"/><section className="page right-page studio-editor-page"><div className="studio-welcome"><span>✦</span><h2>Your writing desk is ready.</h2><p>Select a story folder to open its chapter list and editor.</p></div></section></>

  return <>
    <ChapterSidebar storyTitle={story.title} chapters={chapters} activeChapterId={activeChapterId} busy={busy} onAdd={()=>void addChapter()} onSelect={setActiveChapterId} onReorder={next=>void handleReorder(next)} onRename={(chapter,title)=>void handleRename(chapter,title)} onDelete={chapter=>void handleDelete(chapter)}/>
    <div className="spine" aria-hidden="true"/>
    {activeChapter?<TiptapEditor key={activeChapter.id} chapter={activeChapter} chapters={chapters} storyTitle={story.title} storyId={story.id} userId={userId} dailyGoal={dailyGoal} focusMode={focusMode} onSave={handleSave} onFocus={()=>onFocusChange(!focusMode)}/>:<section className="page right-page studio-editor-page"><div className="studio-welcome"><span>✦</span><h2>Begin with a new chapter.</h2><p>Add a chapter from the list to open your writing sheet.</p></div></section>}
    {error&&<div className="studio-error" role="alert">{error}</div>}
  </>
}
