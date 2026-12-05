import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { BookOpen, LogOut, Moon, Sparkles, Sun, Volume2, VolumeX, X } from 'lucide-react'
import type { SessionUser } from '../../types/database'
import { loadPreferences, savePreferences } from '../../lib/extras'
import type { UserPreferences } from '../../lib/extras'
import { playPaperRustle } from '../../lib/sound'
import { ShootingStarScratchpad } from '../extras/ShootingStarScratchpad'

const Library=lazy(()=>import('../library/Library').then(module=>({default:module.Library})))
const WritingStudio=lazy(()=>import('../studio/WritingStudio').then(module=>({default:module.WritingStudio})))
const CharacterVault=lazy(()=>import('../characters/CharacterVault').then(module=>({default:module.CharacterVault})))
const ConstellationBoard=lazy(()=>import('../constellation/ConstellationBoard').then(module=>({default:module.ConstellationBoard})))

const sections=['Library','Writing Studio','Character Vault','Constellation Board','Settings & Themes'] as const
type Section=typeof sections[number]
const themeChoices:{id:UserPreferences['theme'];name:string;note:string;icon:typeof Sparkles}[]=[{id:'starlight-purple',name:'Starlight Purple',note:'Midnight plum and amethyst',icon:Sparkles},{id:'book-parchment',name:'Book Lover Parchment',note:'Warm paper and antique gold',icon:Sun},{id:'midnight-teal',name:'Modern Midnight Teal',note:'Deep ocean and cool mint',icon:Moon}]

type Props={user:SessionUser|null;onClose:()=>void;onLogout:()=>void;onOpenStudio:(storyId:string)=>void}

