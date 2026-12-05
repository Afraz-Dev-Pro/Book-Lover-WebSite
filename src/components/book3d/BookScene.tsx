import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Group, Mesh, PerspectiveCamera } from 'three'
import { BufferAttribute, CanvasTexture, DoubleSide, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace } from 'three'
import gsap from 'gsap'
import { BookOpen, Sparkles as StarIcon } from 'lucide-react'
import { playPaperRustle } from '../../lib/sound'

type Props = { opening: boolean; closing: boolean; onOpen: () => void; onOpenComplete: () => void; onCloseComplete: () => void }

function makeCoverTexture() {
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 1400
  const ctx = canvas.getContext('2d')!
  const leather = ctx.createLinearGradient(0,0,1024,1400); leather.addColorStop(0,'#583580'); leather.addColorStop(.48,'#3e245f'); leather.addColorStop(1,'#28173e'); ctx.fillStyle=leather; ctx.fillRect(0,0,1024,1400)
  for(let i=0;i<21000;i++){const x=Math.random()*1024,y=Math.random()*1400;ctx.fillStyle=`rgba(255,255,255,${Math.random()*.025})`;ctx.fillRect(x,y,1+Math.random()*4,1)}
  const gold=ctx.createLinearGradient(0,0,1024,1400);gold.addColorStop(0,'#f7e6b2');gold.addColorStop(.45,'#ac8548');gold.addColorStop(1,'#f4d99c')
  ctx.strokeStyle=gold;ctx.lineWidth=5;ctx.beginPath();ctx.roundRect(62,62,900,1276,26);ctx.stroke()
  ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(83,83,858,1234,20);ctx.stroke()
  ctx.strokeStyle=gold;ctx.lineWidth=5;ctx.beginPath();ctx.arc(512,500,115,0,Math.PI*2);ctx.stroke()
  ctx.font='100px Georgia';ctx.textAlign='center';ctx.fillStyle='#f2daa6';ctx.shadowColor='#f5d88b';ctx.shadowBlur=18;ctx.fillText('✦',512,536)
  ctx.shadowBlur=0;ctx.fillStyle='#efdfbd';ctx.font='600 62px Georgia';ctx.fillText('STARLIGHT',512,730);ctx.font='italic 39px Georgia';ctx.fillText('& VELVET',512,795)
  ctx.fillStyle='#d8c49e';ctx.font='22px Georgia';ctx.fillText('A PLACE FOR STORIES',512,875)
  const color=new CanvasTexture(canvas);color.colorSpace=SRGBColorSpace; color.anisotropy=8
  const roughCanvas=document.createElement('canvas');roughCanvas.width=256;roughCanvas.height=256;const r=roughCanvas.getContext('2d')!;r.fillStyle='#9d9d9d';r.fillRect(0,0,256,256);for(let i=0;i<12000;i++){const n=Math.random()*90;r.fillStyle=`rgb(${n},${n},${n})`;r.fillRect(Math.random()*256,Math.random()*256,1,1)}
  const rough=new CanvasTexture(roughCanvas);rough.wrapS=rough.wrapT=RepeatWrapping;rough.repeat.set(4,6)
  const metalCanvas=document.createElement('canvas');metalCanvas.width=1024;metalCanvas.height=1400;const m=metalCanvas.getContext('2d')!;m.fillStyle='#292929';m.fillRect(0,0,1024,1400);m.strokeStyle='#dddddd';m.lineWidth=7;m.beginPath();m.roundRect(62,62,900,1276,26);m.stroke();m.lineWidth=3;m.beginPath();m.roundRect(83,83,858,1234,20);m.stroke();m.beginPath();m.arc(512,500,115,0,Math.PI*2);m.stroke();m.fillStyle='#eeeeee';m.font='100px Georgia';m.textAlign='center';m.fillText('✦',512,536);m.font='600 62px Georgia';m.fillText('STARLIGHT',512,730);m.font='italic 39px Georgia';m.fillText('& VELVET',512,795)
  const metal=new CanvasTexture(metalCanvas)
  return {color,rough,metal}
}

