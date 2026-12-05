import type { CSSProperties } from 'react'
import { Handle, Position } from '@xyflow/react'
import type { Node, NodeProps } from '@xyflow/react'
import { ArrowUpRight } from 'lucide-react'
import type { PlotPoint } from '../../types/database'

export type PlotNodeData={point:PlotPoint;onJump:(chapterId:string)=>void}
export type PlotFlowNode=Node<PlotNodeData,'plot'>
export const threadColors:Record<PlotPoint['thread_color'],string>={main:'var(--thread-main)',romance:'var(--thread-romance)',mystery:'var(--thread-mystery)',character:'var(--thread-character)'}
export const threadNames:Record<PlotPoint['thread_color'],string>={main:'Main Plot',romance:'Romance / Subplot',mystery:'Mystery / Twist',character:'Character Arc'}

export function PlotNode({data,selected}:NodeProps<PlotFlowNode>){
  const {point,onJump}=data
  return <div className={`plot-node ${selected?'selected':''}`} style={{'--thread-color':threadColors[point.thread_color]} as CSSProperties}>
    <Handle type="target" position={Position.Left} className="plot-handle"/>
    <div className="plot-node-heading"><span className="plot-star">✦</span><span className="plot-thread-label">{threadNames[point.thread_color]}</span><span className="plot-node-glow"/></div>
    <h3>{point.title||'New Plot Point'}</h3><p>{point.description||'A moment waiting to unfold.'}</p>
    {point.linked_chapter_id&&<button className="plot-jump-button" onClick={event=>{event.stopPropagation();onJump(point.linked_chapter_id!)}}>Jump to Chapter <ArrowUpRight size={12}/></button>}
    <Handle type="source" position={Position.Right} className="plot-handle"/>
  </div>
}
