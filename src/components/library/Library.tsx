import { useEffect, useMemo, useState } from 'react'
import type { ChangeEvent, CSSProperties } from 'react'
import { BookPlus, Check, ChevronRight, FileImage, FolderOpen, Search, Trash2 } from 'lucide-react'
import { createStory, deleteStory, getStoryStats, listStories, resolveStoryCover, saveStory, uploadStoryCover } from '../../lib/supabase'
import type { Story, StoryDraft, StoryStatus, StoryStats } from '../../types/database'

const statuses:StoryStatus[]=['Brainstorming','Drafting','Editing','Completed']
const groups=['Main Drafts','Short Stories','Ideas']
const covers=['linear-gradient(145deg,#65428d,#281a3d)','linear-gradient(145deg,#b7833c,#3d2c20)','linear-gradient(145deg,#247b78,#102a3d)','linear-gradient(145deg,#a34e6b,#3d1d39)']

export function Library({userId,onOpenStudio,onSelectStory}:{userId:string;onOpenStudio:(storyId:string)=>void;onSelectStory:(storyId:string|null)=>void}) {
  const [stories,setStories]=useState<Story[]>([])
  const [selectedId,setSelectedId]=useState<string|null>(null)
  const [draft,setDraft]=useState<StoryDraft|null>(null)
  const [search,setSearch]=useState('')
  const [statusFilter,setStatusFilter]=useState<StoryStatus|'All'>('All')
  const [groupFilter,setGroupFilter]=useState('All folders')
  const [stats,setStats]=useState<StoryStats>({chapters:0,characters:0})
  const [coverPreview,setCoverPreview]=useState<string|null>(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [saved,setSaved]=useState(false)
  const [loading,setLoading]=useState(true)
  const selected=stories.find(story=>story.id===selectedId)??null

  useEffect(()=>{
    let active=true
    setLoading(true);setError('')
    void listStories(userId).then(rows=>{if(active){setStories(rows);const preferred=localStorage.getItem('sv-active-story');const chosen=rows.find(story=>story.id===preferred)??rows[0]??null;setSelectedId(chosen?.id??null);onSelectStory(chosen?.id??null)}}).catch(reason=>{if(active)setError(reason instanceof Error?reason.message:'Could not load your library.')}).finally(()=>{if(active)setLoading(false)})
    return()=>{active=false}
  },[userId])

  useEffect(()=>{
    if(!selected){setDraft(null);setStats({chapters:0,characters:0});setCoverPreview(null);return}
    setDraft({...selected});setSaved(false)
    let active=true
    void Promise.all([getStoryStats(selected.id,userId),resolveStoryCover(selected.cover_url)]).then(([nextStats,preview])=>{if(active){setStats(nextStats);setCoverPreview(preview)}}).catch(reason=>{if(active)setError(reason instanceof Error?reason.message:'Could not load story details.')})
    return()=>{active=false}
  },[selected?.id,userId])

  const filtered=useMemo(()=>stories.filter(story=>{
    const matchesText=`${story.title} ${story.synopsis} ${story.genre}`.toLowerCase().includes(search.trim().toLowerCase())
    return matchesText&&(statusFilter==='All'||story.status===statusFilter)&&(groupFilter==='All folders'||story.folder_group===groupFilter)
  }),[stories,search,statusFilter,groupFilter])

  const updateDraft=<K extends keyof StoryDraft>(key:K,value:StoryDraft[K])=>{setDraft(current=>current?{...current,[key]:value}:current);setSaved(false)}
  const createFolder=async()=>{
    setBusy(true);setError('')
    try{const story=await createStory(userId);setStories(current=>[story,...current]);setSelectedId(story.id);onSelectStory(story.id);setGroupFilter('All folders');setStatusFilter('All')}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not create a story folder.')}
    finally{setBusy(false)}
  }
  const saveDetails=async()=>{
    if(!draft)return
    setBusy(true);setError('')
    try{const story=await saveStory(draft,userId);setStories(current=>current.map(item=>item.id===story.id?story:item));setDraft({...story});setSaved(true)}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not save the story folder.')}
    finally{setBusy(false)}
  }
  const removeStory=async()=>{
    if(!selected||!window.confirm(`Delete “${selected.title}” and its story data? This cannot be undone.`))return
    setBusy(true);setError('')
    try{await deleteStory(selected.id,userId);const remaining=stories.filter(story=>story.id!==selected.id);setStories(remaining);setSelectedId(remaining[0]?.id??null);onSelectStory(remaining[0]?.id??null)}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not delete the story folder.')}
    finally{setBusy(false)}
  }
  const chooseCover=async(event:ChangeEvent<HTMLInputElement>)=>{
    const input=event.currentTarget
    const file=input.files?.[0]
    if(!file||!draft?.id)return
    if(!file.type.startsWith('image/')){setError('Choose an image file for the cover.');return}
    setBusy(true);setError('')
    try{const result=await uploadStoryCover(file,draft.id,userId);setDraft(current=>current?{...current,cover_url:result.path}:current);setCoverPreview(result.previewUrl);setSaved(false)}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not upload that cover image.')}
    finally{setBusy(false);input.value=''}
  }

  return <>
    <aside className="page left-page library-left">
      <div className="page-kicker">YOUR STORY COLLECTION</div><div className="library-title-row"><h2>Library</h2><span className="story-total">{stories.length} {stories.length===1?'BOOK':'BOOKS'}</span></div>
      <label className="library-search"><Search size={15}/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search your stories" aria-label="Search stories"/></label>
      <div className="status-filters" aria-label="Filter stories by status"><button className={statusFilter==='All'?'active':''} onClick={()=>setStatusFilter('All')}>All</button>{statuses.map(status=><button key={status} className={statusFilter===status?'active':''} onClick={()=>setStatusFilter(status)}>{status}</button>)}</div>
      <label className="group-filter"><FolderOpen size={14}/><select value={groupFilter} onChange={event=>setGroupFilter(event.target.value)} aria-label="Filter by story folder">{['All folders',...groups].map(group=><option key={group}>{group}</option>)}</select></label>
      {error&&<p className="library-error" role="alert">{error}</p>}
      <div className="story-grid" aria-live="polite">{loading?<p className="library-empty-note">Gathering your books…</p>:filtered.length===0?<p className="library-empty-note">{stories.length?'No stories match these filters.':'Your shelves are ready for their first story.'}</p>:filtered.map((story,index)=><button key={story.id} className={`story-book ${story.id===selectedId?'selected':''}`} style={{'--book-cover':story.cover_gradient||covers[index%covers.length]} as CSSProperties} onClick={()=>{setSelectedId(story.id);onSelectStory(story.id)}} aria-pressed={story.id===selectedId}>
        {story.cover_url&&<img className="story-book-photo" src={story.id===selectedId&&coverPreview?coverPreview:story.cover_url.startsWith('data:')?story.cover_url:undefined} alt=""/>}<span className="book-ornament">✦</span><strong>{story.title||'Untitled Story'}</strong><small>{story.genre||story.folder_group}</small><span className="book-spine-line"/>
      </button>)}</div>
      <button className="new-folder-button" onClick={()=>void createFolder()} disabled={busy}><BookPlus size={16}/> New Story Folder</button>
    </aside>
    <div className="spine" aria-hidden="true"/>
    <section className="page right-page library-right">
      {draft?<>
        <div className="page-kicker">STORY FOLDER DETAILS</div><div className="detail-topline"><h2>Shape your story</h2><span className={`status-badge status-${draft.status.toLowerCase()}`}>{draft.status}</span></div>
        <label className="detail-field">Title<input value={draft.title} onChange={event=>updateDraft('title',event.target.value)} placeholder="Give your story a name"/></label>
        <label className="detail-field">Synopsis<textarea value={draft.synopsis} onChange={event=>updateDraft('synopsis',event.target.value)} placeholder="A few lines about the world you’re building…" rows={3}/></label>
        <div className="detail-form-row"><label className="detail-field">Genre<input value={draft.genre} onChange={event=>updateDraft('genre',event.target.value)} placeholder="Fantasy, memoir…"/></label><label className="detail-field">Status<select value={draft.status} onChange={event=>updateDraft('status',event.target.value as StoryStatus)}>{statuses.map(status=><option key={status}>{status}</option>)}</select></label></div>
        <label className="detail-field folder-edit">Folder group<select value={draft.folder_group} onChange={event=>updateDraft('folder_group',event.target.value)}>{groups.map(group=><option key={group}>{group}</option>)}</select></label>
        <div className="cover-and-stats"><div className="cover-preview" style={{backgroundImage:coverPreview?`url("${coverPreview}")`:draft.cover_gradient}}>{!coverPreview&&<span>✦</span>}<label className="cover-upload"><FileImage size={13}/> Cover<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={event=>void chooseCover(event)}/></label></div>
          <div className="story-stats"><div><span>{draft.word_count.toLocaleString()}</span><small>WORDS</small></div><div><span>{stats.chapters}</span><small>CHAPTERS</small></div><div><span>{stats.characters}</span><small>CHARACTERS</small></div></div></div>
        <div className="cover-swatches" aria-label="Choose cover color"><span>Cover color</span>{covers.map(gradient=><button key={gradient} aria-label="Choose cover gradient" className={draft.cover_gradient===gradient?'selected':''} style={{background:gradient}} onClick={()=>{updateDraft('cover_gradient',gradient);setDraft(current=>current?{...current,cover_url:null}:current);setCoverPreview(null)}}/> )}</div>
        <div className="detail-actions"><button className="delete-story" onClick={()=>void removeStory()} disabled={busy}><Trash2 size={14}/> Delete</button><span className="save-state">{saved&&<><Check size={13}/> Saved</>}</span><button className="save-story" onClick={()=>void saveDetails()} disabled={busy}>{busy?'Saving…':'Save details'}</button></div>
        <button className="open-studio-button" onClick={()=>{localStorage.setItem('sv-active-story',selectedId??'');onOpenStudio(selectedId??'')}} disabled={!selectedId}>Open in Writing Studio <ChevronRight size={16}/></button>
      </>:<div className="library-detail-empty"><div className="empty-icon">✧</div><h2>Your next chapter starts here.</h2><p>Create a story folder or choose a book from your library to see its details.</p><button className="small-button" onClick={()=>void createFolder()} disabled={busy}>＋ New Story Folder</button></div>}
      {error&&<p className="library-error detail-error" role="alert">{error}</p>}
    </section>
  </>
}
