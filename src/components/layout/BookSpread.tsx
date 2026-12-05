import { useState } from 'react'
import { BookOpen, ChevronRight, LogOut, Moon, Sparkles, Sun, X } from 'lucide-react'
import { Library } from '../library/Library'
import { WritingStudio } from '../studio/WritingStudio'
import { CharacterVault } from '../characters/CharacterVault'
import type { SessionUser } from '../../types/database'

const sections=['Library','Writing Studio','Character Vault','Constellation Board','Settings & Themes'] as const
type Section=typeof sections[number]
const themeChoices=[{id:'starlight-purple',name:'Starlight Purple',note:'Midnight plum and amethyst',icon:Sparkles},{id:'book-parchment',name:'Book Lover Parchment',note:'Warm paper and antique gold',icon:Sun},{id:'midnight-teal',name:'Modern Midnight Teal',note:'Deep ocean and cool mint',icon:Moon}]

type Props={user:SessionUser|null;onClose:()=>void;onLogout:()=>void;onOpenStudio:(storyId:string)=>void}

export function BookSpread({user,onClose,onLogout,onOpenStudio}:Props) {
  const [section,setSection]=useState<Section>('Library')
  const [theme,setTheme]=useState(localStorage.getItem('sv-theme')||'starlight-purple')
  const [turning,setTurning]=useState(false)
  const [focusMode,setFocusMode]=useState(false)
  const [activeStoryId,setActiveStoryId]=useState<string|null>(()=>localStorage.getItem('sv-active-story'))
  const choose=(next:Section)=>{if(next===section)return;if(next!=='Writing Studio')setFocusMode(false);setTurning(true);window.setTimeout(()=>{setSection(next);setTurning(false)},180)}
  const switchTheme=(id:string)=>{setTheme(id);localStorage.setItem('sv-theme',id);document.querySelector('.app-shell')?.setAttribute('data-theme',id)}
  const localUser=user?.id==='local-demo-user'
  return <section className="workspace">
    <header className="workspace-head"><a className="wordmark" href="#" onClick={event=>event.preventDefault()}><span>✦</span> Starlight <i>&</i> Velvet</a><span className="local-pill"><span className={localUser?'local-status-dot':''}/>{localUser?'LOCAL DEMO':user?.email??'PRIVATE WORKSPACE'}</span><button className="close-book" onClick={onClose}><X size={16}/> Close book</button></header>
    <div className={`book-spread ${section==='Writing Studio'&&focusMode?'studio-focus-mode':''}`}>
      {section==='Library'?<Library userId={user?.id??'local-demo-user'} onSelectStory={storyId=>{setActiveStoryId(storyId);if(storyId)localStorage.setItem('sv-active-story',storyId);else localStorage.removeItem('sv-active-story')}} onOpenStudio={storyId=>{onOpenStudio(storyId);setActiveStoryId(storyId);choose('Writing Studio')}}/>:section==='Writing Studio'?<WritingStudio storyId={activeStoryId} userId={user?.id??'local-demo-user'} focusMode={focusMode} onFocusChange={setFocusMode} onBackToLibrary={()=>choose('Library')}/>:section==='Character Vault'?<CharacterVault storyId={activeStoryId} userId={user?.id??'local-demo-user'} onBackToLibrary={()=>choose('Library')}/>:<>
        <section className={`page left-page ${turning?'page-turning-out':'page-turning-in'}`}><div className="page-kicker">YOUR CREATIVE SPACE</div><h2>{section}</h2><div className="page-rule"/>
          {section==='Constellation Board'&&<><p className="muted">Map the moments, mysteries, and turning points in your story.</p><button className="small-button">＋ Add Plot Node</button><div className="star-map">✦　　　　 ·　　 ✧<br/>　　✧　　 ·　　　　 ✦</div></>}
          {section==='Settings & Themes'&&<><p className="muted">Choose a palette for your writing nights.</p><div className="theme-list">{themeChoices.map(({id,name,note,icon:Icon})=><button key={id} className={theme===id?'selected':''} onClick={()=>switchTheme(id)}><span className="theme-choice-icon"><Icon size={17}/></span><span><strong>{name}</strong><small>{note}</small></span><span className="theme-check">{theme===id?'✓':''}</span></button>)}</div><p className="theme-hint">Your choice is saved on this device.</p><button className="logout-button" onClick={onLogout}><LogOut size={15}/> Log Out</button></>}
        </section><div className="spine" aria-hidden="true"/><section className={`page right-page ${turning?'page-turning-out':'page-turning-in'}`}><div className="page-kicker">A LITTLE SPACE TO BEGIN</div><h2>{section==='Constellation Board'?'Every thread connects.':'Make it yours.'}</h2><p className="page-lead">{section==='Settings & Themes'?'Settle into a color palette that feels like home. Your stories will be waiting, whatever the hour.':'Your writing space is ready. Let the next sentence find its way onto the page.'}</p>{section!=='Settings & Themes'&&<button className="text-action" onClick={()=>choose('Library')}>Return to Library <ChevronRight size={15}/></button>}<div className="quote-card"><span>✦</span><p>“There is no such thing as too many stories, only too few pages.”</p><small>{user?.email??'YOUR WRITING DESK'}</small></div></section>
      </>}
      <nav className="ribbon-tabs" aria-label="Workspace sections">{sections.map((item,index)=><button key={item} className={`${section===item?'active':''} ribbon-${index}`} onClick={()=>choose(item)} title={item}><span className="ribbon-number">0{index+1}</span>{item}</button>)}</nav>
    </div><footer className="workspace-foot"><span><BookOpen size={13}/> A PRIVATE PLACE FOR YOUR STORIES</span><span>✦</span><span>{localUser?'SAVED ON THIS DEVICE':'YOUR PAGES ARE WAITING'}</span></footer>
  </section>
}
