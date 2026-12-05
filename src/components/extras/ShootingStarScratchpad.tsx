import { useEffect, useRef, useState } from 'react'
import { Check, LoaderCircle, Sparkles, X } from 'lucide-react'
import { loadScratchpad, saveScratchpad } from '../../lib/extras'
import type { ScratchpadNote } from '../../lib/extras'

export function ShootingStarScratchpad({userId,storyId}:{userId:string;storyId:string|null}){
  const [open,setOpen]=useState(false),[note,setNote]=useState<ScratchpadNote|null>(null),[loading,setLoading]=useState(false),[state,setState]=useState('Saved ✦'),timer=useRef<ReturnType<typeof setTimeout>|null>(null)
  useEffect(()=>{if(!open)return;let active=true;setLoading(true);void loadScratchpad(userId,storyId).then(value=>{if(active)setNote(value)}).catch(()=>{if(active)setState('Offline')}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[open,userId,storyId])
  useEffect(()=>{if(!note||loading)return;setState('Editing…');if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>{setState('Saving…');void saveScratchpad(note).then(saved=>{setNote(saved);setState('Saved ✦')}).catch(()=>setState('Save failed'))},550);return()=>{if(timer.current)clearTimeout(timer.current)}},[note?.content,loading])
  return <><button className="scratchpad-launcher" onClick={()=>setOpen(true)} aria-label="Open shooting star scratchpad"><Sparkles size={19}/></button>{open&&<div className="scratchpad-scrim" onMouseDown={event=>{if(event.target===event.currentTarget)setOpen(false)}}><aside className="scratchpad-drawer"><header><div><span>MIDNIGHT NOTES</span><h2>Shooting Star Scratchpad</h2></div><button onClick={()=>setOpen(false)} aria-label="Close scratchpad"><X size={17}/></button></header><p>Catch the line before it drifts away.</p>{loading||!note?<div className="scratchpad-loading"><LoaderCircle size={17}/> Opening your notes…</div>:<textarea autoFocus value={note.content} onChange={event=>setNote({...note,content:event.target.value})} placeholder="A line of dialogue, a passing image, a thought for later…"/>}<footer><span>{state}</span><span><Check size={12}/> Private to you</span></footer></aside></div>}</>
}
