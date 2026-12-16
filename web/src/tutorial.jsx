import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,GraduationCap} from 'lucide-react'
import {demo} from './access'

const storageKey='uleam.tutorial'
const steps=[
  {
    title:'Recorre el portal',
    text:'La primera vez que entras se abre esta guía. El botón Tutorial de la barra la vuelve a mostrar cuando quieras.',
    points:['Cómo iniciar sesión.','Cómo usar la demostración.','Qué puede hacer cada perfil.']
  },
  {
    title:'Inicia sesión',
    text:'Pulsa Iniciar sesión, escribe el correo y la contraseña de tu cuenta y entra. La primera vez marca términos y privacidad. Después el panel cambia según tu rol.',
    href:'#ingreso',
    action:'Ir a iniciar sesión'
  },
  {
    title:'Prueba la demo',
    text:'La demostración no pide una cuenta. Eliges Candidato, Empresa o Administración y recorres ofertas, postulaciones y verificación. Lo que cambies se guarda solo en este navegador.',
    href:demo,
    action:'Abrir la demo'
  },
  {
    title:'Qué hace cada perfil',
    roles:[
      ['Candidato','Guarda sus certificados. En la demo arma la hoja de vida, busca ofertas y sigue sus postulaciones.'],
      ['Empresa','Sube el RUC y el nombramiento. Cuando la administración aprueba el expediente, publica vacantes y mueve cada postulación.'],
      ['Administración','Aprueba o rechaza empresas, consulta los indicadores y retira o repone vacantes.']
    ]
  }
]

function readSeen(){
  try{return localStorage.getItem(storageKey)==='visto'}catch{return true}
}
function remember(){
  try{localStorage.setItem(storageKey,'visto')}catch{/* el navegador puede bloquear el almacenamiento */}
}

export function Tutorial(){
  const [open,setOpen]=useState(false)
  const [step,setStep]=useState(0)
  const box=useRef(null)
  const title=useRef(null)
  useEffect(()=>{if(!readSeen())setOpen(true)},[])
  useEffect(()=>{
    if(!open)return
    const node=box.current
    if(node&&!node.open)node.showModal()
    title.current?.focus()
  },[open,step])
  function finish(){remember();setOpen(false)}
  function requestClose(){box.current?.close()}
  const current=steps[step]
  return <>
    <button type="button" className="navlink tutorial" aria-label="Tutorial" aria-haspopup="dialog" aria-expanded={open} onClick={()=>{setStep(0);setOpen(true)}}>
      <GraduationCap aria-hidden="true"/><span aria-hidden="true">Tutorial</span>
    </button>
    {open&&<dialog ref={box} aria-labelledby="tutorial-title" onClose={finish} onClick={e=>{if(e.target===e.currentTarget)requestClose()}}>
      <div className="stack">
        <p className="eyebrow">Paso {step+1} de {steps.length}</p>
        <h2 id="tutorial-title" ref={title} tabIndex="-1">{current.title}</h2>
        {current.text&&<p>{current.text}</p>}
        {current.points&&<ul className="stack tight">{current.points.map(point=><li key={point}>{point}</li>)}</ul>}
        {current.roles&&<div className="stack tight">{current.roles.map(([name,text])=><p key={name}><strong>{name}.</strong> {text}</p>)}</div>}
        <div className="actions">
          {step>0&&<button type="button" className="btn secondary" onClick={()=>setStep(step-1)}>Anterior</button>}
          {current.href&&<a className="btn" href={current.href} onClick={requestClose}>{current.action}<ArrowRight/></a>}
          {step<steps.length-1
            ?<button type="button" className="btn" onClick={()=>setStep(step+1)}>Siguiente<ArrowRight/></button>
            :<button type="button" className="btn" onClick={requestClose}>Listo</button>}
        </div>
        <button type="button" className="link" onClick={requestClose}>Cerrar tutorial</button>
      </div>
    </dialog>}
  </>
}