function CurvedPage({index, pageRefs}:{index:number;pageRefs:(Mesh|null)[]}) {
  const geometry=useMemo(()=>new PlaneGeometry(2.22,3.02,32,32),[])
  const material=useMemo(()=>new MeshStandardMaterial({color:index%2?'#f1e9d9':'#fffaf0',roughness:.88,side:DoubleSide}),[index])
  useEffect(()=>{const a=geometry.attributes.position as BufferAttribute;for(let i=0;i<a.count;i++){const x=a.getX(i);a.setZ(i,Math.sin((x/2.22+.5)*Math.PI)*.035)}a.needsUpdate=true;geometry.computeVertexNormals()},[geometry])
  return <mesh ref={m=>{pageRefs[index]=m}} geometry={geometry} material={material} position={[1.1,0,.005+index*.001]} castShadow receiveShadow />
}

function Model({opening,closing,onOpenComplete,onCloseComplete,hovered}:{opening:boolean;closing:boolean;onOpenComplete:()=>void;onCloseComplete:()=>void;hovered:boolean}) {
  const cover=useRef<Group>(null), book=useRef<Group>(null), pageRefs=useRef<(Mesh|null)[]>([]), motion=useRef({progress:0})
  const {camera}=useThree()
  const maps=useMemo(makeCoverTexture,[])
  const coverMat=useMemo(()=>new MeshStandardMaterial({map:maps.color,roughnessMap:maps.rough,metalnessMap:maps.metal,roughness:.42,metalness:.72}),[maps])
  const cameraClosed={x:4.5,y:3.15,z:7}; const cameraOpen={x:0,y:0,z:8.4}
  useFrame(({pointer,clock})=>{
    if(book.current){book.current.position.y=Math.sin(clock.elapsedTime*.78)*.075;book.current.rotation.y+=((pointer.x*.15)-book.current.rotation.y)*.025;book.current.rotation.x+=((-pointer.y*.08)-book.current.rotation.x)*.025}
    const bend=Math.sin(motion.current.progress*Math.PI)
    pageRefs.current.forEach((mesh)=>{if(!mesh)return;const g=mesh.geometry;const p=g.attributes.position as BufferAttribute;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,Math.sin((x/2.22+.5)*Math.PI)*(.035+.36*bend))}p.needsUpdate=true;g.computeVertexNormals()})
  })
  useEffect(()=>{
    const cam=camera as PerspectiveCamera
    const target={x:cameraClosed.x,y:cameraClosed.y,z:cameraClosed.z,progress:0};motion.current=target
    const tl=gsap.timeline({paused:true,onUpdate:()=>{cam.position.set(target.x,target.y,target.z);cam.lookAt(0,0,0)},onComplete:onOpenComplete,onReverseComplete:onCloseComplete})
    tl.to(target,{x:cameraOpen.x,y:cameraOpen.y,z:cameraOpen.z,duration:.95,ease:'power3.inOut'},0)
      .to(cover.current?.rotation??{}, {y:-Math.PI,duration:.95,ease:'power3.inOut'},.08)
    tl.to(target,{progress:1,duration:1.15,ease:'sine.inOut'},.72)
    pageRefs.current.forEach((mesh,index)=>{if(!mesh?.parent)return;const pivot=mesh.parent;tl.to(pivot.rotation,{y:-Math.PI,duration:.4,ease:'power2.inOut'},.72+index*.08);tl.call(()=>playPaperRustle(.35),[],.72+index*.08)})
    if(opening)tl.play(); else if(closing){target.x=cameraOpen.x;target.y=cameraOpen.y;target.z=cameraOpen.z;target.progress=1;cam.position.set(target.x,target.y,target.z);cam.lookAt(0,0,0);if(cover.current)cover.current.rotation.y=-Math.PI;pageRefs.current.forEach(m=>{if(m?.parent)m.parent.rotation.y=-Math.PI});tl.progress(1,true).reverse()}
    return()=>{tl.kill()}
  },[camera,opening,closing,onOpenComplete,onCloseComplete])
  const coverBase=useMemo(()=>new MeshStandardMaterial({color:'#352049',roughness:.42,metalness:.24}),[])
  return <group ref={book} rotation={[.06,-.42,-.015]}>
    <mesh position={[0,0,-.17]} castShadow receiveShadow><boxGeometry args={[2.48,3.24,.18]}/><primitive object={coverBase}/></mesh>
    <mesh position={[0,0,-.06]} castShadow><boxGeometry args={[2.3,3.05,.035]}/><meshStandardMaterial color="#e9dfca" roughness={.95}/></mesh>
    <mesh position={[0,0,-.034]}><boxGeometry args={[2.3,2.99,.018]}/><meshStandardMaterial color="#fcf6e9" roughness={.96}/></mesh>
    <mesh position={[-1.2,0,-.045]} castShadow><cylinderGeometry args={[.13,.13,3.22,28,1,false,0,Math.PI]}/><meshStandardMaterial color="#432a5e" roughness={.33} metalness={.22}/></mesh>
    <group>
      {Array.from({length:7},(_,i)=><group key={i} position={[-1.19,0,.01+i*.001]}><CurvedPage index={i} pageRefs={pageRefs.current}/></group>)}
    </group>
    <group ref={cover} position={[-1.19,0,.13]}>
      <mesh position={[1.19,0,0]} castShadow><boxGeometry args={[2.38,3.2,.13]}/><primitive object={coverMat}/></mesh>
    </group>
    <mesh position={[-1.2,0,.2]}><cylinderGeometry args={[.075,.075,3.12,20]}/><meshStandardMaterial color="#c49c5b" metalness={.72} roughness={.28}/></mesh>
    <pointLight position={[0,1.6,.7]} color="#f3d89f" intensity={hovered?2.4:.7} distance={3.4}/>
  </group>
}

