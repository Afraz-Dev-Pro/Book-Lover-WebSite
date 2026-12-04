import { useState } from 'react'
import { BookOpen, ChevronRight, Moon, Sparkles, Sun, X } from 'lucide-react'

const sections=['Library','Writing Studio','Character Vault','Constellation Board','Settings & Themes'] as const
type Section=typeof sections[number]
const themeChoices=[{id:'starlight-purple',name:'Starlight Purple',note:'Midnight plum and amethyst',icon:Sparkles},{id:'book-parchment',name:'Book Lover Parchment',note:'Warm paper and antique gold',icon:Sun},{id:'midnight-teal',name:'Modern Midnight Teal',note:'Deep ocean and cool mint',icon:Moon}]

export function BookSpread({onClose}:{onClose:()=>void}) {
  const [section,setSection]=useState<Section>('Library')
  const [theme,setTheme]=useState(localStorage.getItem('sv-theme')||'starlight-purple')
  const [turning,setTurning]=useState(false)
  const choose=(next:Section)=>{if(next===section)return;setTurning(true);window.setTimeout(()=>{setSection(next);setTurning(false)},180)}
  const switchTheme=(id:string)=>{setTheme(id);localStorage.setItem('sv-theme',id);document.querySelector('.app-shell')?.setAttribute('data-theme',id)}
  return <section className="workspace">
    <header className="workspace-head"><a className="wordmark" href="#" onClick={e=>e.preventDefault()}><span>✦</span> Starlight <i>&</i> Velvet</a><span className="local-pill"><span/> PRIVATE WORKSPACE</span><button className="close-book" onClick={onClose}><X size={16}/> Close book</button></header>
    <div className="book-spread"><div className={`page left-page ${turning?'page-turning-out':'page-turning-in'}`}><div className="page-kicker">YOUR CREATIVE SPACE</div><h2>{section}</h2><div className="page-rule"/>
      {section==='Library'&&<><p className="muted">A home for every world you’re creating.</p><div className="empty-card"><div className="empty-icon">✧</div><strong>Your library is waiting</strong><p>Create a story folder to start building your next world.</p><button className="small-button">＋ New Story Folder</button></div></>}
      {section==='Writing Studio'&&<><p className="muted">Choose a chapter, then let the words flow.</p><div className="chapter-item active">Chapter One <span>0 words</span></div><button className="small-button">＋ New Chapter</button><textarea className="draft-input" placeholder="Once upon a time..." aria-label="Story draft"/></>}
      {section==='Character Vault'&&<><p className="muted">Keep your characters close as your story unfolds.</p><button className="small-button">＋ Add Character</button><div className="empty-card compact">Character profiles will live here.</div></>}
      {section==='Constellation Board'&&<><p className="muted">Map the moments, mysteries, and turning points in your story.</p><button className="small-button">＋ Add Plot Node</button><div className="star-map">✦　　　　 ·　　 ✧<br/>　　✧　　 ·　　　　 ✦</div></>}
      {section==='Settings & Themes'&&<><p className="muted">Choose a palette for your writing nights.</p><div className="theme-list">{themeChoices.map(({id,name,note,icon:Icon})=><button key={id} className={theme===id?'selected':''} onClick={()=>switchTheme(id)}><span className="theme-choice-icon"><Icon size={17}/></span><span><strong>{name}</strong><small>{note}</small></span><span className="theme-check">{theme===id?'✓':''}</span></button>)}</div><p className="theme-hint">Your choice is saved on this device.</p></>}
    </div><div className="spine" aria-hidden="true"/><section className="page right-page"><div className="page-kicker">A LITTLE SPACE TO BEGIN</div><h2>{section==='Library'?'A new story begins.':section==='Writing Studio'?'The page is yours.':section==='Character Vault'?'Meet your cast.':section==='Constellation Board'?'Every thread connects.':'Make it yours.'}</h2><p className="page-lead">{section==='Library'?'Every great book begins with a single idea. Gather your stories here, and let them grow into something extraordinary.':section==='Settings & Themes'?'Settle into a color palette that feels like home. Your stories will be waiting, whatever the hour.':'Your writing space is ready. Let the next sentence find its way onto the page.'}</p><button className="text-action" onClick={()=>choose('Writing Studio')}>Open in Writing Studio <ChevronRight size={15}/></button><div className="quote-card"><span>✦</span><p>“There is no such thing as too many stories, only too few pages.”</p><small>YOUR WRITING DESK</small></div></section>
      <nav className="ribbon-tabs" aria-label="Workspace sections">{sections.map((item,i)=><button key={item} className={`${section===item?'active':''} ribbon-${i}`} onClick={()=>choose(item)} title={item}><span className="ribbon-number">0{i+1}</span>{item}</button>)}</nav>
    </div><footer className="workspace-foot"><span><BookOpen size={13}/> A PRIVATE PLACE FOR YOUR STORIES</span><span>✦</span><span>YOUR PAGES ARE WAITING</span></footer>
  </section>
}
