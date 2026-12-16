import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowRight,Check,Download,FileText,LogOut,RefreshCw,Upload} from 'lucide-react'
import {client,hasApi,health,account,missingConsents,accept,version,files,upload,download,listCompanies,decide} from './services'
import {Access,Notice,Policies,demo,policies} from './access'
import {Landing} from './landing'
import {Fill,PageSkeleton,Rows,morph} from './ui'
import './portal.css'

const companyDocs=[['ruc','RUC'],['nombramiento','Nombramiento']]
function Documents({profile}){
  const [rows,set]=useState(null),[broken,breakdown]=useState(false),[error,fail]=useState(''),[busy,wait]=useState(false),[msg,notify]=useState('')
  const company=profile.role==='empresa'
  // Un fallo de lectura no es una lista vacía: no se afirma que falten documentos.
  async function sync(){breakdown(false);try{set(await files(profile))}catch{breakdown(true)}}
  useEffect(()=>{sync()},[])
  async function send(e){
    e.preventDefault()
    if(busy)return
    const form=e.currentTarget,data=new FormData(form)
    wait(true);fail('');notify('')
    try{await upload(profile,data.get('file'),data.get('kind'));form.reset();notify('PDF guardado en tu carpeta privada.');await sync()}
    catch(e){fail(e.message)}finally{wait(false)}
  }
  const has=name=>rows?.some(r=>r.name===name)
  const when=row=>row.created_at?'Subido el '+new Date(row.created_at).toLocaleDateString('es-EC',{day:'numeric',month:'long',year:'numeric'}):'PDF privado'
  const list=company?companyDocs.map(([kind,title])=>({name:kind+'.pdf',title,ready:has(kind+'.pdf')})):(rows||[]).map((row,i)=>({name:row.name,title:'Certificado '+(i+1),note:when(row),ready:true}))
  return <div className="split"><section className="paper stack">
    <h2>{company?'Documentos de la empresa':'Mis certificados'}</h2>
    {error&&<Notice>{error}</Notice>}
    {broken?<div className="stack"><Notice>No se pudieron consultar tus documentos.</Notice><button className="btn secondary" onClick={sync}><RefreshCw/>Reintentar</button></div>:rows===null?<Rows/>:<div>{list.map(doc=><div className="item" key={doc.name}><FileText/><div><strong>{doc.title}</strong>{doc.note&&<p>{doc.note}</p>}</div>
      {company&&<span className={doc.ready?'badge ok':'badge'}>{doc.ready?'Guardado':'Falta'}</span>}
      {doc.ready&&<button className="link" onClick={()=>download(profile,doc.name).catch(()=>fail('No se pudo descargar el PDF.'))}><Download/>Descargar</button>}</div>)}
    {!list.length&&<p>Todavía no hay certificados. Sube el primero con el formulario.</p>}</div>}
  </section><aside className="stack"><form className="paper stack" onSubmit={send}><h2>Subir PDF</h2><Fill/>
      {company&&<label className="field">Documento<select name="kind">{companyDocs.map(([kind,title])=><option key={kind} value={kind}>{title}{has(kind+'.pdf')?' (reemplaza al actual)':''}</option>)}</select></label>}
      <label className="field">Archivo ficticio de hasta 5 MB<input name="file" type="file" accept="application/pdf" required/></label>
      <span role="status">{msg}</span>
      <button className="btn" aria-disabled={busy}><Upload/>{busy?'Subiendo…':'Guardar PDF'}</button>
    </form>
    <div className="stack tight"><p>{company?'Guardar los documentos no crea el expediente. Para publicar necesitas la aprobación, que tarda hasta 48 horas laborables desde la solicitud.':'Solo tú y la administración pueden ver tus archivos. La hoja de vida y las postulaciones están en la demo.'}</p>
    <a className="link" href={demo}>Probar el flujo completo<ArrowRight/></a></div></aside></div>
}

