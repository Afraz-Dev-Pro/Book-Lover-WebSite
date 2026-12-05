import { useEffect, useState } from 'react'
import { ArrowUpRight, Briefcase, Code2, Sparkles, UserRound, X } from 'lucide-react'

const socialLinks=[
  {name:'GitHub',href:'https://github.com/Afraz-Dev-Pro',detail:'Projects and code',icon:Code2},
  {name:'LinkedIn',href:'https://www.linkedin.com/in/afraz-ahamed-94601442b/',detail:'Professional profile',icon:Briefcase},
]

export function CreatorAbout(){
  const [open,setOpen]=useState(false)
  useEffect(()=>{
    if(!open)return
    const closeOnEscape=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false)}
    const previousOverflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    window.addEventListener('keydown',closeOnEscape)
    return()=>{document.body.style.overflow=previousOverflow;window.removeEventListener('keydown',closeOnEscape)}
  },[open])

  return <>
    <button className="creator-about-trigger" onClick={()=>setOpen(true)} aria-label="About the creator" title="About the creator">
      <UserRound size={17}/><span>Creator</span>
    </button>
    {open&&<div className="creator-about-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setOpen(false)}}>
      <section className="creator-about-page" role="dialog" aria-modal="true" aria-labelledby="creator-about-title">
        <button className="creator-about-close" onClick={()=>setOpen(false)} aria-label="Close About page"><X size={17}/></button>
        <div className="creator-about-mark"><Sparkles size={19}/></div>
        <span className="creator-about-kicker">THE PERSON BEHIND THE PAGES</span>
        <h1 id="creator-about-title">A little about<br/><em>the creator.</em></h1>
        <p className="creator-about-name">Afraz Ahamed</p>
        <p className="creator-about-intro">Creator of Starlight &amp; Velvet.</p>
        <div className="creator-social-links">
          {socialLinks.map(({name,href,detail,icon:Icon})=><a key={name} href={href} target="_blank" rel="noopener noreferrer">
            <span className="creator-social-icon"><Icon size={18}/></span><span className="creator-social-copy"><strong>{name}</strong><small>{detail}</small></span><ArrowUpRight size={15}/>
          </a>)}
        </div>
        <span className="creator-about-footer">THANKS FOR VISITING MY LITTLE CORNER ✦</span>
      </section>
    </div>}
  </>
}