export function BookScene({opening,closing,onOpen,onOpenComplete,onCloseComplete}:Props) {
  const [hovered,setHovered]=useState(false)
  const startOpening=()=>onOpen()
  const scene=<Canvas camera={{position:[4.5,3.15,7],fov:34}} shadows dpr={[1,1.7]} frameloop="always" onPointerMissed={()=>{}}>
    <color attach="background" args={['#090514']}/><ambientLight intensity={.48}/><directionalLight position={[-4,7,5]} intensity={3.2} color="#ffe2b0" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}/><directionalLight position={[4,3,-4]} intensity={2.3} color="#a976ec"/><pointLight position={[0,-2,4]} intensity={1.1} color="#d9b774"/>
    <Float speed={.8} rotationIntensity={0} floatIntensity={0}><Model opening={opening} closing={closing} onOpenComplete={onOpenComplete} onCloseComplete={onCloseComplete} hovered={hovered}/></Float>
    <Sparkles count={115} scale={[10,7,8]} size={1.8} speed={.2} color="#f7f2ff"/><EffectComposer><Bloom intensity={hovered ? .42 : .22} luminanceThreshold={.72} mipmapBlur/></EffectComposer>
  </Canvas>
  return <section className="landing" onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)}>
    <div className="landing-copy"><span className="eyebrow"><StarIcon size={14}/> YOUR PRIVATE WRITING UNIVERSE</span><h1>Stories written<br/><em>in starlight.</em></h1><p>A quiet place for your worlds, characters, and the words that bring them to life.</p><button className="primary-button" onClick={startOpening}><BookOpen size={17}/> Open your book</button></div>
    <div className={`book-scene ${hovered?'is-hovered':''}`} onClick={startOpening}>{scene}<button className="scene-open" onClick={e=>{e.stopPropagation();startOpening()}}>Open Book <span>→</span></button></div><div className="landing-foot">A PERSONAL STORY WORKSPACE <span>✦</span> MADE FOR THE IMAGINATION</div>
  </section>
}
