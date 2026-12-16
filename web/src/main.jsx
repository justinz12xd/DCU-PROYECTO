import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowRight,Check,Download,FileText,LogOut,RefreshCw,Upload} from 'lucide-react'
import {client,hasApi,health,account,missingConsents,accept,version,files,upload,download,listCompanies,decide,publishVacancy,moveApplication,moderateVacancy,loadMetrics,myCompany,listVacancies,listApplications} from './services'
import {Access,Notice,Policies,demo,policies} from './access'
import {Tutorial} from './tutorial'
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
    <div className="stack tight"><p>{company?'Guardar los documentos no crea el expediente. Publicar una vacante espera a que la administración apruebe la empresa.':'Solo tú y la administración pueden ver tus archivos. La hoja de vida y las postulaciones están en la demo.'}</p>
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

const metricGroups=[
  ['users','Personas',[['candidato','Candidatos'],['empresa','Empresas'],['administrador','Administración']]],
  ['companies','Expedientes',[['Pendiente','Pendientes'],['Aprobada','Aprobados'],['Rechazada','Rechazados']]],
  ['vacancies','Vacantes',[['Publicada','Publicadas'],['Retirada','Retiradas']]],
  ['applications','Postulaciones',[['Enviada','Enviadas'],['En revisión','En revisión'],['Entrevista','Entrevista'],['Aceptada','Aceptadas'],['Rechazada','Rechazadas']]],
]
function Metrics(){
  const [data,set]=useState(null),[error,fail]=useState('')
  useEffect(()=>{loadMetrics().then(body=>{if(!body?.users)throw Error('No se pudieron leer los indicadores.');set(body)}).catch(e=>fail(e.message))},[])
  return <section className="paper stack"><h2>Indicadores</h2>
    {error&&<Notice>{error}</Notice>}
    {!error&&!data&&<Rows n={1}/>}
    {data&&metricGroups.map(([key,title,items])=><div key={key}><h3>{title}</h3><div className="stats" role="group" aria-label={title}>{items.map(([name,label])=><div className="stat" key={name}><span>{label}</span><b>{data[key]?.[name]??0}</b></div>)}</div></div>)}
  </section>
}

const vacancyMoves={Publicada:['Retirada','Retirar','Deja de verse en la búsqueda.'],Retirada:['Publicada','Reponer','Vuelve a la búsqueda.']}
function VacancyModeration(){
  const [rows,set]=useState([]),[error,fail]=useState(''),[busy,wait]=useState(false),[ask,request]=useState(null),[notice,notify]=useState('')
  async function refresh(){fail('');try{set(await listVacancies())}catch{fail('No se pudieron consultar las vacantes.')}}
  useEffect(()=>{refresh()},[])
  async function change(id,status){
    fail('');wait(true);notify('')
    try{const updated=await moderateVacancy(id,status);set(rows.map(row=>row.id===id?{...row,status:updated.status}:row));notify('Vacante actualizada.')}
    catch(e){fail(e.message)}finally{wait(false)}
  }
  return <section className="paper stack"><div className="between"><h2>Moderación de vacantes</h2><button type="button" className="link" onClick={refresh}><RefreshCw/>Actualizar</button></div>
    {!hasApi&&<Notice>Configura VITE_API_URL para moderar vacantes.</Notice>}
    {error&&<Notice>{error}</Notice>}<div role="status">{notice}</div>
    <div>{rows.map(row=>{const [status,label,text]=vacancyMoves[row.status]||[];return <div className="item" key={row.id}><div><strong>{row.title}</strong><p>{[row.city,row.modality].filter(Boolean).join(' · ')}</p></div>
      <span className={'badge '+(row.status==='Publicada'?'ok':'stop')}>{row.status}</span>
      {status&&<button type="button" className="btn secondary" disabled={!hasApi} aria-disabled={busy} onClick={()=>busy||request({row,status,label,text})}>{label}</button>}</div>})}</div>
    {!rows.length&&<p>No hay vacantes para moderar.</p>}
    {ask&&<Confirm title={`${ask.label}: ${ask.row.title}`} text={ask.text} action={ask.label} tone="secondary" onYes={()=>change(ask.row.id,ask.status)} onClose={()=>request(null)}/>}
  </section>
}