export function BookSpread({user,onClose,onLogout,onOpenStudio}:Props) {
  const [section,setSection]=useState<Section>('Library')
  const [theme,setTheme]=useState(localStorage.getItem('sv-theme')||'starlight-purple')
  const [turning,setTurning]=useState(false)
  const [focusMode,setFocusMode]=useState(false)
  const [activeStoryId,setActiveStoryId]=useState<string|null>(()=>localStorage.getItem('sv-active-story'))
  const [preferences,setPreferences]=useState<UserPreferences>({user_id:user?.id??'local-demo-user',theme:'starlight-purple',daily_word_goal:500,sound_enabled:true})
  const [mobilePage,setMobilePage]=useState<'left'|'right'>('left')
  useEffect(()=>{let active=true;void loadPreferences(user?.id??'local-demo-user').then(value=>{if(!active)return;setPreferences(value);setTheme(value.theme);localStorage.setItem('sv-sound-enabled',String(value.sound_enabled));document.querySelector('.app-shell')?.setAttribute('data-theme',value.theme)}).catch(()=>undefined);return()=>{active=false}},[user?.id])
  const choose=(next:Section)=>{if(next===section)return;if(next!=='Writing Studio')setFocusMode(false);setMobilePage('left');playPaperRustle(.7);setTurning(true);window.setTimeout(()=>{setSection(next);setTurning(false)},180)}
  const savePreference=(next:UserPreferences)=>{setPreferences(next);void savePreferences(next).catch(()=>undefined)}
  const switchTheme=(id:UserPreferences['theme'])=>{setTheme(id);localStorage.setItem('sv-theme',id);document.querySelector('.app-shell')?.setAttribute('data-theme',id);savePreference({...preferences,theme:id})}
  const swipe=useRef({x:0,y:0,valid:false})
  const localUser=user?.id==='local-demo-user'
  return <section className="workspace">
    <header className="workspace-head"><a className="wordmark" href="#" onClick={event=>event.preventDefault()}><span>✦</span> Starlight <i>&</i> Velvet</a><span className="local-pill"><span className={localUser?'local-status-dot':''}/>{localUser?'LOCAL DEMO':user?.email??'PRIVATE WORKSPACE'}</span><button className="close-book" onClick={()=>{playPaperRustle(.7);onClose()}}><X size={16}/> Close book</button></header>
    <div className={`book-spread ${section==='Writing Studio'&&focusMode?'studio-focus-mode':''} ${mobilePage==='right'?'mobile-right-page':''}`} onTouchStart={event=>{const target=event.target as HTMLElement;const interactive=target.closest('button,a,input,textarea,select,[contenteditable="true"],.react-flow,.chapter-list');swipe.current.valid=!interactive;swipe.current.x=event.touches[0]?.clientX??0;swipe.current.y=event.touches[0]?.clientY??0}} onTouchEnd={event=>{const dx=(event.changedTouches[0]?.clientX??0)-swipe.current.x,dy=(event.changedTouches[0]?.clientY??0)-swipe.current.y;if(swipe.current.valid&&Math.abs(dx)>85&&Math.abs(dx)>Math.abs(dy)*1.4){if(dx<0)setMobilePage('right');else setMobilePage('left')}swipe.current.valid=false}}>
      <Suspense fallback={<div className="phase-loading">Opening your pages…</div>}>{section==='Library'?<Library userId={user?.id??'local-demo-user'} onSelectStory={storyId=>{setActiveStoryId(storyId);if(storyId)localStorage.setItem('sv-active-story',storyId);else localStorage.removeItem('sv-active-story')}} onOpenStudio={storyId=>{onOpenStudio(storyId);setActiveStoryId(storyId);choose('Writing Studio')}}/>:section==='Writing Studio'?<WritingStudio storyId={activeStoryId} userId={user?.id??'local-demo-user'} focusMode={focusMode} dailyGoal={preferences.daily_word_goal} onFocusChange={setFocusMode} onBackToLibrary={()=>choose('Library')}/>:section==='Character Vault'?<CharacterVault storyId={activeStoryId} userId={user?.id??'local-demo-user'} onBackToLibrary={()=>choose('Library')}/>:section==='Constellation Board'?<ConstellationBoard storyId={activeStoryId} userId={user?.id??'local-demo-user'} onBackToLibrary={()=>choose('Library')} onJumpToChapter={chapterId=>{localStorage.setItem('sv-active-chapter',chapterId);choose('Writing Studio')}}/>:<>
        <section className={`page left-page ${turning?'page-turning-out':'page-turning-in'}`}><div className="page-kicker">YOUR CREATIVE SPACE</div><h2>{section}</h2><div className="page-rule"/>
          {section==='Settings & Themes'&&<><p className="muted">Choose a palette for your writing nights.</p><div className="theme-list">{themeChoices.map(({id,name,note,icon:Icon})=><button key={id} className={theme===id?'selected':''} onClick={()=>switchTheme(id)}><span className="theme-choice-icon"><Icon size={17}/></span><span><strong>{name}</strong><small>{note}</small></span><span className="theme-check">{theme===id?'✓':''}</span></button>)}</div><label className="settings-goal">Daily writing goal <span><input type="number" min="0" max="100000" step="50" value={preferences.daily_word_goal} onChange={event=>{const goal=Math.max(0,Number(event.target.value)||0);setPreferences(current=>({...current,daily_word_goal:goal}))}} onBlur={()=>void savePreferences(preferences).catch(()=>undefined)}/> words</span></label><button className="sound-toggle" onClick={()=>{const next={...preferences,sound_enabled:!preferences.sound_enabled};localStorage.setItem('sv-sound-enabled',String(next.sound_enabled));savePreference(next);if(next.sound_enabled)playPaperRustle(.7)}}>{preferences.sound_enabled?<Volume2 size={15}/>:<VolumeX size={15}/>} Page-turn sound {preferences.sound_enabled?'On':'Off'}</button><p className="theme-hint">Your choice is saved to your account.</p><button className="logout-button" onClick={onLogout}><LogOut size={15}/> Log Out</button></>}
        </section><div className="spine" aria-hidden="true"/><section className={`page right-page ${turning?'page-turning-out':'page-turning-in'}`}><div className="page-kicker">A LITTLE SPACE TO BEGIN</div><h2>Make it yours.</h2><p className="page-lead">Settle into a color palette that feels like home. Your stories will be waiting, whatever the hour.</p><div className="quote-card"><span>✦</span><p>“There is no such thing as too many stories, only too few pages.”</p><small>{user?.email??'YOUR WRITING DESK'}</small></div></section>
      </>}</Suspense>
      <nav className="ribbon-tabs" aria-label="Workspace sections">{sections.map((item,index)=><button key={item} className={`${section===item?'active':''} ribbon-${index}`} onClick={()=>choose(item)} title={item}><span className="ribbon-number">0{index+1}</span>{item}</button>)}</nav>
      {section!=='Constellation Board'&&<nav className="mobile-page-tabs" aria-label="Book page navigation"><button className={mobilePage==='left'?'active':''} onClick={()=>setMobilePage('left')}>Contents</button><button className={mobilePage==='right'?'active':''} onClick={()=>setMobilePage('right')}>Writing page</button></nav>}
    </div><footer className="workspace-foot"><span><BookOpen size={13}/> A PRIVATE PLACE FOR YOUR STORIES</span><span>✦</span><span>{localUser?'SAVED ON THIS DEVICE':'YOUR PAGES ARE WAITING'}</span></footer>
    <ShootingStarScratchpad userId={user?.id??'local-demo-user'} storyId={activeStoryId}/>
  </section>
}
