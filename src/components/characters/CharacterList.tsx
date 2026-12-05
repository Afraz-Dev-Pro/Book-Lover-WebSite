import { useMemo, useState } from 'react'
import { Plus, Search, UsersRound } from 'lucide-react'
import type { Character } from '../../types/database'

type Props={characters:Character[];selectedId:string|null;avatarUrls:Record<string,string>;loading:boolean;busy:boolean;onSelect:(id:string)=>void;onAdd:()=>void}

export function CharacterList({characters,selectedId,avatarUrls,loading,busy,onSelect,onAdd}:Props){
  const [search,setSearch]=useState('')
  const [role,setRole]=useState('All roles')
  const roles=['Protagonist','Antagonist','Supporting','Side']
  const filtered=useMemo(()=>characters.filter(character=>`${character.name} ${character.role} ${character.age}`.toLowerCase().includes(search.trim().toLowerCase())&&(role==='All roles'||character.role===role)),[characters,search,role])
  return <aside className="page left-page character-roster-page">
    <div className="page-kicker">YOUR STORY CAST</div><div className="character-roster-title"><h2>Characters</h2><span>{characters.length}</span></div>
    <label className="character-search"><Search size={14}/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Find a character" aria-label="Search characters"/></label>
    <div className="character-role-filters"><button className={role==='All roles'?'active':''} onClick={()=>setRole('All roles')}>All roles</button>{roles.map(item=><button key={item} className={role===item?'active':''} onClick={()=>setRole(item)}>{item}</button>)}</div>
    <div className="character-roster-list" aria-live="polite">{loading?<p className="character-empty">Gathering your cast…</p>:filtered.length===0?<div className="character-empty"><UsersRound size={22}/><p>{characters.length?'No characters match.':'Your story is ready for its first character.'}</p></div>:filtered.map(character=><button key={character.id} className={`character-card ${selectedId===character.id?'active':''}`} onClick={()=>onSelect(character.id)} aria-pressed={selectedId===character.id}>
      {avatarUrls[character.id]?<img src={avatarUrls[character.id]} alt=""/>:<span className="character-avatar-fallback">{character.name.trim().slice(0,1).toLocaleUpperCase()||'✦'}</span>}
      <span className="character-card-copy"><strong>{character.name||'New Character'}</strong><small className={`role-badge role-${character.role.toLowerCase()}`}>{character.role}</small></span><span className="character-card-chevron">›</span>
    </button>)}</div>
    <button className="add-character-button" onClick={onAdd} disabled={busy}><Plus size={16}/> Add Character</button>
  </aside>
}
