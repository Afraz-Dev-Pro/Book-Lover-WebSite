import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Check, ImagePlus, LoaderCircle, Maximize2, Plus, Trash2, UserRound, X } from 'lucide-react'
import { RelationshipTags } from './RelationshipTags'
import { removeCharacterImage, resolveCharacterImage, uploadCharacterImage } from '../../lib/characters'
import type { Character, CharacterRole, CharacterRelationship } from '../../types/database'

type Props={character:Character;characters:Character[];relationships:CharacterRelationship[];userId:string;busy:boolean;onSave:(character:Character)=>Promise<void>;onDelete:()=>void;onAddRelationship:(targetId:string,label:string)=>void;onDeleteRelationship:(relationship:CharacterRelationship)=>void;onRenameRelationship:(relationship:CharacterRelationship,label:string)=>void;onSelectCharacter:(id:string)=>void}
type SaveState='saved'|'editing'|'saving'|'error'
const roles:CharacterRole[]=['Protagonist','Antagonist','Supporting','Side']

export function CharacterProfile({character,characters,relationships,userId,busy,onSave,onDelete,onAddRelationship,onDeleteRelationship,onRenameRelationship,onSelectCharacter}:Props){
  const [profile,setProfile]=useState(character)
  const [saveState,setSaveState]=useState<SaveState>('saved')
  const [traitInput,setTraitInput]=useState('')
  const [avatarUrl,setAvatarUrl]=useState('')
  const [galleryUrls,setGalleryUrls]=useState<Record<string,string>>({})
  const [uploadPreviews,setUploadPreviews]=useState<string[]>([])
  const [uploading,setUploading]=useState(false)
  const [error,setError]=useState('')
  const [lightbox,setLightbox]=useState<string|null>(null)
  const dirty=useRef(false)
  const profileRef=useRef(profile);profileRef.current=profile
  const saveRef=useRef(onSave);saveRef.current=onSave
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null)

  useEffect(()=>{dirty.current=false;profileRef.current=character;setProfile(character);setSaveState('saved');setError('');setTraitInput('')},[character.id])
  useEffect(()=>{
    let active=true
    const paths=[profile.avatar_url,...profile.vision_board_urls].filter((path):path is string=>Boolean(path))
    void Promise.all(paths.map(async path=>[path,await resolveCharacterImage(path).catch(()=>null)] as const)).then(entries=>{
      if(!active)return
      const resolved=Object.fromEntries(entries.filter((entry):entry is readonly [string,string]=>Boolean(entry[1])))
      setGalleryUrls(resolved);setAvatarUrl(profile.avatar_url?resolved[profile.avatar_url]??'':'')
    })
    return()=>{active=false}
  },[profile.avatar_url,profile.vision_board_urls.join('|')])

  useEffect(()=>{
    if(!dirty.current)return
    if(timer.current)clearTimeout(timer.current)
    timer.current=setTimeout(()=>{timer.current=null;void persist(profileRef.current)},800)
    return()=>{if(timer.current){clearTimeout(timer.current);timer.current=null}}
  },[profile])

  const persist=async(value:Character)=>{
    dirty.current=false;setSaveState('saving');setError('')
    try{await saveRef.current(value);setSaveState('saved')}
    catch(reason){dirty.current=true;setSaveState('error');setError(reason instanceof Error?reason.message:'Could not save this character.')}
  }
  const update=<K extends keyof Character>(field:K,value:Character[K])=>{
    dirty.current=true;setSaveState('editing');setProfile(current=>({...current,[field]:value}))
  }
  const filesFrom=async(event:ChangeEvent<HTMLInputElement>,kind:'avatar'|'gallery')=>{
    const input=event.currentTarget
    const files=Array.from(input.files??[])
    input.value=''
    if(!files.length)return
    const invalid=files.find(file=>!file.type.startsWith('image/')||file.size>10*1024*1024)
    if(invalid){setError(invalid.size>10*1024*1024?'Each image must be 10 MB or smaller.':'Choose image files for the vision board.');return}
    const temporary=files.map(file=>URL.createObjectURL(file));setUploadPreviews(temporary);setUploading(true);setError('')
    try{
      const uploaded=await Promise.all(files.map(file=>uploadCharacterImage(file,character.story_id,character.id,userId)))
      if(kind==='avatar'){
        const next={...profileRef.current,avatar_url:uploaded[0].path}
        setProfile(next);profileRef.current=next;setAvatarUrl(uploaded[0].previewUrl);setGalleryUrls(current=>({...current,[uploaded[0].path]:uploaded[0].previewUrl}));await persist(next)
      }else{
        const next={...profileRef.current,vision_board_urls:[...profileRef.current.vision_board_urls,...uploaded.map(item=>item.path)]}
        setProfile(next);profileRef.current=next;setGalleryUrls(current=>({...current,...Object.fromEntries(uploaded.map(item=>[item.path,item.previewUrl]))}));await persist(next)
      }
    }catch(reason){setError(reason instanceof Error?reason.message:'Image upload failed. Please try again.')}
    finally{temporary.forEach(url=>URL.revokeObjectURL(url));setUploadPreviews([]);setUploading(false)}
  }
  const removeImage=async(path:string,kind:'avatar'|'gallery')=>{
    if(!window.confirm('Remove this image from the vision board?'))return
    setError('')
    try{
      await removeCharacterImage(path,userId)
      const next=kind==='avatar'?{...profileRef.current,avatar_url:null}:{...profileRef.current,vision_board_urls:profileRef.current.vision_board_urls.filter(item=>item!==path)}
      setProfile(next);profileRef.current=next
      if(kind==='avatar')setAvatarUrl('')
      setGalleryUrls(current=>{const updated={...current};delete updated[path];return updated})
      await persist(next)
    }catch(reason){setError(reason instanceof Error?reason.message:'Could not remove this image.')}
  }
  const addTrait=()=>{const trait=traitInput.trim();if(!trait)return;if(!profile.traits.some(item=>item.toLowerCase()===trait.toLowerCase()))update('traits',[...profile.traits,trait]);setTraitInput('')}
  const stateLabel=saveState==='editing'?'Editing…':saveState==='saving'?'Saving…':saveState==='error'?'Save failed':'Saved ✦'

  return <section className="page right-page character-profile-page">
    <header className="character-profile-header"><div><div className="page-kicker">CHARACTER BUILD</div><h2>{profile.name||'New Character'}</h2></div><div className="character-profile-actions"><span className={`character-save-state character-${saveState}`}>{saveState==='saved'&&<Check size={12}/>} {stateLabel}</span><button className="character-delete-button" onClick={onDelete} aria-label={`Delete ${profile.name}`}><Trash2 size={14}/></button></div></header>
    {error&&<p className="character-error" role="alert">{error}</p>}
    <div className="character-profile-scroll">
      <section className="vision-board-section"><div className="profile-section-heading"><span className="section-index">01</span><div><h3>Vision Board</h3><p>A face, a feeling, a world in pictures.</p></div><span className="vision-count">{profile.vision_board_urls.length} refs</span></div>
        <div className="vision-board-content"><div className="avatar-upload-card">{avatarUrl?<button className="avatar-image-button" onClick={()=>setLightbox(avatarUrl)}><img src={avatarUrl} alt={`${profile.name} avatar`}/><span><Maximize2 size={12}/></span></button>:<div className="avatar-empty"><UserRound size={24}/><small>CHARACTER<br/>PORTRAIT</small></div>}<label className="avatar-upload-button"><ImagePlus size={13}/>{avatarUrl?'Change Avatar':'Add Avatar'}<input type="file" accept="image/*" onChange={event=>void filesFrom(event,'avatar')}/></label>{avatarUrl&&<button className="image-remove avatar-remove" onClick={()=>void removeImage(profile.avatar_url??'','avatar')} aria-label="Remove avatar"><Trash2 size={12}/></button>}</div>
          <div className="vision-gallery">{profile.vision_board_urls.map(path=><div className="vision-image-card" key={path}><button className="vision-image-open" onClick={()=>setLightbox(galleryUrls[path]??'')} disabled={!galleryUrls[path]}><img src={galleryUrls[path]??''} alt="Character reference"/><span><Maximize2 size={12}/></span></button><button className="image-remove" onClick={()=>void removeImage(path,'gallery')} aria-label="Remove reference image"><Trash2 size={12}/></button></div>)}{uploadPreviews.map((url,index)=><div className="vision-image-card upload-pending" key={url}><img src={url} alt={`Uploading reference ${index+1}`}/><span className="pending-spinner"><LoaderCircle size={15}/></span></div>)}<label className="vision-add-card"><ImagePlus size={18}/><span>Add references</span><input type="file" accept="image/*" multiple onChange={event=>void filesFrom(event,'gallery')}/></label>{uploading&&<span className="uploading-label">Uploading…</span>}</div>
        </div>
      </section>
      <section className="character-form-section"><div className="profile-section-heading"><span className="section-index">02</span><div><h3>Basics</h3><p>The details they introduce themselves with.</p></div></div>
        <div className="character-form-grid"><label className="character-field field-wide">Name<input value={profile.name} onChange={event=>update('name',event.target.value)} placeholder="Character name"/></label><label className="character-field">Age<input value={profile.age} onChange={event=>update('age',event.target.value)} placeholder="e.g. 27"/></label><label className="character-field">Role<select value={profile.role} onChange={event=>update('role',event.target.value as CharacterRole)}>{roles.map(role=><option key={role}>{role}</option>)}</select></label></div>
      </section>
      <section className="character-form-section"><div className="profile-section-heading"><span className="section-index">03</span><div><h3>Appearance</h3><p>The details that make their silhouette unmistakable.</p></div></div>
        <div className="character-form-grid"><label className="character-field">Height<input value={profile.height} onChange={event=>update('height',event.target.value)} placeholder="e.g. 5′ 8″"/></label><label className="character-field">Hair<input value={profile.hair} onChange={event=>update('hair',event.target.value)} placeholder="Color, texture, cut"/></label><label className="character-field">Eyes<input value={profile.eyes} onChange={event=>update('eyes',event.target.value)} placeholder="Color and expression"/></label><label className="character-field">Scars &amp; marks<input value={profile.scars} onChange={event=>update('scars',event.target.value)} placeholder="Freckles, scars…"/></label><label className="character-field field-wide">Signature style<input value={profile.signature_style} onChange={event=>update('signature_style',event.target.value)} placeholder="Clothes, jewelry, favorite colors"/></label><label className="character-field field-wide">Other appearance notes<textarea rows={2} value={profile.appearance} onChange={event=>update('appearance',event.target.value)} placeholder="Any other visual details to remember…"/></label></div>
      </section>
      <section className="character-form-section"><div className="profile-section-heading"><span className="section-index">04</span><div><h3>Personality &amp; Arc</h3><p>What they want, what holds them back, who they become.</p></div></div>
        <div className="traits-editor"><span>Traits</span><div className="trait-chip-list">{profile.traits.map(trait=><button key={trait} className="trait-chip" onClick={()=>update('traits',profile.traits.filter(item=>item!==trait))}>{trait}<X size={10}/></button>)}<input value={traitInput} onChange={event=>setTraitInput(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();addTrait()}}} placeholder="Type a trait and press Enter"/><button className="trait-add" onClick={addTrait} aria-label="Add trait"><Plus size={12}/></button></div></div>
        <div className="character-form-grid"><label className="character-field field-wide">Core motivation<textarea rows={2} value={profile.motivation} onChange={event=>update('motivation',event.target.value)} placeholder="What do they want more than anything?"/></label><label className="character-field">Biggest flaw<textarea rows={2} value={profile.flaw} onChange={event=>update('flaw',event.target.value)} placeholder="What gets in their way?"/></label><label className="character-field">Fears<textarea rows={2} value={profile.fears} onChange={event=>update('fears',event.target.value)} placeholder="What are they afraid to face?"/></label><label className="character-field field-wide">Character arc<textarea rows={3} value={profile.arc} onChange={event=>update('arc',event.target.value)} placeholder="How do they change by the final page?"/></label><label className="character-field field-wide">Personality notes<textarea rows={2} value={profile.personality} onChange={event=>update('personality',event.target.value)} placeholder="Voice, habits, contradictions…"/></label></div>
      </section>
      <RelationshipTags character={character} characters={characters} relationships={relationships} busy={busy} onCreate={onAddRelationship} onDelete={onDeleteRelationship} onRename={onRenameRelationship} onSelect={onSelectCharacter}/>
    </div>
    {lightbox&&<div className="character-lightbox" role="dialog" aria-modal="true" aria-label="Character reference image" onClick={()=>setLightbox(null)}><button aria-label="Close image"><X size={19}/></button><img src={lightbox} alt={`${profile.name} reference`}/></div>}
  </section>
}
