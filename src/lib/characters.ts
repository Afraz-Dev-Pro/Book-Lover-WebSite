import { resolveStoryCover, supabase } from './supabase'
import type { Character, CharacterRelationship, CharacterRole } from '../types/database'

const CHARACTERS_KEY='sv-demo-characters'
const RELATIONSHIPS_KEY='sv-demo-character-relationships'
const isDemoUser=(userId:string)=>!supabase||userId==='local-demo-user'

function readList<T>(key:string):T[]{try{const value:unknown=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value as T[]:[]}catch{return[]}}
function writeList<T>(key:string,items:T[]){localStorage.setItem(key,JSON.stringify(items))}

export async function listCharacters(storyId:string,userId:string):Promise<Character[]>{
  if(isDemoUser(userId))return readList<Character>(CHARACTERS_KEY).filter(character=>character.story_id===storyId&&character.user_id===userId).sort((a,b)=>a.name.localeCompare(b.name))
  const {data,error}=await supabase!.from('characters').select('*').eq('story_id',storyId).eq('user_id',userId).order('created_at',{ascending:true})
  if(error)throw error
  return (data??[]) as Character[]
}

export async function createCharacter(storyId:string,userId:string):Promise<Character>{
  const character:Character={id:crypto.randomUUID(),story_id:storyId,user_id:userId,name:'New Character',age:'',role:'Supporting',height:'',hair:'',eyes:'',scars:'',signature_style:'',appearance:'',personality:'',traits:[],motivation:'',flaw:'',fears:'',arc:'',avatar_url:null,vision_board_urls:[],created_at:new Date().toISOString()}
  if(isDemoUser(userId)){writeList(CHARACTERS_KEY,[...readList<Character>(CHARACTERS_KEY),character]);return character}
  const {data,error}=await supabase!.from('characters').insert(character).select('*').single()
  if(error)throw error
  return data as Character
}

export async function saveCharacter(character:Character,userId:string):Promise<Character>{
  if(isDemoUser(userId)){
    const items=readList<Character>(CHARACTERS_KEY),index=items.findIndex(item=>item.id===character.id&&item.user_id===userId)
    if(index<0)items.push(character);else items[index]=character
    writeList(CHARACTERS_KEY,items);return character
  }
  const {data,error}=await supabase!.from('characters').upsert(character).select('*').single()
  if(error)throw error
  return data as Character
}

export async function deleteCharacter(characterId:string,userId:string):Promise<void>{
  if(isDemoUser(userId)){
    writeList(CHARACTERS_KEY,readList<Character>(CHARACTERS_KEY).filter(character=>character.id!==characterId||character.user_id!==userId))
    writeList(RELATIONSHIPS_KEY,readList<CharacterRelationship>(RELATIONSHIPS_KEY).filter(item=>item.user_id!==userId||item.source_character_id!==characterId&&item.target_character_id!==characterId))
    return
  }
  const {error}=await supabase!.from('characters').delete().eq('id',characterId).eq('user_id',userId)
  if(error)throw error
}

export async function listRelationships(storyId:string,userId:string):Promise<CharacterRelationship[]>{
  if(isDemoUser(userId))return readList<CharacterRelationship>(RELATIONSHIPS_KEY).filter(item=>item.story_id===storyId&&item.user_id===userId)
  const {data,error}=await supabase!.from('character_relationships').select('*').eq('story_id',storyId).eq('user_id',userId)
  if(error)throw error
  return (data??[]) as CharacterRelationship[]
}

export async function createRelationship(storyId:string,userId:string,sourceId:string,targetId:string,label:string):Promise<CharacterRelationship>{
  const relationship:CharacterRelationship={id:crypto.randomUUID(),story_id:storyId,user_id:userId,source_character_id:sourceId,target_character_id:targetId,relationship_label:label.trim()||'Connected'}
  if(isDemoUser(userId)){writeList(RELATIONSHIPS_KEY,[...readList<CharacterRelationship>(RELATIONSHIPS_KEY),relationship]);return relationship}
  const {data,error}=await supabase!.from('character_relationships').insert(relationship).select('*').single()
  if(error)throw error
  return data as CharacterRelationship
}

export async function updateRelationshipLabel(relationship:CharacterRelationship,label:string,userId:string):Promise<CharacterRelationship>{
  const updated={...relationship,relationship_label:label}
  if(isDemoUser(userId)){writeList(RELATIONSHIPS_KEY,readList<CharacterRelationship>(RELATIONSHIPS_KEY).map(item=>item.id===relationship.id&&item.user_id===userId?updated:item));return updated}
  const {data,error}=await supabase!.from('character_relationships').update({relationship_label:label}).eq('id',relationship.id).eq('user_id',userId).select('*').single()
  if(error)throw error
  return data as CharacterRelationship
}

export async function deleteRelationship(relationshipId:string,userId:string):Promise<void>{
  if(isDemoUser(userId)){writeList(RELATIONSHIPS_KEY,readList<CharacterRelationship>(RELATIONSHIPS_KEY).filter(item=>item.id!==relationshipId||item.user_id!==userId));return}
  const {error}=await supabase!.from('character_relationships').delete().eq('id',relationshipId).eq('user_id',userId)
  if(error)throw error
}

export async function uploadCharacterImage(file:File,storyId:string,characterId:string,userId:string):Promise<{path:string;previewUrl:string}>{
  if(isDemoUser(userId)){const dataUrl=await fileAsDataUrl(file);return{path:dataUrl,previewUrl:dataUrl}}
  const name=file.name.toLowerCase().replace(/[^a-z0-9.-]+/g,'-')
  const path=`${userId}/${storyId}/characters/${characterId}/${crypto.randomUUID()}-${name}`
  const {error}=await supabase!.storage.from('story-assets').upload(path,file,{upsert:false,contentType:file.type})
  if(error)throw error
  const previewUrl=await resolveStoryCover(path)
  if(!previewUrl)throw new Error('The image upload completed, but its preview could not be created.')
  return{path,previewUrl}
}

export async function resolveCharacterImage(path:string):Promise<string|null>{return resolveStoryCover(path)}

export async function removeCharacterImage(path:string,userId:string):Promise<void>{
  if(isDemoUser(userId)||path.startsWith('data:'))return
  const {error}=await supabase!.storage.from('story-assets').remove([path])
  if(error)throw error
}

export function isCharacterRole(value:string):value is CharacterRole{return ['Protagonist','Antagonist','Supporting','Side'].includes(value)}

function fileAsDataUrl(file:File):Promise<string>{return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error('Could not read this image.'));reader.onload=()=>typeof reader.result==='string'?resolve(reader.result):reject(new Error('Could not read this image.'));reader.readAsDataURL(file)})}
