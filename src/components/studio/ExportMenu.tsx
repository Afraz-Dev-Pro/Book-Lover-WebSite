import { useState } from 'react'
import { saveAs } from 'file-saver'
import { ChevronDown, Download, FileText } from 'lucide-react'
import type { Chapter } from '../../types/database'

type Format='txt'|'docx'|'pdf'
type Props={chapter:Chapter;chapters:Chapter[];storyTitle:string}
const formats:Format[]=['docx','pdf','txt']

function safeFileName(value:string){return value.trim().replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,'-').slice(0,80)||'story'}

export function ExportMenu({chapter,chapters,storyTitle}:Props){
  const [open,setOpen]=useState(false)
  const [busy,setBusy]=useState('')
  const [error,setError]=useState('')
  const exportFile=async(scope:'chapter'|'story',format:Format)=>{
    const source=scope==='chapter'?[chapter]:chapters
    const content=source.map(item=>`${scope==='story'?`${item.title}\n\n`:''}${item.content_text.trim()}`).filter(Boolean).join('\n\n\n')
    const name=safeFileName(scope==='chapter'?chapter.title:storyTitle)
    const key=`${scope}-${format}`;setBusy(key);setError('')
    try{
      if(format==='txt')saveAs(new Blob([content],{type:'text/plain;charset=utf-8'}),`${name}.txt`)
      if(format==='docx'){
        const {Document,Packer,Paragraph,TextRun}=await import('docx')
        const paragraphs=content.split(/\r?\n/).map(line=>new Paragraph({children:[new TextRun(line)]}))
        const document=new Document({sections:[{children:paragraphs.length?paragraphs:[new Paragraph('')]}]})
        saveAs(await Packer.toBlob(document),`${name}.docx`)
      }
      if(format==='pdf'){
        const {jsPDF}=await import('jspdf')
        const pdf=new jsPDF({unit:'mm',format:'a4'})
        const lines=pdf.splitTextToSize(content||' ',180)
        let y=19
        for(const line of lines){if(y>278){pdf.addPage();y=19}pdf.text(line,15,y);y+=6}
        pdf.save(`${name}.pdf`)
      }
      setOpen(false)
    }catch(reason){setError(reason instanceof Error?reason.message:'The export could not be created.')}
    finally{setBusy('')}
  }
  return <div className="export-menu-wrap">
    <button className="editor-action" onClick={()=>setOpen(value=>!value)} aria-expanded={open}><Download size={14}/> Export <ChevronDown size={12}/></button>
    {open&&<div className="export-popover"><div className="export-popover-heading"><FileText size={14}/> Export your writing</div>
      {(['chapter','story'] as const).map(scope=><div className="export-scope" key={scope}><span>{scope==='chapter'?'This chapter':'Full story'}</span><div>{formats.map(format=><button key={format} onClick={()=>void exportFile(scope,format)} disabled={Boolean(busy)}>{busy===`${scope}-${format}`?'…':format.toUpperCase()}</button>)}</div></div>)}
      {error&&<p className="library-error">{error}</p>}
    </div>}
  </div>
}
