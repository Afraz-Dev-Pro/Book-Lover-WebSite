import { useEffect, useState } from 'react'
import { readWordsToday } from '../../lib/extras'

export function WordGoalBar({userId,goal}:{userId:string;goal:number}){
  const [words,setWords]=useState(()=>readWordsToday(userId))
  useEffect(()=>{setWords(readWordsToday(userId));const refresh=()=>setWords(readWordsToday(userId));const update=(event:Event)=>setWords((event as CustomEvent<number>).detail);window.addEventListener('storage',refresh);window.addEventListener('sv-daily-words',update);return()=>{window.removeEventListener('storage',refresh);window.removeEventListener('sv-daily-words',update)}},[userId])
  const percent=goal>0?Math.min(100,Math.round(words/goal*100)):100
  return <div className="word-goal" title={`${words.toLocaleString()} of ${goal.toLocaleString()} words today`}><div className="word-goal-copy"><span>Today</span><strong>{words.toLocaleString()} / {goal.toLocaleString()}</strong></div><div className="word-goal-track"><span style={{width:`${percent}%`}}/></div></div>
}
