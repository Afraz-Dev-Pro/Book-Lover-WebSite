import { useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Check, GripVertical, Pencil, Plus, Trash2, X } from 'lucide-react'
import type { Chapter } from '../../types/database'

type Props={storyTitle:string;chapters:Chapter[];activeChapterId:string|null;busy:boolean;onAdd:()=>void;onSelect:(chapterId:string)=>void;onReorder:(chapters:Chapter[])=>void;onRename:(chapter:Chapter,title:string)=>void;onDelete:(chapter:Chapter)=>void}

export function ChapterSidebar({storyTitle,chapters,activeChapterId,busy,onAdd,onSelect,onReorder,onRename,onDelete}:Props){
  const sensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:5}}),useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}))
  const handleDragEnd=(event:DragEndEvent)=>{
    const {active,over}=event
    if(!over||active.id===over.id)return
    const from=chapters.findIndex(chapter=>chapter.id===active.id),to=chapters.findIndex(chapter=>chapter.id===over.id)
    if(from<0||to<0)return
    onReorder(arrayMove(chapters,from,to))
  }
  return <aside className="page left-page studio-sidebar-page">
    <div className="studio-sidebar-heading"><div className="page-kicker">YOUR STORY</div><h2 title={storyTitle}>{storyTitle}</h2><p>Chapters &amp; parts</p></div>
    <button className="add-chapter-button" onClick={onAdd} disabled={busy}><Plus size={16}/> Add New Chapter</button>
    <div className="chapter-list-label">CONTENTS <span>{chapters.length}</span></div>
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={chapters.map(chapter=>chapter.id)} strategy={verticalListSortingStrategy}>
        <div className="chapter-list">{chapters.map((chapter,index)=><SortableChapter key={chapter.id} chapter={chapter} index={index} active={chapter.id===activeChapterId} onSelect={()=>onSelect(chapter.id)} onRename={title=>onRename(chapter,title)} onDelete={()=>onDelete(chapter)}/>)}</div>
      </SortableContext>
    </DndContext>
    {chapters.length===0&&<p className="chapter-empty">Your first chapter will appear here.</p>}
    <button className="add-chapter-button bottom-add" onClick={onAdd} disabled={busy}><Plus size={16}/> Add New Chapter</button>
    <p className="drag-help">Drag a chapter to change its order.</p>
  </aside>
}

function SortableChapter({chapter,index,active,onSelect,onRename,onDelete}:{chapter:Chapter;index:number;active:boolean;onSelect:()=>void;onRename:(title:string)=>void;onDelete:()=>void}){
  const [renaming,setRenaming]=useState(false)
  const [title,setTitle]=useState(chapter.title)
  const {attributes,listeners,setNodeRef,transform,transition,isDragging}=useSortable({id:chapter.id})
  const style={transform:CSS.Transform.toString(transform),transition,opacity:isDragging ? 0.55 : 1}
  const saveName=()=>{onRename(title);setRenaming(false)}
  return <div ref={setNodeRef} style={style} className={`chapter-row ${active?'active':''} ${isDragging?'dragging':''}`}>
    <button className="chapter-drag-handle" {...attributes} {...listeners} aria-label={`Reorder ${chapter.title}`}><GripVertical size={13}/></button>
    {renaming?<input className="chapter-rename-input" value={title} autoFocus onChange={event=>setTitle(event.target.value)} onKeyDown={event=>{if(event.key==='Enter')saveName();if(event.key==='Escape'){setTitle(chapter.title);setRenaming(false)}}}/>:<button className="chapter-select" onClick={onSelect}><span className="chapter-index">{String(index+1).padStart(2,'0')}</span><span className="chapter-name">{chapter.title}</span><small>{chapter.word_count.toLocaleString()} words</small></button>}
    {renaming?<div className="chapter-actions"><button onClick={saveName} aria-label="Save chapter title"><Check size={13}/></button><button onClick={()=>{setTitle(chapter.title);setRenaming(false)}} aria-label="Cancel rename"><X size={13}/></button></div>:<div className="chapter-actions"><button onClick={()=>{setTitle(chapter.title);setRenaming(true)}} aria-label={`Rename ${chapter.title}`}><Pencil size={12}/></button><button onClick={onDelete} aria-label={`Delete ${chapter.title}`}><Trash2 size={12}/></button></div>}
  </div>
}