const states=['Pendiente','Aprobada','Rechazada']
const decisions={Aprobada:['Aprobar','approve','Podrá publicar vacantes.'],Rechazada:['Rechazar','','No podrá publicar vacantes.'],Pendiente:['Dejar pendiente','secondary','Volverá a la lista de revisión y no podrá publicar.']}
function Confirm({title,text,action,tone,onYes,onClose}){
  const box=useRef(null)
  useEffect(()=>{box.current.showModal()},[])
  return <dialog ref={box} onClose={onClose} aria-labelledby="confirm-title"><div className="stack"><h2 id="confirm-title">{title}</h2><p>{text}</p>
    <div className="actions"><button className={'btn '+tone} onClick={()=>{box.current.close();onYes()}}>{action}</button><button className="btn secondary" onClick={()=>box.current.close()}>Cancelar</button></div></div></dialog>
}
function Admin(){
  const [rows,set]=useState([]),[error,fail]=useState(''),[busy,wait]=useState(false),[filter,select]=useState('Pendiente'),[notice,notify]=useState(''),[ask,request]=useState(null)
  const title=useRef(null)
  async function refresh(){if(busy)return;fail('');wait(true);try{set(await listCompanies())}catch{fail('No se pudieron consultar las empresas. Revisa los permisos de lectura.')}finally{wait(false)}}
  useEffect(()=>{refresh()},[])
  async function change(id,status){
    fail('');wait(true);notify('')
    try{const updated=await decide(id,status);set(rows.map(row=>row.id===id?{...row,...updated}:row));notify('Estado actualizado.')}
    catch(e){fail(e.message)}finally{wait(false);title.current?.focus()}
  }
  const name=r=>r.legal_name||'Expediente '+r.id.slice(0,8),shown=rows.filter(r=>r.status===filter)
  return <section className="stack">
    <div className="stats" role="group" aria-label="Filtrar por estado">{states.map(s=><button type="button" className="stat" key={s} aria-pressed={filter===s} onClick={()=>select(s)}><span>{{Pendiente:'Pendientes',Aprobada:'Aprobadas',Rechazada:'Rechazadas'}[s]}</span><b>{rows.filter(r=>r.status===s).length}</b></button>)}</div>
    <div className="paper stack"><div className="between"><h2 ref={title} tabIndex="-1">Verificación de empresas</h2>
    <button className="link" onClick={refresh} aria-disabled={busy}><RefreshCw/>Actualizar</button></div>
    {!hasApi&&<Notice>Configura VITE_API_URL para cambiar estados.</Notice>}
    {error&&<Notice>{error}</Notice>}<div role="status">{notice}</div>
    {busy&&!rows.length&&<Rows n={3}/>}
    <div>{shown.map(r=><div className="item" key={r.id}><div><strong>{name(r)}</strong>{r.ruc&&<p>RUC {r.ruc}</p>}</div>
    <span className={'badge '+({Aprobada:'ok',Rechazada:'stop'}[r.status]||'')}>{r.status}</span>
    <div className="actions">{states.filter(s=>s!==r.status).map(s=><button className={'btn '+decisions[s][1]} key={s} disabled={!hasApi} aria-disabled={busy} aria-label={`${decisions[s][0]}: ${name(r)}`} onClick={()=>busy||request({row:r,status:s})}>{s==='Aprobada'&&<Check/>}{decisions[s][0]}</button>)}</div></div>)}</div>
    {!shown.length&&!busy&&<p>{rows.length?'No hay empresas en este estado.':'No hay expedientes visibles para este perfil.'}</p>}</div>
    {ask&&<Confirm title={`${decisions[ask.status][0]}: ${name(ask.row)}`} text={decisions[ask.status][2]} action={decisions[ask.status][0]} tone={decisions[ask.status][1]} onYes={()=>change(ask.row.id,ask.status)} onClose={()=>request(null)}/>}
  </section>
}

const Legal=()=><section className="wrap pad"><div className="paper form stack"><h1>Términos y privacidad</h1><small>Versión {version}</small>{policies.map(p=><div className="stack tight" key={p.id}><h2>{p.title}</h2><p>{p.text}</p></div>)}<a className="link" href="#inicio">Volver al inicio</a></div></section>

