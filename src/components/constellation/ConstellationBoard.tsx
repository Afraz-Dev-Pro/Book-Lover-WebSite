import { useEffect, useRef, useState } from 'react'
import { Background, BackgroundVariant, Controls, MarkerType, MiniMap, Panel, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState, useReactFlow } from '@xyflow/react'
import type { Connection, Edge, Node, ReactFlowInstance, XYPosition } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { BookOpen, ChevronDown, Filter, LocateFixed, Map, Plus, Sparkles, Trash2, X } from 'lucide-react'
import { createPlotConnection, createPlotPoint, deletePlotConnection, deletePlotPoint, loadPlotBoard, savePlotConnection, savePlotPoint } from '../../lib/plot'
import { listChapters } from '../../lib/writing'
import type { Chapter, PlotConnection, PlotPoint, PlotThread } from '../../types/database'
import { PlotNode, threadColors, threadNames } from './PlotNode'
import type { PlotFlowNode } from './PlotNode'

const threadKeys:PlotThread[]=['main','romance','mystery','character']
type FlowEdge=Edge<{record:PlotConnection}>
const nodeTypes={plot:PlotNode}
const toFlowNode=(point:PlotPoint,onJump:(chapterId:string)=>void):PlotFlowNode=>({id:point.id,type:'plot',position:{x:point.pos_x,y:point.pos_y},data:{point,onJump}})
const toFlowEdge=(record:PlotConnection):FlowEdge=>({id:record.id,source:record.source_node_id,target:record.target_node_id,type:'default',data:{record},label:record.label||undefined,labelStyle:{fill:'var(--ink)',fontSize:9},labelBgStyle:{fill:'var(--surface-raised)',fillOpacity:.92},labelBgPadding:[5,3],labelBgBorderRadius:4,style:{stroke:threadColors[record.thread_color],strokeWidth:2,filter:`drop-shadow(0 0 4px ${threadColors[record.thread_color]})`},markerEnd:{type:MarkerType.ArrowClosed,color:threadColors[record.thread_color]},interactionWidth:18,className:'constellation-edge'})

type Props={storyId:string|null;userId:string;onBackToLibrary:()=>void;onJumpToChapter:(chapterId:string)=>void}

export function ConstellationBoard({storyId,userId,onBackToLibrary,onJumpToChapter}:Props){
  if(!storyId)return <div className="constellation-empty"><div><Sparkles size={26}/><h2>Choose a story to map its stars.</h2><p>Each story has its own plot constellation.</p><button onClick={onBackToLibrary}><BookOpen size={14}/> Return to Library</button></div></div>
  return <ReactFlowProvider><BoardCanvas storyId={storyId} userId={userId} onJumpToChapter={onJumpToChapter}/></ReactFlowProvider>
}

