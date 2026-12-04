import { useState } from 'react'
import type { FormEvent } from 'react'
import { BookKey, Eye, EyeOff, X } from 'lucide-react'
import { isSupabaseConfigured, signInWithPassword, signUpWithPassword } from '../../lib/supabase'
import type { SessionUser } from '../../types/database'

type Props = { onAuthenticated:(user:SessionUser)=>void; onDemo:()=>void; onClose:()=>void }

export function BookClaspAuthModal({onAuthenticated,onDemo,onClose}:Props) {
  const [mode,setMode]=useState<'login'|'signup'>('login')
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [showPassword,setShowPassword]=useState(false)
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();setMessage('')
    if(!isSupabaseConfigured){setMessage('Add your Supabase URL and anon key to enable account sign-in.');return}
    setBusy(true)
    try{
      if(mode==='login')onAuthenticated(await signInWithPassword(email.trim(),password))
      else {
        const result=await signUpWithPassword(email.trim(),password)
        if(result.user)onAuthenticated(result.user)
        else setMessage('Check your inbox to confirm your email, then sign in here.')
      }
    }catch(error){setMessage(error instanceof Error?error.message:'We could not sign you in. Please try again.')}
    finally{setBusy(false)}
  }
  return <div className="auth-scrim" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}>
    <section className="auth-card" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <button className="auth-close" onClick={onClose} aria-label="Close sign in"><X size={16}/></button>
      <div className="auth-clasp"><BookKey size={20}/></div>
      <p className="auth-overline">YOUR STORIES, SAFELY KEPT</p>
      <h2 id="auth-title">Unlock your book</h2>
      <p className="auth-subtitle">Sign in to return to your private writing space.</p>
      <div className="auth-switch"><button className={mode==='login'?'active':''} onClick={()=>{setMode('login');setMessage('')}}>Log in</button><button className={mode==='signup'?'active':''} onClick={()=>{setMode('signup');setMessage('')}}>Create account</button></div>
      <form onSubmit={submit}>
        <label>Email address<input type="email" autoComplete="email" required value={email} onChange={event=>setEmail(event.target.value)} placeholder="you@example.com"/></label>
        <label>Password<span className="password-wrap"><input type={showPassword?'text':'password'} autoComplete={mode==='login'?'current-password':'new-password'} minLength={6} required value={password} onChange={event=>setPassword(event.target.value)} placeholder="At least 6 characters"/><button type="button" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword?'Hide password':'Show password'}>{showPassword?<EyeOff size={15}/>:<Eye size={15}/>}</button></span></label>
        {message&&<p className="auth-message" role="status">{message}</p>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy?'Please wait…':mode==='login'?'Log in and open book':'Create account'}</button>
      </form>
      <div className="auth-divider"><span>OR</span></div>
      <button className="demo-button" onClick={onDemo}>{isSupabaseConfigured?'Continue in Local Demo Mode':'Continue in Local Demo Mode'}</button>
      {!isSupabaseConfigured&&<p className="demo-note">This device will save your story folders locally.</p>}
    </section>
  </div>
}