const screens=['ingreso','registro','empresa','legal']
const roleNames={candidato:'Candidato',empresa:'Empresa',administrador:'Administración'}
// Sin una sesión guardada no hay nada que esperar: la portada sale de una vez.
function App(){
  const [route,setRoute]=useState(location.hash.slice(1)),[session,setSession]=useState(()=>Object.keys(localStorage).some(k=>/^sb-.+-auth-token$/.test(k))?undefined:null)
  const [profile,setProfile]=useState(null),[pending,setPending]=useState(false),[error,fail]=useState(''),[api,setApi]=useState(true)
  const shown=useRef(route),signed=useRef(false),arrived=useRef(false)
  useEffect(()=>{
    const change=()=>{
      const next=location.hash.slice(1),view=r=>screens.includes(r)?r:'portada'
      // Moverse entre secciones de la portada es solo scroll; cambiar de pantalla lleva transición.
      view(next)===view(shown.current)?setRoute(next):morph(()=>setRoute(next))
      shown.current=next
    }
    window.addEventListener('hashchange',change)
    if(hasApi)health().then(setApi).catch(()=>setApi(false))
    if(!client)setSession(null)
    const subscription=client?.auth.onAuthStateChange((event,value)=>{
      const apply=()=>{setSession(value);if(!value){setProfile(null);fail('')}}
      signed.current===Boolean(value)?apply():morph(apply)
      signed.current=Boolean(value)
    })
    return ()=>{window.removeEventListener('hashchange',change);subscription?.data.subscription.unsubscribe()}
  },[])
  // Las secciones de la portada también usan el hash; el resto de rutas abre arriba.
  const waiting=session===undefined
  useEffect(()=>{if(waiting)return;const section=route&&document.getElementById(route);section?section.scrollIntoView():window.scrollTo(0,0)},[route,waiting])
  useEffect(()=>{
    if(!session)return
    let active=true
    Promise.all([account(session),missingConsents(session.user.id)]).then(([p,docs])=>{
      if(!active)return
      const apply=()=>{setPending(docs.length>0);setProfile(p);fail('')}
      profile?.id===p.id?apply():morph(apply)
    }).catch(()=>{if(active)fail('No se pudo consultar el perfil o los consentimientos. Revisa las migraciones y los permisos de Supabase.')})
    return ()=>{active=false}
  },[session])
  async function logout(){
    const {error}=await client.auth.signOut({scope:'local'})
    if(error)fail('No se pudo cerrar la sesión. Vuelve a intentarlo.')
    else location.hash='inicio'
  }
  async function consent(e){
    e.preventDefault()
    try{await accept(profile.id);morph(()=>{setPending(false);fail('')})}catch{fail('No se pudo guardar la aceptación. Vuelve a intentarlo.')}
  }
  // Al cambiar de pantalla, el título de la pestaña y el foco acompañan al contenido.
  const ready=profile&&session?.user.id===profile.id,access=screens.includes(route)&&route!=='legal'
  const view=route==='legal'?route:waiting||session&&!ready&&!error?'carga':session?pending?'politicas':'panel':access?route:'portada'
  useEffect(()=>{
    if(view==='carga')return
    const main=document.getElementById('contenido'),h1=main.querySelector('h1')
    document.title=(view!=='portada'&&h1?h1.textContent:'Empleo y Centro de Negocios')+' · ULEAM'
    if(arrived.current&&!main.contains(document.activeElement))main.focus({preventScroll:true})
    arrived.current=true
  },[view])
  return <>
    <a href="#contenido" className="skip" onClick={e=>{e.preventDefault();document.getElementById('contenido').focus()}}>Saltar al contenido</a>
    <header className="publicbar"><div className="wrap between">
      <a href="#inicio" className="brand">ULEAM<span>Empleo y Centro<br/>de Negocios</span></a>
      {!session&&!access&&<nav className="desktop" aria-label="Principal"><a href="#como-funciona" className="navlink">Cómo funciona</a><a href="#areas" className="navlink">Áreas</a><a href="#empresas" className="navlink">Empresas</a><a href={demo} className="navlink">Demo</a></nav>}
      {(session||!access)&&<div className="actions">{session?<button className="btn secondary" onClick={logout}><LogOut/>Cerrar sesión</button>:<><a href="#ingreso" className="navlink">Iniciar sesión</a><a href="#registro" className="btn">Crear cuenta</a></>}</div>}
    </div></header>
    <main id="contenido" tabIndex="-1">
    {route==='legal'?<Legal/>:view==='carga'?<PageSkeleton/>:session?<div className="wrap pad stack">
      {error&&<Notice>{error}</Notice>}
      {!api&&<Notice>No hay conexión con el servicio. Los cambios pueden fallar; intenta más tarde.</Notice>}
      {ready?pending?<form className="paper form stack" onSubmit={consent}><h1>Completa tu registro</h1><p>Marca las dos casillas para entrar a tu espacio.</p><Fill/><Policies/><button className="btn">Guardar y continuar</button></form>:
        <><div className="stack tight"><h1>{profile.name}</h1><p>{roleNames[profile.role]}{profile.name!==profile.email&&`, ${profile.email}`}</p></div>
        {profile.role==='administrador'?<Admin/>:<Documents profile={profile}/>}</>:null}
    </div>:access?<Access key={route} route={route}/>:<Landing/>}
    </main>
  </>
}
createRoot(document.getElementById('root')).render(<App/>)
