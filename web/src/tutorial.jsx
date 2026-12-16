import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,X} from 'lucide-react'

const storageKey='uleam.tutorial'
const steps=[
  {selector:'[data-tour="portada"]',title:'La portada',text:'Presenta la plataforma. El titular es la promesa: encontrar trabajo o dar el siguiente paso con la comunidad ULEAM. Desde aquí no se crea todavía una cuenta.'},
  {selector:'[data-tour="buscador"]',title:'El buscador',text:'Sirve para ir a las ofertas de prueba por cargo, empresa o habilidad. Buscar abre la demo con ese filtro. «Ver todas las ofertas» entra sin filtro. «Soy empresa» lleva al registro de empresa.'},
  {selector:'[data-tour="cartelera"]',title:'La cartelera',text:'Muestra cuatro ofertas ficticias que se repiten. Cada ficha abre esa vacante. Las flechas y la pausa mueven la cinta sin perder el anuncio.'},
  {selector:'[data-tour="entradas"]',title:'Dos entradas',text:'Busco trabajo es la puerta del estudiante o graduado: perfil, hoja de vida y postulaciones. Busco talento es la puerta de la empresa: verificación, vacantes y seguimiento.'},
  {selector:'#como-funciona',title:'Del campus al trabajo',text:'Resume el recorrido del candidato en tres pasos: armar el perfil, postular solo a empresas verificadas y seguir cada decisión en la misma cuenta.'},
  {selector:'#areas',title:'Áreas de trabajo',text:'Agrupa las ofertas en Diseño, Marketing, Desarrollo y Datos. Al abrir una fila ves de qué se trata y puedes pasar a sus ofertas.'},
  {selector:'#empresas',title:'Empresas verificadas',text:'Ninguna empresa publica sola. La coordinación revisa el RUC y el nombramiento y responde en un máximo de 48 horas laborables. Si falta algo, indica el motivo.'},
  {selector:'#preguntas',title:'Preguntas frecuentes',text:'Resuelve lo que más se pregunta: el graduado no paga por perfil, hoja de vida ni postulación; la hoja solo la ve la empresa a la que postulas; y se puede probar sin cuenta.'},
  {selector:'[data-tour="empezar"]',title:'Por dónde seguir',text:'Crear cuenta abre el registro real del portal. Entrar a la demo recorre los tres roles con datos ficticios, sin guardar nada en el servidor.'}
]

function readSeen(){
  try{return localStorage.getItem(storageKey)==='visto'}catch{return true}
}
function remember(){
  try{localStorage.setItem(storageKey,'visto')}catch{/* el navegador puede bloquear el almacenamiento */}
}
// Deja el recuadro visible y coloca la tarjeta encima, o debajo si no cabe.
function spot(target,card){
  const raw=target.getBoundingClientRect()
  const ch=card?.offsetHeight||190
  const cw=card?.offsetWidth||Math.min(420,innerWidth-32)
  const gap=12
  const left=Math.min(Math.max(16,raw.left),innerWidth-cw-16)
  const holeLeft=Math.max(8,raw.left)
  const holeRight=Math.min(innerWidth-8,raw.right)
  let cardTop=raw.top-ch-gap
  let holeTop=Math.max(8,raw.top)
  let holeBottom=Math.min(innerHeight-8,raw.bottom)
  if(cardTop<12){
    const below=Math.min(raw.bottom,innerHeight-8)+gap
    if(below+ch<=innerHeight-8)cardTop=below
    else cardTop=Math.max(12,innerHeight-ch-12)
  }
  if(cardTop<holeBottom&&cardTop+ch>holeTop){
    if(cardTop<=holeTop)holeTop=cardTop+ch+gap
    else holeBottom=cardTop-gap
  }
  if(holeBottom<holeTop+48)holeBottom=Math.min(innerHeight-8,holeTop+48)
  return {cardTop,cardLeft:left,rect:{top:holeTop,left:holeLeft,width:Math.max(48,holeRight-holeLeft),height:Math.max(48,holeBottom-holeTop)}}
}

