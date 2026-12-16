import React,{useState,useEffect,useRef} from 'react'
import {ArrowLeft,ArrowRight,BookOpen,Building2,Check,Eye,EyeOff,GraduationCap} from 'lucide-react'
import {client,register,version} from './services'
import {Fill,morph} from './ui'

export const demo='/demo/index.html'
export const Notice=({children})=><p className="note bad" role="alert">{children}</p>

export const policies=[
  {id:'terminos',title:'Términos y condiciones',label:'Acepto los términos y condiciones',
    text:'Usa solo datos ficticios. Los servicios básicos son gratuitos para graduados.'},
  {id:'privacidad',title:'Política de uso de datos',label:'Autorizo el uso de mis datos personales',
    text:'La plataforma almacena en Supabase tu perfil, consentimientos y archivos para gestionar el empleo universitario. El titular y administración pueden consultar los PDF privados. Solicita rectificación o eliminación a la coordinación.'}
]
export const Policies=({marks,onMark})=><div className="stack tight">{policies.map(p=><div className="policy" key={p.id}>
  <label className="check"><input type="checkbox" name={p.id} required {...marks&&{checked:marks[p.id],onChange:e=>onMark(p.id,e.target.checked)}}/>{p.label}</label>
  <details><summary>Leer el texto v{version}</summary><p>{p.text}</p></details></div>)}</div>

const rules=[['10 caracteres',/.{10}/],['Una mayúscula',/[A-Z]/],['Una minúscula',/[a-z]/],['Un número',/\d/],['Un símbolo',/[^a-zA-Z0-9\s]/]]
function Password({strict,...input}){
  const [show,toggle]=useState(false),[caps,setCaps]=useState(false)
  return <div className="field"><label htmlFor="password">Contraseña</label>
    <span className="reveal"><input id="password" name="password" type={show?'text':'password'} required {...input}
      autoComplete={strict?'new-password':'current-password'} aria-describedby={strict?'password-rules':undefined} onKeyUp={e=>setCaps(e.getModifierState('CapsLock'))}/>
    <button type="button" aria-label="Mostrar contraseña" aria-pressed={show} onClick={()=>toggle(!show)}><Eye/><EyeOff/></button></span>
    <small role="status">{caps?'Tienes activado el bloqueo de mayúsculas.':''}</small>
    {strict&&<ul className="rules" id="password-rules">{rules.map(([text,test])=>{const ok=test.test(input.value);return <li key={text} className={ok?'ok':''}><Check/>{text}{ok&&<span className="sr"> (listo)</span>}</li>})}</ul>}
  </div>
}

function Login(){
  const [error,fail]=useState(''),[busy,wait]=useState(false)
  async function submit(e){
    e.preventDefault()
    if(busy)return
    const form=e.currentTarget,f=new FormData(form)
    wait(true);fail('')
    const {error}=await client.auth.signInWithPassword({email:f.get('email').trim().toLowerCase(),password:f.get('password')})
    if(error)fail(error.code==='email_not_confirmed'?'Confirma tu correo con el enlace que te enviamos y vuelve a entrar.':'No se pudo iniciar sesión. Revisa las credenciales o la conexión.')
    wait(false)
    if(error)form.elements.password.focus()
  }
  return <form className="stack" onSubmit={submit}>
    <div className="stack tight"><h1>Iniciar sesión</h1><p>Retoma tus documentos y procesos.</p></div>
    <Fill/>
    {error&&<Notice>{error}</Notice>}
    <label className="field">Correo electrónico<input type="email" name="email" autoComplete="email" maxLength={120} required autoFocus/></label>
    <Password/>
    <button className="btn" aria-disabled={busy}>{busy?'Entrando…':'Entrar'}<ArrowRight/></button>
  </form>
}