const applicationMoves={
  Enviada:[['En revisión','Pasar a revisión','secondary'],['Rechazada','Rechazar','']],
  'En revisión':[['Entrevista','Pasar a entrevista','secondary'],['Rechazada','Rechazar','']],
  Entrevista:[['Aceptada','Aceptar','approve'],['Rechazada','Rechazar','']],
}
function FieldError({name,fields}){return fields[name]?<small id={name+'-error'}>{fields[name]}</small>:null}
function invalid(name,fields){return fields[name]?{'aria-invalid':true,'aria-describedby':name+'-error'}:{}}
function CompanyWork({profile}){
  const [company,setCompany]=useState(undefined),[offers,setOffers]=useState([]),[posts,setPosts]=useState([]),[error,fail]=useState(''),[notice,notify]=useState(''),[fields,setFields]=useState({}),[busy,wait]=useState(false),[ask,request]=useState(null)
  async function refresh(){
    const [mine,applications,vacancies]=await Promise.all([myCompany(profile.id),listApplications(),listVacancies()])
    setCompany(mine)
    setPosts(applications)
    setOffers(mine?vacancies.filter(row=>row.company_id===mine.id):[])
  }
  useEffect(()=>{refresh().catch(()=>fail('No se pudieron consultar las vacantes o las postulaciones.'))},[])
  async function publish(e){
    e.preventDefault()
    if(busy)return
    const form=e.currentTarget,data=new FormData(form),text=name=>String(data.get(name)||'').trim()
    const money=name=>{const value=text(name);return value===''?null:value}
    const body={title:text('title'),description:text('description'),city:text('city'),modality:text('modality')||'Presencial',area:text('area'),salary_min:money('salary_min'),salary_max:money('salary_max'),closes_on:text('closes_on')||null}
    const local={}
    for (const name of ['salary_min','salary_max']) if (body[name]!==null && !/^[0-9]+(\.[0-9]{1,2})?$/.test(body[name])) local[name]='Ingresa un monto entre 0 y 100000 con máximo 2 decimales.'
    setFields(local)
    if (Object.keys(local).length) return
    wait(true);fail('');notify('')
    try{const created=await publishVacancy(body);setOffers(rows=>[created,...rows.filter(row=>row.id!==created.id)]);form.reset();notify('Vacante publicada.')}
    catch(e){if(e.fields)setFields(e.fields);else fail(e.message)}finally{wait(false)}
  }
  async function move(id,status){
    fail('');wait(true);notify('')
    try{const updated=await moveApplication(id,status);setPosts(rows=>rows.map(row=>row.id===id?{...row,status:updated.status}:row));notify('Postulación actualizada.')}
    catch(e){fail(e.message)}finally{wait(false)}
  }
  const approved=company?.status==='Aprobada'
  return <div className="stack">
    {error&&<Notice>{error}</Notice>}
    <div role="status">{notice}</div>
    <section className="paper stack"><h2>Publicar vacante</h2>
      {company===undefined?error?null:<Rows n={1}/>:approved?<>
        {!hasApi&&<Notice>Configura VITE_API_URL para publicar.</Notice>}
        <form className="stack" onSubmit={publish}><Fill/>
          <label className="field">Cargo<input name="title" required maxLength={120} autoComplete="off" {...invalid('title',fields)}/><FieldError name="title" fields={fields}/></label>
          <label className="field">Descripción<textarea name="description" required maxLength={5000} rows={5} {...invalid('description',fields)}/><FieldError name="description" fields={fields}/></label>
          <div className="fields">
            <label className="field">Ciudad<input name="city" maxLength={80} autoComplete="address-level2"/></label>
            <label className="field">Modalidad<select name="modality" defaultValue="Presencial"><option>Presencial</option><option>Híbrido</option><option>Remoto</option></select></label>
          </div>
          <label className="field">Área<input name="area" maxLength={80} autoComplete="off"/></label>
          <div className="fields">
            <label className="field">Salario mínimo USD<input name="salary_min" inputMode="decimal" autoComplete="off" {...invalid('salary_min',fields)}/><FieldError name="salary_min" fields={fields}/></label>
            <label className="field">Salario máximo USD<input name="salary_max" inputMode="decimal" autoComplete="off" {...invalid('salary_max',fields)}/><FieldError name="salary_max" fields={fields}/></label>
          </div>
          <label className="field">Cierre<input name="closes_on" type="date" {...invalid('closes_on',fields)}/><FieldError name="closes_on" fields={fields}/></label>
          <button className="btn" disabled={!hasApi} aria-disabled={busy}>{busy?'Publicando…':'Publicar vacante'}</button>
        </form>
      </>: <p>{company?`Tu empresa está ${company.status}. Podrás publicar cuando la administración la deje en Aprobada.`:'Todavía no hay un expediente de empresa en esta cuenta. Cuando exista y esté Aprobada, el formulario aparece aquí.'}</p>}
    </section>
    {approved&&<section className="paper stack"><h2>Mis vacantes</h2>
      <div>{offers.map(row=><div className="item" key={row.id}><div><strong>{row.title}</strong><p>{[row.city,row.modality].filter(Boolean).join(' · ')}</p></div><span className={'badge '+(row.status==='Publicada'?'ok':'stop')}>{row.status}</span></div>)}</div>
      {!offers.length&&<p>Todavía no publicas vacantes.</p>}
    </section>}
    {approved&&<section className="paper stack"><h2>Postulaciones</h2>
      <div>{posts.map(row=><div className="item" key={row.id}><div><strong>{row.candidate}</strong><p>{row.vacancy}</p></div><span className="badge">{row.status}</span>
        <div className="actions">{(applicationMoves[row.status]||[]).map(([status,label,tone])=><button type="button" className={'btn '+tone} key={status} disabled={!hasApi} aria-disabled={busy} onClick={()=>busy||request({row,status,label})}>{label}</button>)}</div></div>)}</div>
      {!posts.length&&<p>Todavía no hay postulaciones.</p>}
      {ask&&<Confirm title={`${ask.label}: ${ask.row.candidate}`} text={`${ask.row.vacancy} pasará a ${ask.status}.`} action={ask.label} tone={applicationMoves[ask.row.status]?.find(move=>move[0]===ask.status)?.[2]||''} onYes={()=>move(ask.row.id,ask.status)} onClose={()=>request(null)}/>}
    </section>}
  </div>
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
      <div className="actions"><Tutorial/>{session?<button className="btn secondary" onClick={logout}><LogOut/>Cerrar sesión</button>:!access&&<><a href="#ingreso" className="navlink">Iniciar sesión</a><a href="#registro" className="btn">Crear cuenta</a></>}</div>
    </div></header>
    <main id="contenido" tabIndex="-1">
    {route==='legal'?<Legal/>:view==='carga'?<PageSkeleton/>:session?<div className="wrap pad stack">
      {error&&<Notice>{error}</Notice>}
      {!api&&<Notice>No hay conexión con el servicio. Los cambios pueden fallar; intenta más tarde.</Notice>}
      {ready?pending?<form className="paper form stack" onSubmit={consent}><h1>Completa tu registro</h1><p>Marca las dos casillas para entrar a tu espacio.</p><Fill/><Policies/><button className="btn">Guardar y continuar</button></form>:
        <><div className="stack tight"><h1>{profile.name}</h1><p>{roleNames[profile.role]}{profile.name!==profile.email&&`, ${profile.email}`}</p></div>
        {profile.role==='administrador'?<><Admin/><Metrics/><VacancyModeration/></>:profile.role==='empresa'?<><Documents profile={profile}/><CompanyWork profile={profile}/></>:<Documents profile={profile}/>}</>:null}
    </div>:access?<Access key={route} route={route}/>:<Landing/>}
    </main>
  </>
}
createRoot(document.getElementById('root')).render(<App/>)
