import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import type { Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import Placeholder from '@tiptap/extension-placeholder'
import CharacterCount from '@tiptap/extension-character-count'
import { AlignCenter, AlignLeft, AlignRight, Bold, BookOpen, ChevronDown, Expand, Heading1, Heading2, Heading3, History, Italic, Quote, Redo2, Shrink, Type, Underline as UnderlineIcon, Undo2 } from 'lucide-react'
import type { JSONContent } from '@tiptap/core'
import type { Chapter, ChapterSnapshot } from '../../types/database'
import { SnapshotDrawer } from './SnapshotDrawer'
import { ExportMenu } from './ExportMenu'
import { SplitScreenReference } from '../extras/SplitScreenReference'
import { WordGoalBar } from '../extras/WordGoalBar'

type SaveState='saved'|'typing'|'saving'|'error'
type Props={chapter:Chapter;chapters:Chapter[];storyTitle:string;storyId:string;userId:string;dailyGoal:number;focusMode:boolean;onSave:(chapterId:string,json:JSONContent,text:string,words:number)=>Promise<void>;onFocus:()=>void}

const textWords=(text:string)=>text.trim()?text.trim().split(/\s+/).filter(Boolean).length:0

export function TiptapEditor({chapter,chapters,storyTitle,storyId,userId,dailyGoal,focusMode,onSave,onFocus}:Props){
  const [saveState,setSaveState]=useState<SaveState>('saved')
  const [serif,setSerif]=useState(true)
  const [showSnapshots,setShowSnapshots]=useState(false)
  const [showReference,setShowReference]=useState(false)
  const [savedContent,setSavedContent]=useState<JSONContent>(chapter.content_json)
  const saveTimer=useRef<ReturnType<typeof setTimeout>|null>(null)
  const onSaveRef=useRef(onSave);onSaveRef.current=onSave

  const saveEditor=useCallback(async(editor:Editor,chapterId:string)=>{
    const text=editor.getText()
    try{setSaveState('saving');await onSaveRef.current(chapterId,editor.getJSON(),text,textWords(text));setSavedContent(editor.getJSON());setSaveState('saved')}
    catch{setSaveState('error')}
  },[])
  const editor=useEditor({
    extensions:[StarterKit.configure({heading:{levels:[1,2,3]}}),Underline,TextAlign.configure({types:['heading','paragraph']}),Placeholder.configure({placeholder:'Let the first sentence find its way onto the page…'}),CharacterCount],
    content:chapter.content_json,
    autofocus:true,
    editorProps:{attributes:{class:`tiptap-content ${serif?'serif-font':''}`,'aria-label':'Write your chapter'}},
    onUpdate:({editor:updatedEditor})=>{
      setSaveState('typing')
      if(saveTimer.current)clearTimeout(saveTimer.current)
      saveTimer.current=setTimeout(()=>{saveTimer.current=null;void saveEditor(updatedEditor,chapter.id)},1200)
    },
  },[chapter.id])

  useEffect(()=>{
    setSavedContent(chapter.content_json);setSaveState('saved')
    return()=>{
      if(saveTimer.current&&editor){clearTimeout(saveTimer.current);saveTimer.current=null;const text=editor.getText();void onSaveRef.current(chapter.id,editor.getJSON(),text,textWords(text)).catch(()=>undefined)}
    }
  },[chapter.id,editor])

  const wordCount=editor?editor.storage.characterCount.words():chapter.word_count
  const saveSnapshot=(snapshot:ChapterSnapshot)=>{setShowSnapshots(false);setSavedContent(snapshot.content_json);editor?.commands.setContent(snapshot.content_json)}
  const exportChapters=editor?chapters.map(item=>item.id===chapter.id?{...item,content_text:editor.getText(),word_count:wordCount}:item):chapters
  const indicator=saveState==='saving'?'Saving…':saveState==='typing'?'Editing…':saveState==='error'?'Save failed':'Saved ✦'

  return <section className={`page right-page studio-editor-page ${focusMode?'focus-editor-page':''}`}>
    <div className="studio-editor-header"><div><div className="page-kicker">{storyTitle}</div><h2>{chapter.title}</h2><WordGoalBar userId={userId} goal={dailyGoal}/></div><div className="studio-header-actions"><span className={`save-indicator save-${saveState}`}>{indicator}</span><button className="focus-toggle" onClick={()=>setShowReference(true)}>Reference Panel</button><button className="focus-toggle" onClick={onFocus} aria-label={focusMode?'Exit focus mode':'Expand writing sheet'}>{focusMode?<><Shrink size={14}/> Exit Focus</>:<><Expand size={14}/> Expand</>}</button></div></div>
    <div className="editor-toolbar" role="toolbar" aria-label="Text formatting">
      <ToolButton label="Bold" active={editor?.isActive('bold')??false} onClick={()=>editor?.chain().focus().toggleBold().run()}><Bold size={15}/></ToolButton>
      <ToolButton label="Italic" active={editor?.isActive('italic')??false} onClick={()=>editor?.chain().focus().toggleItalic().run()}><Italic size={15}/></ToolButton>
      <ToolButton label="Underline" active={editor?.isActive('underline')??false} onClick={()=>editor?.chain().focus().toggleUnderline().run()}><UnderlineIcon size={15}/></ToolButton>
      <span className="toolbar-divider"/>
      {[1,2,3].map(level=><ToolButton key={level} label={`Heading ${level}`} active={editor?.isActive('heading',{level})??false} onClick={()=>editor?.chain().focus().toggleHeading({level:level as 1|2|3}).run()}>{level===1?<Heading1 size={16}/>:level===2?<Heading2 size={16}/>:<Heading3 size={16}/>}</ToolButton>)}
      <ToolButton label="Blockquote" active={editor?.isActive('blockquote')??false} onClick={()=>editor?.chain().focus().toggleBlockquote().run()}><Quote size={15}/></ToolButton>
      <span className="toolbar-divider"/>
      <ToolButton label="Align left" active={editor?.isActive({textAlign:'left'})??false} onClick={()=>editor?.chain().focus().setTextAlign('left').run()}><AlignLeft size={15}/></ToolButton>
      <ToolButton label="Align center" active={editor?.isActive({textAlign:'center'})??false} onClick={()=>editor?.chain().focus().setTextAlign('center').run()}><AlignCenter size={15}/></ToolButton>
      <ToolButton label="Align right" active={editor?.isActive({textAlign:'right'})??false} onClick={()=>editor?.chain().focus().setTextAlign('right').run()}><AlignRight size={15}/></ToolButton>
      <span className="toolbar-divider"/>
      <button className="font-toggle" onClick={()=>{const next=!serif;setSerif(next);editor?.setOptions({editorProps:{attributes:{class:`tiptap-content ${next?'serif-font':''}`,'aria-label':'Write your chapter'}}});editor?.commands.focus()}} title="Switch writing font"><Type size={14}/>{serif?'Serif':'Sans'}<ChevronDown size={11}/></button>
      <span className="toolbar-spacer"/>
      <ToolButton label="Undo" onClick={()=>editor?.chain().focus().undo().run()}><Undo2 size={15}/></ToolButton><ToolButton label="Redo" onClick={()=>editor?.chain().focus().redo().run()}><Redo2 size={15}/></ToolButton>
    </div>
    <div className={`writing-sheet ${serif?'serif-font':'sans-font'}`}><EditorContent editor={editor}/></div>
    <div className="editor-footer"><span><BookOpen size={13}/> {wordCount.toLocaleString()} words</span><div><button className="editor-action" onClick={()=>setShowSnapshots(true)}><History size={14}/> Version History</button><ExportMenu chapter={chapter} chapters={exportChapters} storyTitle={storyTitle}/></div></div>
    {showSnapshots&&<SnapshotDrawer chapter={chapter} userId={userId} content={editor?.getJSON()??savedContent} wordCount={wordCount} onRestore={saveSnapshot} onClose={()=>setShowSnapshots(false)}/>}
    {showReference&&<SplitScreenReference storyId={storyId} userId={userId} onClose={()=>setShowReference(false)}/>}
  </section>
}

function ToolButton({label,active=false,onClick,children}:{label:string;active?:boolean;onClick:()=>void;children:ReactNode}){
  return <button type="button" className={`toolbar-button ${active?'active':''}`} title={label} aria-label={label} aria-pressed={active} onClick={onClick}>{children}</button>
}