const profiles=[['Estudiante',BookOpen,'Busca pasantías y tu primer empleo.'],['Graduado',GraduationCap,'Accede gratis a las ofertas y genera tu hoja de vida.'],['Empresa',Building2,'Publica vacantes y gestiona candidaturas.']]
const steps=['Perfil','Datos','Contraseña','Políticas']
// Paso al que vuelve el formulario cuando el servidor rechaza un dato.
const stepOf={user_already_exists:1,email_exists:1,email_address_invalid:1,weak_password:2}
function Register({company}){
  const [step,setStep]=useState(company?1:0),[data,set]=useState({type:company?'Empresa':'',name:'',email:'',password:'',terminos:false,privacidad:false})
  const [error,fail]=useState(''),[busy,wait]=useState(false),[sent,finish]=useState(false)
  const title=useRef(null),moved=useRef(false)
  const bind=key=>({value:data[key],onChange:e=>set({...data,[key]:e.target.value})})
  const business=data.type==='Empresa'
  useEffect(()=>{if(moved.current)title.current?.focus()},[step,sent])
  function go(n){moved.current=true;fail('');morph(()=>setStep(n))}
  async function submit(e){
    e.preventDefault()
    if(busy)return
    if(step===1&&!data.name.trim())return fail('Escribe un nombre.')
    if(step===2&&!rules.every(([,test])=>test.test(data.password)))return fail('Completa los cinco requisitos de la contraseña.')
    if(step<3)return go(step+1)
    wait(true);fail('')
    try{
      const ready=await register(data.email.trim().toLowerCase(),data.password,business?'empresa':'candidato',data.name.trim())
      if(!ready){moved.current=true;finish(true)}
    }catch(err){if(stepOf[err.code])go(stepOf[err.code]);fail(err.message)}
    finally{wait(false)}
  }
  if(sent)return <div className="stack"><h1 ref={title} tabIndex="-1">Revisa tu correo</h1><p className="note good" role="status">Enviamos un enlace a {data.email}. Ábrelo para activar la cuenta y después inicia sesión.</p><a className="btn" href="#ingreso">Iniciar sesión<ArrowRight/></a></div>
  return <form className="stack" onSubmit={submit}>
    <div className="stack tight"><ol className="progress fill" aria-hidden="true">{steps.map((s,i)=><li key={s} className={i<step?'done':i===step?'now':''}><span>{s}</span></li>)}</ol>
    <div role="progressbar" aria-label="Avance del registro" aria-valuemin={1} aria-valuemax={4} aria-valuenow={step+1} aria-valuetext={`Paso ${step+1} de 4: ${steps[step]}`}><small>Paso {step+1} de 4</small></div></div>
    <h1 ref={title} tabIndex="-1">{['Elige tu perfil',business?'Datos de la empresa':'Tus datos','Crea una contraseña','Revisa las políticas'][step]}</h1>
    {error&&<Notice>{error}</Notice>}
    {step===0&&<fieldset className="stack tight"><legend className="sr">Perfil</legend>{profiles.map(([name,Icon,text])=><label className="option" key={name}>
      <input type="radio" name="type" required value={name} checked={data.type===name} onChange={()=>set({...data,type:name})}/><Icon/><span className="grow"><strong>{name}</strong><small>{text}</small></span><span className="tick"><Check/></span></label>)}</fieldset>}
    {step===1&&<><label className="field">{business?'Razón social':'Nombre completo'}<input name="name" autoComplete={business?'organization':'name'} required maxLength={100} {...bind('name')}/></label>
      <label className="field">Correo electrónico<input type="email" name="email" autoComplete="email" maxLength={120} required {...bind('email')}/></label></>}
    {step===2&&<Password strict maxLength={72} {...bind('password')}/>}
    {step===3&&<Policies marks={data} onMark={(id,on)=>set({...data,[id]:on})}/>}
    <div className="actions">{step>0&&<button type="button" className="btn secondary" onClick={()=>busy||go(step-1)} aria-disabled={busy}><ArrowLeft/>Atrás</button>}
    <button className="btn" aria-disabled={busy}>{busy?'Creando la cuenta…':step<3?'Continuar':'Crear cuenta'}<ArrowRight/></button></div>
  </form>
}

export function Access({route}){
  const login=route==='ingreso',company=route==='empresa'
  return <div className="auth"><aside><p className="lema">{login?'Qué bueno verte de vuelta.':company?'El talento de la ULEAM te está buscando.':'Tu próxima oportunidad empieza aquí.'}</p><p>{company?'Verificamos cada empresa antes de que publique.':'Comunidad profesional ULEAM, Manta.'}</p></aside>
    <section className="stack">
      {!client?<><h1>{login?'Iniciar sesión':'Crear cuenta'}</h1><p className="note">El acceso necesita la configuración de Supabase. Puedes usar todas las funciones en la demo.</p></>:login?<Login/>:<Register company={company}/>}
      <hr/>
      <div className="between"><span>{login?'¿Primera visita?':'¿Ya tienes cuenta?'}</span><a className="link" href={login?'#registro':'#ingreso'}>{login?'Crear cuenta':'Iniciar sesión'}</a></div>
      <div className="between"><span>¿Solo quieres mirar?</span><a className="link" href={demo}>Entrar a la demo</a></div>
    </section></div>
}
