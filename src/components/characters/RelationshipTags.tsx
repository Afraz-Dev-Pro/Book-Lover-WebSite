import { useMemo, useState } from 'react'
import { ArrowRight, Link2, Plus, Trash2, UserRound } from 'lucide-react'
import type { Character, CharacterRelationship } from '../../types/database'

type Props={character:Character;characters:Character[];relationships:CharacterRelationship[];busy:boolean;onCreate:(targetId:string,label:string)=>void;onDelete:(relationship:CharacterRelationship)=>void;onRename:(relationship:CharacterRelationship,label:string)=>void;onSelect:(characterId:string)=>void}

export function RelationshipTags({character,characters,relationships,busy,onCreate,onDelete,onRename,onSelect}:Props){
  const [targetId,setTargetId]=useState('')
  const [label,setLabel]=useState('')
  const [labels,setLabels]=useState<Record<string,string>>({})
  const linked=useMemo(()=>relationships.filter(item=>item.source_character_id===character.id||item.target_character_id===character.id),[relationships,character.id])
  const otherCharacters=characters.filter(item=>item.id!==character.id)
  const add=()=>{if(!targetId)return;onCreate(targetId,label);setTargetId('');setLabel('')}
  return <section className="relationship-section">
    <div className="profile-section-heading"><span className="section-index">05</span><div><h3>Relationship Tags</h3><p>Show how this character connects to the cast.</p></div><Link2 size={16}/></div>
    {linked.length===0?<p className="relationship-empty">No links yet. Connect this character to someone in the story.</p>:<div className="relationship-list">{linked.map(item=>{
      const linkedId=item.source_character_id===character.id?item.target_character_id:item.source_character_id
      const linkedCharacter=characters.find(person=>person.id===linkedId)
      if(!linkedCharacter)return null
      const currentLabel=labels[item.id]??item.relationship_label
      return <div key={item.id} className="relationship-row"><button className="relationship-person" onClick={()=>onSelect(linkedCharacter.id)}><UserRound size={13}/><span>{linkedCharacter.name}</span><ArrowRight size={12}/></button><input aria-label={`Relationship with ${linkedCharacter.name}`} value={currentLabel} onChange={event=>setLabels(current=>({...current,[item.id]:event.target.value}))} onBlur={()=>{if(currentLabel!==item.relationship_label)onRename(item,currentLabel)}}/><button className="relationship-remove" onClick={()=>onDelete(item)} disabled={busy} aria-label={`Remove relationship with ${linkedCharacter.name}`}><Trash2 size={12}/></button></div>
    })}</div>}
    <div className="relationship-add"><select value={targetId} onChange={event=>setTargetId(event.target.value)} aria-label="Choose a character to link"><option value="">Choose a character…</option>{otherCharacters.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select><input value={label} onChange={event=>setLabel(event.target.value)} placeholder="e.g. Rivals, Siblings" aria-label="Relationship label"/><button onClick={add} disabled={!targetId||busy} aria-label="Add relationship"><Plus size={14}/></button></div>
  </section>
}
