import { supabase } from './supabase'
import type { PlotConnection, PlotPoint, PlotThread } from '../types/database'

const NODES_KEY='sv-demo-plot-nodes'
const EDGES_KEY='sv-demo-plot-edges'
const isDemoUser=(userId:string)=>!supabase||userId==='local-demo-user'
function readList<T>(key:string):T[]{try{const value:unknown=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value as T[]:[]}catch{return[]}}
function writeList<T>(key:string,items:T[]){localStorage.setItem(key,JSON.stringify(items))}

export async function loadPlotBoard(storyId:string,userId:string):Promise<{nodes:PlotPoint[];edges:PlotConnection[]}>{
  if(isDemoUser(userId))return{nodes:readList<PlotPoint>(NODES_KEY).filter(node=>node.story_id===storyId&&node.user_id===userId),edges:readList<PlotConnection>(EDGES_KEY).filter(edge=>edge.story_id===storyId&&edge.user_id===userId)}
  const [nodes,edges]=await Promise.all([
    supabase!.from('plot_nodes').select('*').eq('story_id',storyId).eq('user_id',userId),
    supabase!.from('plot_edges').select('*').eq('story_id',storyId).eq('user_id',userId),
  ])
  if(nodes.error)throw nodes.error
  if(edges.error)throw edges.error
  return{nodes:(nodes.data??[]) as PlotPoint[],edges:(edges.data??[]) as PlotConnection[]}
}

export async function createPlotPoint(storyId:string,userId:string,pos_x:number,pos_y:number,thread_color:PlotThread='main'):Promise<PlotPoint>{
  const point:PlotPoint={id:crypto.randomUUID(),story_id:storyId,user_id:userId,title:'New Plot Point',description:'',thread_color,linked_chapter_id:null,pos_x,pos_y}
  if(isDemoUser(userId)){writeList(NODES_KEY,[...readList<PlotPoint>(NODES_KEY),point]);return point}
  const {data,error}=await supabase!.from('plot_nodes').insert(point).select('*').single()
  if(error)throw error
  return data as PlotPoint
}

export async function savePlotPoint(point:PlotPoint,userId:string):Promise<PlotPoint>{
  if(isDemoUser(userId)){writeList(NODES_KEY,readList<PlotPoint>(NODES_KEY).map(node=>node.id===point.id&&node.user_id===userId?point:node));return point}
  const {data,error}=await supabase!.from('plot_nodes').update({title:point.title,description:point.description,thread_color:point.thread_color,linked_chapter_id:point.linked_chapter_id,pos_x:point.pos_x,pos_y:point.pos_y}).eq('id',point.id).eq('story_id',point.story_id).eq('user_id',userId).select('*').single()
  if(error)throw error
  return data as PlotPoint
}

export async function deletePlotPoint(nodeId:string,userId:string):Promise<void>{
  if(isDemoUser(userId)){
    writeList(NODES_KEY,readList<PlotPoint>(NODES_KEY).filter(node=>node.id!==nodeId||node.user_id!==userId))
    writeList(EDGES_KEY,readList<PlotConnection>(EDGES_KEY).filter(edge=>edge.user_id!==userId||edge.source_node_id!==nodeId&&edge.target_node_id!==nodeId))
    return
  }
  const {error}=await supabase!.from('plot_nodes').delete().eq('id',nodeId).eq('user_id',userId)
  if(error)throw error
}

export async function createPlotConnection(storyId:string,userId:string,sourceId:string,targetId:string,thread:PlotThread):Promise<PlotConnection>{
  const edge:PlotConnection={id:crypto.randomUUID(),story_id:storyId,user_id:userId,source_node_id:sourceId,target_node_id:targetId,label:'',thread_color:thread}
  if(isDemoUser(userId)){writeList(EDGES_KEY,[...readList<PlotConnection>(EDGES_KEY),edge]);return edge}
  const {data,error}=await supabase!.from('plot_edges').insert(edge).select('*').single()
  if(error)throw error
  return data as PlotConnection
}

export async function savePlotConnection(edge:PlotConnection,userId:string):Promise<PlotConnection>{
  if(isDemoUser(userId)){writeList(EDGES_KEY,readList<PlotConnection>(EDGES_KEY).map(item=>item.id===edge.id&&item.user_id===userId?edge:item));return edge}
  const {data,error}=await supabase!.from('plot_edges').update({label:edge.label,thread_color:edge.thread_color}).eq('id',edge.id).eq('story_id',edge.story_id).eq('user_id',userId).select('*').single()
  if(error)throw error
  return data as PlotConnection
}

export async function deletePlotConnection(edgeId:string,userId:string):Promise<void>{
  if(isDemoUser(userId)){writeList(EDGES_KEY,readList<PlotConnection>(EDGES_KEY).filter(edge=>edge.id!==edgeId||edge.user_id!==userId));return}
  const {error}=await supabase!.from('plot_edges').delete().eq('id',edgeId).eq('user_id',userId)
  if(error)throw error
}