function BoardCanvas({storyId,userId,onJumpToChapter}:{storyId:string;userId:string;onJumpToChapter:(chapterId:string)=>void}){
  const [nodes,setNodes,onNodesChange]=useNodesState<PlotFlowNode>([])
  const [edges,setEdges,onEdgesChange]=useEdgesState<FlowEdge>([])
  const [chapters,setChapters]=useState<Chapter[]>([])
  const [selectedNodeId,setSelectedNodeId]=useState<string|null>(null)
  const [selectedEdgeId,setSelectedEdgeId]=useState<string|null>(null)
  const [visibleThreads,setVisibleThreads]=useState<PlotThread[]>(threadKeys)
  const [activeThread,setActiveThread]=useState<PlotThread>('main')
  const [showMiniMap,setShowMiniMap]=useState(true)
  const [loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const canvasRef=useRef<HTMLDivElement>(null)
  const flowRef=useRef<ReactFlowInstance<PlotFlowNode,FlowEdge>|null>(null)
  const currentNodesRef=useRef(nodes);currentNodesRef.current=nodes
  const currentEdgesRef=useRef(edges);currentEdgesRef.current=edges

  useEffect(()=>{
    let active=true
    setLoading(true);setError('');setSelectedNodeId(null);setSelectedEdgeId(null)
    void Promise.all([loadPlotBoard(storyId,userId),listChapters(storyId,userId)]).then(([board,chapterRows])=>{
      if(!active)return
      setNodes(board.nodes.map(point=>toFlowNode(point,onJumpToChapter)))
      setEdges(board.edges.map(toFlowEdge));setChapters(chapterRows)
    }).catch(reason=>{if(active)setError(reason instanceof Error?reason.message:'Could not open the constellation board.')}).finally(()=>{if(active)setLoading(false)})
    return()=>{active=false}
  },[storyId,userId,onJumpToChapter,setNodes,setEdges])

  const addNode=async(position:XYPosition)=>{
    setBusy(true);setError('')
    try{const point=await createPlotPoint(storyId,userId,position.x,position.y,activeThread);setNodes(current=>[...current,toFlowNode(point,onJumpToChapter)]);setSelectedNodeId(point.id);setSelectedEdgeId(null)}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not add a plot point.')}
    finally{setBusy(false)}
  }
  const addEdge=async(connection:Connection)=>{
    if(!connection.source||!connection.target||connection.source===connection.target)return
    setError('')
    try{const record=await createPlotConnection(storyId,userId,connection.source,connection.target,activeThread);setEdges(current=>[...current,toFlowEdge(record)]);setSelectedEdgeId(record.id);setSelectedNodeId(null)}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not connect those plot points.')}
  }
  const savePoint=async(point:PlotPoint)=>{
    const previous=currentNodesRef.current.find(node=>node.id===point.id)
    try{
      const saved=await savePlotPoint(point,userId)
      setNodes(current=>current.map(node=>node.id===saved.id?{...node,position:{x:saved.pos_x,y:saved.pos_y},data:{...node.data,point:saved}}:node))
    }catch(reason){if(previous)setNodes(current=>current.map(node=>node.id===previous.id?previous:node));setError(reason instanceof Error?reason.message:'Could not save this plot point.')}
  }
  const deleteNode=async(nodeId:string)=>{
    if(!window.confirm('Delete this plot point and its connections?'))return
    setError('')
    try{await deletePlotPoint(nodeId,userId);setNodes(current=>current.filter(node=>node.id!==nodeId));setEdges(current=>current.filter(edge=>edge.source!==nodeId&&edge.target!==nodeId));setSelectedNodeId(null)}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not delete this plot point.')}
  }
  const saveEdge=async(record:PlotConnection)=>{
    const previous=currentEdgesRef.current.find(edge=>edge.id===record.id)
    try{const saved=await savePlotConnection(record,userId);setEdges(current=>current.map(edge=>edge.id===saved.id?toFlowEdge(saved):edge))}
    catch(reason){if(previous)setEdges(current=>current.map(edge=>edge.id===previous.id?previous:edge));setError(reason instanceof Error?reason.message:'Could not update this connection.')}
  }
  const deleteEdge=async(edgeId:string)=>{
    setError('')
    try{await deletePlotConnection(edgeId,userId);setEdges(current=>current.filter(edge=>edge.id!==edgeId));setSelectedEdgeId(null)}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not remove this connection.')}
  }
  const persistPosition=async(node:Node<PlotFlowNode['data']>)=>{
    const flowNode=currentNodesRef.current.find(item=>item.id===node.id)
    if(!flowNode)return
    const point={...flowNode.data.point,pos_x:node.position.x,pos_y:node.position.y}
    try{const saved=await savePlotPoint(point,userId);setNodes(current=>current.map(item=>item.id===saved.id?{...item,position:{x:saved.pos_x,y:saved.pos_y},data:{...item.data,point:saved}}:item))}
    catch(reason){setError(reason instanceof Error?reason.message:'Could not save the plot point position.')}
  }

  const selectedNode=nodes.find(node=>node.id===selectedNodeId)?.data.point??null
  const selectedEdge=edges.find(edge=>edge.id===selectedEdgeId)?.data?.record??null
  const visibleNodes=nodes.filter(node=>visibleThreads.includes(node.data.point.thread_color))
  const visibleIds=new Set(visibleNodes.map(node=>node.id))
  const visibleEdges=edges.filter(edge=>visibleThreads.includes(edge.data?.record.thread_color??'main')&&visibleIds.has(edge.source)&&visibleIds.has(edge.target))
  const threadFilterChange=(thread:PlotThread)=>setVisibleThreads(current=>current.includes(thread)?current.filter(item=>item!==thread):[...current,thread])

  return <div className="constellation-board" ref={canvasRef}>
    <div className="constellation-topline"><div><span>STORY CONSTELLATION</span><strong>Drag the threads. Find the story.</strong></div><span className="constellation-map-mark">✧ &nbsp; ✦ &nbsp; ✧</span></div>
    {!loading&&!error&&nodes.length===0&&<div className="constellation-empty-hint"><Sparkles size={20}/><strong>Your map is waiting for its first star.</strong><span>Add a plot node to begin connecting your story.</span></div>}
    {loading&&<div className="constellation-loading">Tracing your story map…</div>}
    {error&&<div className="constellation-error" role="alert">{error}</div>}
    <ReactFlow nodes={visibleNodes} edges={visibleEdges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={connection=>void addEdge(connection)} onInit={instance=>{flowRef.current=instance}} onNodeDragStop={(_event,node)=>void persistPosition(node)} onNodeClick={(_event,node)=>{setSelectedNodeId(node.id);setSelectedEdgeId(null)}} onEdgeClick={(_event,edge)=>{setSelectedEdgeId(edge.id);setSelectedNodeId(null)}} onPaneClick={()=>{setSelectedNodeId(null);setSelectedEdgeId(null)}} fitView fitViewOptions={{padding:.22}} minZoom={.18} maxZoom={2} deleteKeyCode={null} nodesConnectable={!busy} nodesDraggable={!busy} proOptions={{hideAttribution:true}}>
      <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="var(--plot-grid)" bgColor="var(--surface-page)"/>
      <BoardControls containerRef={canvasRef} onAdd={position=>void addNode(position)} visibleThreads={visibleThreads} onToggleThread={threadFilterChange} activeThread={activeThread} onActiveThread={setActiveThread} showMiniMap={showMiniMap} onToggleMiniMap={()=>setShowMiniMap(value=>!value)}/>
      {showMiniMap&&<MiniMap pannable zoomable nodeColor={node=>{const data=node.data as PlotNodeDataSafe;return threadColors[data.point?.thread_color??'main']}} maskColor="rgba(35,24,48,.12)" className="constellation-minimap"/>}
      <Controls showInteractive={false} position="bottom-left"/>
    </ReactFlow>
    {selectedNode&&<PointInspector key={selectedNode.id} point={selectedNode} chapters={chapters} onSave={savePoint} onDelete={()=>void deleteNode(selectedNode.id)} onJump={onJumpToChapter} onClose={()=>setSelectedNodeId(null)}/>}
    {selectedEdge&&<EdgeInspector key={selectedEdge.id} edge={selectedEdge} onSave={saveEdge} onDelete={()=>void deleteEdge(selectedEdge.id)} onClose={()=>setSelectedEdgeId(null)}/>}
    {busy&&<div className="constellation-busy">Saving…</div>}
  </div>
}

type PlotNodeDataSafe={point:PlotPoint}

function BoardControls({containerRef,onAdd,visibleThreads,onToggleThread,activeThread,onActiveThread,showMiniMap,onToggleMiniMap}:{containerRef:React.RefObject<HTMLDivElement|null>;onAdd:(position:XYPosition)=>void;visibleThreads:PlotThread[];onToggleThread:(thread:PlotThread)=>void;activeThread:PlotThread;onActiveThread:(thread:PlotThread)=>void;showMiniMap:boolean;onToggleMiniMap:()=>void}){
  const {fitView,screenToFlowPosition}=useReactFlow<PlotFlowNode,FlowEdge>()
  const [filterOpen,setFilterOpen]=useState(false)
  const add=()=>{
    const rect=containerRef.current?.getBoundingClientRect()
    if(!rect)return
    onAdd(screenToFlowPosition({x:rect.left+rect.width*.43,y:rect.top+rect.height*.53}))
  }
  return <>
    <Panel position="top-left" className="plot-toolbar-left"><button className="plot-add-button" onClick={add}><Plus size={15}/> Add Plot Node</button><label className="plot-thread-picker">New thread<select value={activeThread} onChange={event=>onActiveThread(event.target.value as PlotThread)}>{threadKeys.map(thread=><option key={thread} value={thread}>{threadNames[thread]}</option>)}</select></label></Panel>
    <Panel position="top-right" className="plot-toolbar-right"><button onClick={()=>void fitView({duration:450,padding:.2})}><LocateFixed size={14}/> Fit View</button><div className="thread-filter-wrap"><button onClick={()=>setFilterOpen(value=>!value)} aria-expanded={filterOpen}><Filter size={13}/> Threads <ChevronDown size={11}/></button>{filterOpen&&<div className="thread-filter-popover">{threadKeys.map(thread=><label key={thread}><input type="checkbox" checked={visibleThreads.includes(thread)} onChange={()=>onToggleThread(thread)}/><i style={{background:threadColors[thread]}}/><span>{threadNames[thread]}</span></label>)}</div>}</div><button onClick={onToggleMiniMap}><Map size={14}/>{showMiniMap?'Hide Map':'Mini Map'}</button></Panel>
  </>
}

function PointInspector({point,chapters,onSave,onDelete,onJump,onClose}:{point:PlotPoint;chapters:Chapter[];onSave:(point:PlotPoint)=>Promise<void>;onDelete:()=>void;onJump:(chapterId:string)=>void;onClose:()=>void}){
  const [draft,setDraft]=useState(point)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState('')
  const dirty=useRef(false)
  const saveRef=useRef(onSave);saveRef.current=onSave
  useEffect(()=>{if(!dirty.current)return;const timer=setTimeout(async()=>{dirty.current=false;setSaving(true);setError('');try{await saveRef.current(draft)}catch(reason){setError(reason instanceof Error?reason.message:'Could not save plot point.')}finally{setSaving(false)}},650);return()=>clearTimeout(timer)},[draft])
  const update=<K extends keyof PlotPoint>(field:K,value:PlotPoint[K])=>{dirty.current=true;setDraft(current=>({...current,[field]:value}))}
  return <aside className="plot-inspector"><header><div><span>NODE INSPECTOR</span><h3>Edit plot point</h3></div><button onClick={onClose} aria-label="Close node inspector"><X size={15}/></button></header>
    <label>Title<input value={draft.title} onChange={event=>update('title',event.target.value)} placeholder="Plot point title"/></label><label>Summary<textarea rows={3} value={draft.description} onChange={event=>update('description',event.target.value)} placeholder="What happens here?"/></label>
    <label>Thread<select value={draft.thread_color} onChange={event=>update('thread_color',event.target.value as PlotThread)}>{threadKeys.map(thread=><option key={thread} value={thread}>{threadNames[thread]}</option>)}</select></label>
    <label>Linked chapter<select value={draft.linked_chapter_id??''} onChange={event=>update('linked_chapter_id',event.target.value||null)}><option value="">No chapter linked</option>{chapters.map(chapter=><option key={chapter.id} value={chapter.id}>{chapter.title}</option>)}</select></label>
    {draft.linked_chapter_id&&<button className="plot-jump-inspector" onClick={()=>onJump(draft.linked_chapter_id!)}><BookOpen size={13}/> Jump to Chapter →</button>}
    <div className="plot-inspector-footer"><span>{error|| (saving?'Saving…':'Saved ✦')}</span><button onClick={onDelete}><Trash2 size={13}/> Delete node</button></div>
  </aside>
}

function EdgeInspector({edge,onSave,onDelete,onClose}:{edge:PlotConnection;onSave:(edge:PlotConnection)=>Promise<void>;onDelete:()=>void;onClose:()=>void}){
  const [label,setLabel]=useState(edge.label)
  const [thread,setThread]=useState(edge.thread_color)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState('')
  const saveRef=useRef(onSave);saveRef.current=onSave
  useEffect(()=>{const timer=setTimeout(async()=>{if(label===edge.label&&thread===edge.thread_color)return;setSaving(true);setError('');try{await saveRef.current({...edge,label,thread_color:thread})}catch(reason){setError(reason instanceof Error?reason.message:'Could not save connection.')}finally{setSaving(false)}},500);return()=>clearTimeout(timer)},[label,thread,edge])
  return <aside className="plot-inspector edge-inspector"><header><div><span>THREAD INSPECTOR</span><h3>Cause &amp; effect</h3></div><button onClick={onClose} aria-label="Close edge inspector"><X size={15}/></button></header><label>Connector label<input value={label} onChange={event=>setLabel(event.target.value)} placeholder="e.g. Triggers ambush"/></label><label>Thread<select value={thread} onChange={event=>setThread(event.target.value as PlotThread)}>{threadKeys.map(item=><option key={item} value={item}>{threadNames[item]}</option>)}</select></label><div className="plot-inspector-footer"><span>{error||(saving?'Saving…':'Saved ✦')}</span><button onClick={onDelete}><Trash2 size={13}/> Remove link</button></div></aside>
}
