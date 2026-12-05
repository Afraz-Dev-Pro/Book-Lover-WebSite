import { useEffect, useState } from 'react'
import { Clock3, RotateCcw, Save, X } from 'lucide-react'
import type { JSONContent } from '@tiptap/core'
import { createSnapshot, listSnapshots } from '../../lib/writing'
import type { Chapter, ChapterSnapshot } from '../../types/database'

type Props={chapter:Chapter;userId:string;content:JSONContent;wordCount:number;onRestore:(snapshot:ChapterSnapshot)=>void;onClose:()=>void}

function documentText(node:JSONContent):string{
  const own=node.text??''
  const children=node.content?.map(documentText).join(' ')??''
  return [own,children].filter(Boolean).join(' ').replace(/\s+/g,' ').trim()
}

export function SnapshotDrawer({chapter,userId,content,wordCount,onRestore,onClose}:Props){
  const [snapshots,setSnapshots]=useState<ChapterSnapshot[]>([])
  const [activeId,setActiveId]=useState<string|null>(null)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  useEffect(()=>{
    let active=true
    void listSnapshots(chapter.id,userId).then(items=>{if(active){setSnapshots(items);setActiveId(items[0]?.id??null)}}).catch(reason=>{if(active)setError(reason instanceof Error?reason.message:'Could not load chapter history.')})
    return()=>{active=false}
  },[chapter.id,userId])
  const save=async()=>{
    setBusy(true);setError('');setMessage('')
    try{const snapshot=await createSnapshot(chapter,content,wordCount,userId);setSnapshots(current=>[snapshot,...current]);setActiveId(snapshot.id);setMessage('Snapshot saved.')}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not save a snapshot.')}
    finally{setBusy(false)}
  }
  const active=snapshots.find(snapshot=>snapshot.id===activeId)??null
  return <div className="snapshot-scrim" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}>
    <aside className="snapshot-drawer" aria-label="Chapter version history">
      <header><div><span className="page-kicker">CHAPTER HISTORY</span><h3>Snapshots</h3></div><button onClick={onClose} aria-label="Close version history"><X size={17}/></button></header>
      <p className="snapshot-chapter-title">{chapter.title}</p><button className="snapshot-save-button" onClick={()=>void save()} disabled={busy}><Save size={14}/>{busy?'Saving…':'Save Snapshot'}</button>
      {message&&<p className="snapshot-message">{message}</p>}{error&&<p className="library-error" role="alert">{error}</p>}
      <div className="snapshot-body"><div className="snapshot-list">{snapshots.length===0?<p className="snapshot-empty">Save a checkpoint before making a big change.</p>:snapshots.map(snapshot=><button key={snapshot.id} className={`snapshot-item ${snapshot.id===activeId?'active':''}`} onClick={()=>setActiveId(snapshot.id)}><Clock3 size={13}/><span><strong>{new Date(snapshot.created_at).toLocaleString()}</strong><small>{snapshot.word_count.toLocaleString()} words</small></span></button>)}</div>
        {active&&<div className="snapshot-preview"><span>PREVIEW</span><p>{documentText(active.content_json)||'This snapshot is an empty page.'}</p><button onClick={()=>{if(window.confirm(`Replace the current text in “${chapter.title}” with this snapshot?`))onRestore(active)}}><RotateCcw size={13}/> Restore Snapshot</button></div>}
      </div>
    </aside>
  </div>
}
