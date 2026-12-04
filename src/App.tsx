import { useEffect, useState } from 'react'
import { BookScene } from './components/book3d/BookScene'
import { BookClaspAuthModal } from './components/auth/BookClaspAuthModal'
import { BookSpread } from './components/layout/BookSpread'
import { DEMO_AUTH_KEY, DEMO_USER, getCurrentUser, signOut, supabase } from './lib/supabase'
import type { SessionUser } from './types/database'
import './App.css'

type Mode = 'closed' | 'opening' | 'spread' | 'closing'

export default function App() {
  const [mode, setMode] = useState<Mode>('closed')
  const [user,setUser]=useState<SessionUser|null>(null)
  const [authReady,setAuthReady]=useState(false)
  const [showAuth,setShowAuth]=useState(false)
  useEffect(()=>{
    let active=true
    void getCurrentUser().then(current=>{if(active)setUser(current)}).catch(()=>{if(active)setUser(null)}).finally(()=>{if(active)setAuthReady(true)})
    if(!supabase)return()=>{active=false}
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
      if(!active)return
      if(localStorage.getItem(DEMO_AUTH_KEY)==='true'){setUser(DEMO_USER);setAuthReady(true);return}
      const current=session?.user
      setUser(current?{id:current.id,email:current.email??''}:null)
      setAuthReady(true)
    })
    return()=>{active=false;subscription.unsubscribe()}
  },[])
  const startBook=()=>{if(!authReady)return;if(!user){setShowAuth(true);return}setMode('opening')}
  const authenticated=(next:SessionUser)=>{setUser(next);setShowAuth(false);setMode('opening')}
  const continueDemo=()=>{localStorage.setItem(DEMO_AUTH_KEY,'true');setUser(DEMO_USER);setShowAuth(false);setMode('opening')}
  const logOut=async()=>{try{await signOut()}catch{ /* The local workspace still closes if the remote sign-out request fails. */ }finally{setUser(null);setShowAuth(false);setMode('closing')}}
  return <main className="app-shell" data-theme={localStorage.getItem('sv-theme') || 'starlight-purple'}>
    {mode !== 'spread' && <div className={`scene-layer ${mode === 'closing' ? 'scene-returning' : ''}`}><BookScene opening={mode === 'opening'} closing={mode === 'closing'} onOpenComplete={() => setMode('spread')} onCloseComplete={() => setMode('closed')} onOpen={startBook}/>{showAuth&&mode==='closed'&&<BookClaspAuthModal onAuthenticated={authenticated} onDemo={continueDemo} onClose={()=>setShowAuth(false)}/>}</div>}
    {mode === 'spread' && <div className="spread-layer"><BookSpread user={user} onClose={() => setMode('closing')} onLogout={()=>void logOut()} onOpenStudio={storyId=>localStorage.setItem('sv-active-story',storyId)}/></div>}
  </main>
}