export function Tutorial(){
  const [open,setOpen]=useState(false)
  const [step,setStep]=useState(0)
  const [frame,setFrame]=useState(null)
  const title=useRef(null)
  const button=useRef(null)
  const card=useRef(null)
  useEffect(()=>{
    const here=location.hash===''||location.hash==='#inicio'
    if(here&&!readSeen())setOpen(true)
  },[])
  useLayoutEffect(()=>{
    if(!open){setFrame(null);return}
    const target=document.querySelector(steps[step].selector)
    if(!target){setOpen(false);return}
    document.querySelector('.tour-target')?.classList.remove('tour-target')
    target.classList.add('tour-target')
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
    const desired=target.getBoundingClientRect().top+scrollY-Math.min(220,innerHeight*0.32)
    scrollTo({top:Math.max(0,desired),behavior:reduce?'auto':'smooth'})
    const measure=()=>{
      const next=spot(target,card.current)
      setFrame(prev=>{
        if(!prev)return next
        const same=prev.cardTop===next.cardTop&&prev.cardLeft===next.cardLeft&&prev.rect.top===next.rect.top&&prev.rect.left===next.rect.left&&prev.rect.width===next.rect.width&&prev.rect.height===next.rect.height
        return same?prev:next
      })
    }
    measure()
    const raf=requestAnimationFrame(measure)
    title.current?.focus({preventScroll:true})
    const onKey=e=>{
      if(e.key==='Escape'){e.preventDefault();close()}
      if(e.key==='ArrowRight'&&step<steps.length-1)setStep(step+1)
      if(e.key==='ArrowLeft'&&step>0)setStep(step-1)
    }
    const onHash=()=>{
      const id=location.hash.slice(1)
      if(['ingreso','registro','empresa','legal'].includes(id))close()
    }
    document.addEventListener('keydown',onKey)
    window.addEventListener('hashchange',onHash)
    window.addEventListener('resize',measure)
    window.addEventListener('scroll',measure,true)
    return ()=>{
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown',onKey)
      window.removeEventListener('hashchange',onHash)
      window.removeEventListener('resize',measure)
      window.removeEventListener('scroll',measure,true)
      target.classList.remove('tour-target')
    }
  },[open,step])
  function close(){
    remember()
    setOpen(false)
    button.current?.focus()
  }
  function start(){
    const id=location.hash.slice(1)
    if(['ingreso','registro','empresa','legal'].includes(id))location.hash='inicio'
    setStep(0)
    setOpen(true)
  }
  const current=steps[step]
  const rect=frame?.rect
  const shades=rect&&[
    {top:0,left:0,width:innerWidth,height:rect.top},
    {top:rect.top,left:0,width:rect.left,height:rect.height},
    {top:rect.top,left:rect.left+rect.width,width:Math.max(0,innerWidth-rect.left-rect.width),height:rect.height},
    {top:rect.top+rect.height,left:0,width:innerWidth,height:Math.max(0,innerHeight-rect.top-rect.height)}
  ]
  return <>
    <button type="button" className="btn secondary" ref={button} aria-haspopup="dialog" aria-expanded={open} onClick={start}>Iniciar tour</button>
    {open&&<>
      {shades?.map((box,i)=><div className="tour-shade" key={i} style={box}/>)}
      {rect&&<div className="tour-ring" style={rect}/>}
      <div className="tour-card" ref={card} role="dialog" aria-labelledby="tour-title" aria-describedby="tour-text" style={frame?{top:frame.cardTop,left:frame.cardLeft}:{visibility:'hidden'}}>
        <div className="between">
          <h2 id="tour-title" ref={title} tabIndex={-1}>{current.title}</h2>
          <button type="button" className="link" aria-label="Cerrar" onClick={close}><X/></button>
        </div>
        <p id="tour-text">{current.text}</p>
        <p className="eyebrow">{step+1} de {steps.length}</p>
        <div className="actions">
          {step>0&&<button type="button" className="btn secondary" onClick={()=>setStep(step-1)}><ArrowLeft/>Anterior</button>}
          {step<steps.length-1
            ?<button type="button" className="btn" onClick={()=>setStep(step+1)}>Siguiente<ArrowRight/></button>
            :<button type="button" className="btn" onClick={close}>Listo</button>}
          <button type="button" className="link" onClick={close}>Cerrar tour</button>
        </div>
      </div>
    </>}
  </>
}
