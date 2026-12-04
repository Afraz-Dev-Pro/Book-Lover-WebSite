import { useState } from 'react'
import { BookScene } from './components/book3d/BookScene'
import { BookSpread } from './components/layout/BookSpread'
import './App.css'

type Mode = 'closed' | 'opening' | 'spread' | 'closing'

export default function App() {
  const [mode, setMode] = useState<Mode>('closed')
  return <main className="app-shell" data-theme={localStorage.getItem('sv-theme') || 'starlight-purple'}>
    {mode !== 'spread' && <div className={`scene-layer ${mode === 'closing' ? 'scene-returning' : ''}`}><BookScene opening={mode === 'opening'} closing={mode === 'closing'} onOpenComplete={() => setMode('spread')} onCloseComplete={() => setMode('closed')} onOpen={() => setMode('opening')}/></div>}
    {mode === 'spread' && <div className="spread-layer"><BookSpread onClose={() => setMode('closing')}/></div>}
  </main>
}
