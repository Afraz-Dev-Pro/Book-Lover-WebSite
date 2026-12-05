import { useEffect, useMemo, useState } from 'react'
import { BookHeart, ChevronLeft, LoaderCircle } from 'lucide-react'
import { CharacterList } from './CharacterList'
import { CharacterProfile } from './CharacterProfile'
import { createCharacter, createRelationship, deleteCharacter, deleteRelationship, listCharacters, listRelationships, resolveCharacterImage, saveCharacter, updateRelationshipLabel } from '../../lib/characters'
import type { Character, CharacterRelationship } from '../../types/database'

type Props={storyId:string|null;userId:string;onBackToLibrary:()=>void}

export function CharacterVault({storyId,userId,onBackToLibrary}:Props){
  const [characters,setCharacters]=useState<Character[]>([])
  const [relationships,setRelationships]=useState<CharacterRelationship[]>([])
  const [selectedId,setSelectedId]=useState<string|null>(null)
  const [avatarUrls,setAvatarUrls]=useState<Record<string,string>>({})
  const [loading,setLoading]=useState(Boolean(storyId))
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const characterSignature=useMemo(()=>characters.map(character=>`${character.id}:${character.avatar_url??''}`).join('|'),[characters])
  const selected=characters.find(character=>character.id===selectedId)??null

  useEffect(()=>{
    if(!storyId){setCharacters([]);setRelationships([]);setSelectedId(null);setLoading(false);return}
    let active=true
    setLoading(true);setError('')
    void Promise.all([listCharacters(storyId,userId),listRelationships(storyId,userId)]).then(([roster,links])=>{
      if(!active)return
      setCharacters(roster);setRelationships(links);setSelectedId(current=>current&&roster.some(item=>item.id===current)?current:roster[0]?.id??null)
    }).catch(reason=>{if(active)setError(reason instanceof Error?reason.message:'Could not open the Character Vault.')}).finally(()=>{if(active)setLoading(false)})
    return()=>{active=false}
  },[storyId,userId])

  useEffect(()=>{
    let active=true
    const people=characters.filter(character=>character.avatar_url)
    void Promise.all(people.map(async character=>[character.id,await resolveCharacterImage(character.avatar_url!).catch(()=>null)] as const)).then(rows=>{
      if(active)setAvatarUrls(Object.fromEntries(rows.filter((row):row is readonly [string,string]=>Boolean(row[1]))))
    })
    return()=>{active=false}
  },[characterSignature])

  const add=async()=>{
    if(!storyId)return
    setBusy(true);setError('')
    try{const character=await createCharacter(storyId,userId);setCharacters(current=>[...current,character]);setSelectedId(character.id)}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not add this character.')}
    finally{setBusy(false)}
  }
  const save=async(character:Character)=>{
    const saved=await saveCharacter(character,userId)
    setCharacters(current=>current.map(item=>item.id===saved.id?saved:item))
  }
  const remove=async()=>{
    if(!selected||!window.confirm(`Delete ${selected.name||'this character'} and its relationship links?`))return
    setBusy(true);setError('')
    try{
      await deleteCharacter(selected.id,userId)
      const remaining=characters.filter(item=>item.id!==selected.id)
      setCharacters(remaining);setRelationships(current=>current.filter(item=>item.source_character_id!==selected.id&&item.target_character_id!==selected.id));setSelectedId(remaining[0]?.id??null)
    }catch(reason){setError(reason instanceof Error?reason.message:'Could not delete this character.')}
    finally{setBusy(false)}
  }
  const addRelationship=async(targetId:string,label:string)=>{
    if(!storyId||!selected)return
    setBusy(true);setError('')
    try{const relation=await createRelationship(storyId,userId,selected.id,targetId,label);setRelationships(current=>[...current,relation])}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not link these characters.')}
    finally{setBusy(false)}
  }
  const removeRelationship=async(relationship:CharacterRelationship)=>{
    setBusy(true);setError('')
    try{await deleteRelationship(relationship.id,userId);setRelationships(current=>current.filter(item=>item.id!==relationship.id))}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not remove this relationship.')}
    finally{setBusy(false)}
  }
  const renameRelationship=async(relationship:CharacterRelationship,label:string)=>{
    setError('')
    try{const updated=await updateRelationshipLabel(relationship,label.trim()||'Connected',userId);setRelationships(current=>current.map(item=>item.id===updated.id?updated:item))}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not update this relationship.')}
  }

  if(!storyId)return <><aside className="page left-page character-roster-page character-no-story"><span className="character-empty-icon"><BookHeart size={24}/></span><div className="page-kicker">CHARACTER VAULT</div><h2>Choose a story to meet its cast.</h2><p className="muted">Each story keeps its own character roster.</p><button className="small-button" onClick={onBackToLibrary}><ChevronLeft size={14}/> Return to Library</button></aside><div className="spine" aria-hidden="true"/><section className="page right-page character-profile-page"><div className="character-welcome"><span>✦</span><h2>Every story starts with someone.</h2><p>Open a story folder to build the people who live inside it.</p></div></section></>
  return <>
    <CharacterList characters={characters} selectedId={selectedId} avatarUrls={avatarUrls} loading={loading} busy={busy} onSelect={setSelectedId} onAdd={()=>void add()}/>
    <div className="spine" aria-hidden="true"/>
    {loading?<section className="page right-page character-profile-page character-loading"><LoaderCircle size={20}/> Opening your cast…</section>:selected?<CharacterProfile key={selected.id} character={selected} characters={characters} relationships={relationships} userId={userId} busy={busy} onSave={save} onDelete={()=>void remove()} onAddRelationship={(target,label)=>void addRelationship(target,label)} onDeleteRelationship={relationship=>void removeRelationship(relationship)} onRenameRelationship={(relationship,label)=>void renameRelationship(relationship,label)} onSelectCharacter={setSelectedId}/>:<section className="page right-page character-profile-page"><div className="character-welcome"><span>✦</span><h2>Add a character to start their build.</h2><p>Profiles, visual references, and their relationships will appear here.</p><button className="small-button" onClick={()=>void add()} disabled={busy}><BookHeart size={14}/> Add Character</button></div></section>}
    {error&&<div className="character-vault-error" role="alert">{error}</div>}
  </>
}
