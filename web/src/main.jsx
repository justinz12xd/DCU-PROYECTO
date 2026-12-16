import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Search,ArrowUpRight,Building2,FileText,LogOut,ShieldCheck,Upload,GraduationCap,ArrowRight} from 'lucide-react'
import {client,hasApi,health,account,register,missingConsents,accept,version,files,upload,download,listCompanies,decide} from './services'
import './portal.css'

const demo='/demo/index.html'
const Notice=({children})=><p className="note bad" role="alert">{children}</p>
function Policy(){
  return <details><summary>Términos y privacidad · v{version}</summary><p>Solo datos ficticios. La plataforma almacena en Supabase tu perfil, consentimientos y archivos para gestionar el empleo universitario. El titular y administración pueden consultar los PDF privados. Solicita rectificación o eliminación a la coordinación. Los servicios básicos son gratuitos para graduados.</p></details>
}
function Consent(){
  return <><Policy/><label className="check"><input required type="checkbox" name="accept"/>Acepto los términos y la política de privacidad v{version}</label></>
}

function Landing(){
  const [query,set]=useState('')
  return <div className="landing">
    <section className="wrap hero">
      <div>
        <div className="eyebrow">Empleo universitario · Manta, Ecuador</div>
        <h1>Tu talento.<br/><span>Tu futuro.</span></h1>
        <p>Encuentra tu primera oportunidad o da el siguiente paso profesional junto a la comunidad ULEAM.</p>
        <form className="search" onSubmit={e=>{e.preventDefault();location.href=demo+(query.trim()?'#area/'+encodeURIComponent(query.trim()):'#jobs')}}>
          <label><Search/><input aria-label="Buscar en la demo" placeholder="Cargo, empresa o habilidad" value={query} onChange={e=>set(e.target.value)}/></label>
          <button className="btn">Buscar en demo</button>
        </form>
        <div className="actions"><a className="link" href={demo+'#jobs'}><ArrowUpRight/>Explorar ofertas de prueba</a><a className="navlink" href="#empresa"><Building2/>Soy empresa</a></div>
      </div>
      <img className="heroPic" src="/campus.png" alt="Dos jóvenes profesionales conversando en el campus"/>
    </section>
    <section className="band soft"><div className="wrap grid">
      {[[GraduationCap,'Estudiantes y graduados','Organiza tus certificados y prepara tu hoja de vida.','#registro'],[Building2,'Empresas','Presenta la documentación para verificar tu empresa.','#empresa'],[ShieldCheck,'Recorrido de prueba','Explora los tres roles sin usar una cuenta de Supabase.',demo+'#login']].map(([Icon,title,desc,url])=><a key={title} className="stack steps" href={url}><Icon/><h3>{title}</h3><p>{desc}</p><ArrowRight/></a>)}
    </div></section>
    <footer className="foot"><div className="wrap between"><b>Universidad Laica Eloy Alfaro de Manabí</b><a href={demo+'#help'}>Ayuda de la demostración</a></div></footer>
  </div>
}
function Access({route}){
  const signup=route!=='ingreso'
  const [error,setError]=useState(''),[busy,setBusy]=useState(false),[show,toggle]=useState(false)
  const [type,setType]=useState(route==='empresa'?'Empresa':'Estudiante')
  async function submit(e){
    e.preventDefault()
    const f=new FormData(e.currentTarget),email=f.get('email').trim().toLowerCase(),pass=f.get('password')
    setBusy(true);setError('')
    try{
      if(signup){
        if(!f.get('name').trim())throw Error('Escribe un nombre.')
        if(!/[A-Z]/.test(pass)||!/[a-z]/.test(pass)||!/[0-9]/.test(pass)||!/[^\w\s]/.test(pass))throw Error('Incluye mayúscula, minúscula, número y símbolo.')
        await register(email,pass,type==='Empresa'?'empresa':'candidato',f.get('name').trim())
      } else {
        const {error}=await client.auth.signInWithPassword({email,password:pass})
        if(error) throw Error('No se pudo iniciar sesión. Revisa las credenciales o la conexión.')
      }
    }catch(err){setError(err.message)}finally{setBusy(false)}
  }
  return <div className="auth"><aside><h2>Tu próxima oportunidad empieza aquí.</h2><p>Comunidad profesional ULEAM · Manta</p></aside>
    <section className="stack"><h1>{signup?'Crear cuenta':'Iniciar sesión'}</h1>
    {client?<form className="stack" onSubmit={submit}>
      {signup&&<><label className="field">Perfil<select value={type} onChange={e=>setType(e.target.value)}>{['Estudiante','Graduado','Empresa'].map(x=><option key={x}>{x}</option>)}</select></label><label className="field">{type==='Empresa'?'Razón social':'Nombre completo'}<input name="name" required maxLength={100}/></label></>}
      <label className="field">Correo electrónico<input type="email" autoComplete="email" maxLength={120} name="email" required/></label>
      <label className="field">Contraseña<input type={show?'text':'password'} name="password" autoComplete={signup?'new-password':'current-password'} required minLength={signup?10:1}/></label>
      <button type="button" className="link" onClick={()=>toggle(!show)}>{show?'Ocultar':'Mostrar'} contraseña</button>
      {signup&&<><small>Usa datos ficticios y una contraseña de prueba con 10 caracteres, mayúscula, minúscula, número y símbolo.</small><Policy/></>}
      {error&&<Notice>{error}</Notice>}
      <button className="btn" disabled={busy}>{busy?'Procesando…':signup?'Continuar a consentimientos':'Entrar al portal'}</button>
    </form>:<p className="note">El acceso del equipo necesita la configuración de Supabase. Puedes usar todas las funciones de prueba en la demo local.</p>}
    <a className="link" href={signup?'#ingreso':'#registro'}>{signup?'Ya tengo cuenta':'Crear cuenta'}</a>
    <hr/><a href={demo+'#login'} className="btn secondary">Cuentas de demostración</a></section></div>
}
function Documents({profile}){
  const [rows,set]=useState([]),[error,fail]=useState(''),[busy,wait]=useState(false),[msg,notify]=useState('')
  const company=profile.role==='empresa'
  async function sync(){set(await files(profile))}
  useEffect(()=>{sync().catch(()=>fail('No se pudo consultar el almacenamiento privado.'))},[])
  async function send(e){
    e.preventDefault()
    const form=e.currentTarget,data=new FormData(form)
    wait(true);fail('');notify('')
    try{await upload(profile,data.get('file'),data.get('kind'));form.reset();notify('PDF guardado en tu carpeta privada.');await sync()}
    catch(e){fail(e.message)}finally{wait(false)}
  }
  return <div className="split"><section className="paper stack">
    <h2>{company?'Documentos empresariales':'Mis certificados'}</h2>
    <form className="stack" onSubmit={send}>
      {company&&<label className="field">Documento a subir o sustituir<select name="kind"><option value="ruc">RUC</option><option value="nombramiento">Nombramiento</option></select></label>}
      <label className="field">Archivo ficticio · PDF de hasta 5 MB<input name="file" type="file" accept="application/pdf" required/></label>
      {error&&<Notice>{error}</Notice>}<span role="status">{msg}</span>
      <button className="btn" disabled={busy}><Upload/>{busy?'Subiendo…':'Guardar PDF'}</button>
    </form>
    {rows.map(row=><button className="option" key={row.name} onClick={()=>download(profile,row.name).catch(()=>fail('No se pudo descargar el PDF.'))}><FileText/>{row.name}</button>)}
    {!rows.length&&<p>No hay documentos disponibles.</p>}
  </section><aside className="paper stack"><h2>{company?'Verificación':'Perfil profesional'}</h2>
    <p>{company?'Guardar los documentos no crea el expediente. La publicación requiere aprobación. El plazo de revisión es de 48 horas laborables desde la solicitud.':'Tus archivos son privados. La generación de CV y las postulaciones están disponibles con datos simulados.'}</p>
    <a className="link" href={demo+'#login'}>Probar el flujo completo <ArrowRight/></a></aside></div>
}
function Admin(){
  const [rows,set]=useState([]),[error,fail]=useState(''),[busy,wait]=useState(false),[filter,select]=useState('Todas'),[notice,notify]=useState('')
  async function refresh(){fail('');wait(true);try{set(await listCompanies())}catch{fail('No se pudieron consultar las empresas. Revisa los permisos de lectura.')}finally{wait(false)}}
  useEffect(()=>{refresh()},[])
  async function change(id,status){
    if(!confirm('¿Cambiar el expediente '+id+' a '+status+'?'))return
    fail('');wait(true);notify('')
    try{const updated=await decide(id,status);set(rows.map(row=>row.id===id?updated:row));notify('Estado actualizado en la API.')}
    catch(e){fail(e.message)}finally{wait(false)}
  }
  const states=['Pendiente','Aprobada','Rechazada']
  return <section className="stack">
    <div className="stats">{states.map(s=><div className="stat" key={s}>{s}<b>{rows.filter(r=>r.status===s).length}</b></div>)}</div>
    <div className="paper stack"><div className="between"><h2>Verificación empresarial</h2>
    <label className="field">Estado<select value={filter} onChange={e=>select(e.target.value)}>{['Todas',...states].map(s=><option key={s}>{s}</option>)}</select></label>
    <button className="btn secondary" onClick={refresh} disabled={busy}>Actualizar</button></div>
    {!hasApi&&<Notice>Configura VITE_API_URL para cambiar estados.</Notice>}
    {error&&<Notice>{error}</Notice>}<div role="status">{busy?'Procesando…':notice}</div>
    {rows.filter(r=>filter==='Todas'||r.status===filter).map(r=><div className="item" key={r.id}><div><b>{r.id}</b><p>{r.status}</p></div>
    {states.filter(s=>s!==r.status).map(s=><button className="btn secondary" key={s} disabled={busy||!hasApi} onClick={()=>change(r.id,s)}>{s==='Aprobada'?'Aprobar':s==='Rechazada'?'Rechazar':'Dejar pendiente'}</button>)}</div>)}
    {!rows.length&&!busy&&<p>No hay expedientes visibles para este perfil.</p>}</div></section>
}
function App(){
  const [route,setRoute]=useState(location.hash.slice(1)),[session,setSession]=useState(undefined)
  const [profile,setProfile]=useState(null),[pending,setPending]=useState(false),[error,fail]=useState(''),[api,setApi]=useState('')
  useEffect(()=>{
    const change=()=>{setRoute(location.hash.slice(1));window.scrollTo(0,0)}
    window.addEventListener('hashchange',change)
    if(hasApi)health().then(ok=>setApi(ok?'Servicios disponibles':'Servicio en revisión')).catch(()=>setApi('API sin conexión'))
    if(!client)setSession(null)
    const subscription=client?.auth.onAuthStateChange((event,value)=>{setSession(value);if(!value){setProfile(null);fail('')}})
    return ()=>{window.removeEventListener('hashchange',change);subscription?.data.subscription.unsubscribe()}
  },[])
  useEffect(()=>{
    if(!session)return
    let active=true
    Promise.all([account(session),missingConsents(session.user.id)]).then(([p,docs])=>{
      if(active){setPending(docs.length>0);setProfile(p);fail('')}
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
    try{await accept(profile.id);setPending(false);fail('')}catch{fail('No se pudo guardar la aceptación. Vuelve a intentarlo.')}
  }
  const ready=profile&&session?.user.id===profile.id
  return <>
    <a href="#contenido" className="skip" onClick={e=>{e.preventDefault();document.getElementById('contenido').focus()}}>Saltar al contenido</a>
    <header className="publicbar"><div className="wrap between">
      <a href="#inicio" className="brand">ULEAM<span>Empleo y Centro<br/>de Negocios</span></a>
      <nav className="actions"><a href={demo} className="navlink">Demo local</a>
      {session?<button className="btn secondary" onClick={logout}><LogOut/>Cerrar sesión</button>:<><a href="#ingreso" className="link">Iniciar sesión</a><a href="#registro" className="btn">Crear cuenta</a></>}</nav>
    </div></header>
    <main id="contenido" tabIndex="-1">
    {session===undefined?<p role="status">Cargando…</p>:session?<div className="wrap pad stack">
      {error&&<Notice>{error}</Notice>}
      {ready?pending?<form className="paper form stack" onSubmit={consent}><h1>Completa tu registro</h1><Consent/><button className="btn">Guardar y continuar</button></form>:
        <><div className="between"><div><span className="eyebrow">{profile.role}</span><h1>{profile.name}</h1><p>{profile.email}</p></div>{api&&<span className="badge">{api}</span>}</div>
        {profile.role==='administrador'?<Admin/>:<Documents profile={profile}/>}</>:!error&&<p role="status">Consultando tu perfil…</p>}
    </div>:['ingreso','registro','empresa'].includes(route)?<Access key={route} route={route}/>:<Landing/>}
    </main>
  </>
}
createRoot(document.getElementById('root')).render(<App/>)
