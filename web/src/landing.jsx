import React,{useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,ArrowUpRight,Building2,ChartColumn,Check,CodeXml,Megaphone,Pause,PenTool,Play,Plus,Search} from 'lucide-react'
import {demo} from './access'
import {Photo} from './ui'

const areas=[
  ['Diseño',PenTool,'diseno','Investiga con personas reales, dibuja pantallas y prueba prototipos antes de que alguien escriba código.',['Figma','Prototipado','Investigación UX']],
  ['Marketing',Megaphone,'marketing','Cuenta lo que hace una marca de Manabí, produce el contenido y mide qué funcionó.',['Redacción','Redes sociales','Campañas']],
  ['Desarrollo',CodeXml,'desarrollo','Construye interfaces accesibles y revisa el código junto al equipo de diseño.',['HTML','CSS','JavaScript']],
  ['Datos',ChartColumn,'datos','Ordena la información del negocio y conviértela en reportes que ayudan a decidir.',['Excel','SQL','Reportes']]
]
// Las mismas cuatro ofertas con las que arranca la demo; el id abre cada una.
const offers=[[0,'Diseño de producto digital','Costa Lab','Manta','Híbrido','850','diseno'],[1,'Pasantía en marketing','Estudio Marea','Manta','Presencial','250','marketing'],[2,'Desarrollo web','Nexo Digital','Ecuador','Remoto','920','desarrollo'],[3,'Analista de datos','Costa Lab','Portoviejo','Híbrido','780','datos']]
const steps=[['Crea tu perfil','Reúne tus datos, tus competencias y tus certificados. La hoja de vida en PDF se arma sola.'],['Elige dónde postular','Filtra ofertas de empresas verificadas. Tu hoja de vida se comparte solo cuando confirmas el envío.'],['Sigue tu proceso','Mira cada decisión en tu historial y confirma tu entrevista desde la misma cuenta.']]
const checks=[['RUC','Comprobamos que el registro tributario corresponda a la empresa.'],['Nombramiento','Confirmamos quién la representa.'],['Respuesta en 48 horas laborables','Si algo falta, la empresa recibe el motivo y puede corregirlo.']]
const questions=[['¿Tiene costo para graduados?','No. Crear el perfil, generar la hoja de vida y postular es gratuito.'],['¿Quién puede ver mi hoja de vida?','Solo la empresa a la que postulas, y solo después de que confirmas el envío.'],['¿Cuánto tarda en aprobarse una empresa?','Un máximo de 48 horas laborables desde que envía su RUC y su nombramiento.'],['¿Puedo probar sin crear una cuenta?','Sí. La demostración tiene los tres roles con datos ficticios y guarda los cambios solo en tu navegador.']]

// La posición del puntero va a variables CSS, sin pasar por el estado de React.
function light(e){
  const box=e.currentTarget.getBoundingClientRect(),x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height
  for(const [name,value] of [['--x',x*100+'%'],['--y',y*100+'%'],['--px',x-.5],['--py',y-.5]])e.currentTarget.style.setProperty(name,value)
}

// Titular que se escribe letra por letra. El lector de pantalla recibe la frase completa.
function Typed({lines}){
  let n=0
  return <h1 aria-label={lines.join(' ')}>{lines.map(line=><span className="line" aria-hidden="true" key={line}>{line.split(' ').map((word,i)=><React.Fragment key={i}>{i>0&&' '}<span className="word">{[...word].map(letter=><span className="letter" key={n} style={{'--n':n++}}>{letter}</span>)}</span></React.Fragment>)}</span>)}</h1>
}

// La cinta es una animación CSS. Arrastrar o usar las flechas solo mueve su reloj, así nunca se corta.
function Board(){
  const track=useRef(null),drag=useRef(null),frame=useRef(0)
  const [paused,pause]=useState(false)
  const belt=()=>track.current.getAnimations()[0]
  // Píxeles hacia la izquierda convertidos en tiempo de la animación.
  const shift=(clock,from,px)=>{const loop=clock.effect.getTiming().duration,t=from+px*loop/(track.current.scrollWidth/2);clock.currentTime=(t%loop+loop)%loop}
  function glide(px){
    const clock=belt()
    if(!clock)return track.current.parentElement.scrollBy({left:px})
    cancelAnimationFrame(frame.current)
    const from=clock.currentTime,start=performance.now()
    const tick=now=>{const p=Math.min((now-start)/600,1);shift(clock,from,px*(1-(1-p)**4));if(p<1)frame.current=requestAnimationFrame(tick)}
    frame.current=requestAnimationFrame(tick)
  }
  function down(e){
    const clock=belt()
    if(!clock||e.button)return
    cancelAnimationFrame(frame.current)
    drag.current={x:e.clientX,last:e.clientX,time:clock.currentTime,at:e.timeStamp,speed:0,moved:false}
  }
  function move(e){
    const d=drag.current
    if(!d)return
    if(!e.buttons){drag.current=null;return}
    if(!d.moved&&Math.abs(e.clientX-d.x)>6){d.moved=true;e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.classList.add('dragging')}
    if(!d.moved)return
    shift(belt(),d.time,d.x-e.clientX)
    d.speed=(d.last-e.clientX)/Math.max(e.timeStamp-d.at,1);d.last=e.clientX;d.at=e.timeStamp
  }
  function up(e){
    e.currentTarget.classList.remove('dragging')
    if(drag.current?.moved)glide(Math.max(-600,Math.min(600,drag.current.speed*260)))
    setTimeout(()=>{drag.current=null})
  }
  return <section className={paused?'board-strip paused':'board-strip'} data-tour="cartelera" aria-label="Ofertas de prueba">
    <div className="plate"><h2>Cartelera de prueba</h2><div className="row">
      <button type="button" aria-label="Oferta anterior" onClick={()=>glide(-336)}><ArrowLeft/></button>
      <button type="button" aria-label={paused?'Reanudar':'Pausar'} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}</button>
      <button type="button" aria-label="Oferta siguiente" onClick={()=>glide(336)}><ArrowRight/></button></div></div>
    <div className="strip-view" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={e=>{if(drag.current?.moved){e.preventDefault();e.stopPropagation()}}}>
      <div className="strip-track" ref={track}>{[0,1,2,3,4,5,6,7].flatMap(copy=>offers.map(([id,title,company,city,mode,salary,image])=>
        <a className="slip" key={copy+'-'+id} href={demo+'#job/'+id} draggable="false" aria-hidden={copy>0||undefined} tabIndex={copy?-1:undefined}><span className="poster">
          <Photo src={`/areas/${image}.webp`} width="960" height="540"/>
          <span className="caption"><strong>{title}</strong><span>{company}, {city}</span><span className="more"><b>USD {salary}</b>{mode}<ArrowUpRight/></span></span></span></a>))}</div></div>
  </section>
}

// Al pasar el mouse, enfocar o tocar una fila se abre su tarjeta, que se inclina con el puntero.
function Areas(){
  const [open,show]=useState(null)
  function tilt(e){
    if(e.pointerType!=='mouse')return
    const box=e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--tx',(e.clientX-box.left)/box.width-.5)
    e.currentTarget.style.setProperty('--ty',(e.clientY-box.top)/box.height-.5)
  }
  return <ul onPointerLeave={e=>e.pointerType==='mouse'&&show(null)} onKeyDown={e=>e.key==='Escape'&&show(null)} onBlur={e=>!e.currentTarget.contains(e.relatedTarget)&&show(null)}>{areas.map(([name,Icon,image,text,skills],i)=>
    <li key={name} className={open===i?'open':''} onPointerEnter={e=>e.pointerType==='mouse'&&show(i)} onPointerMove={tilt}>
      <button type="button" aria-expanded={open===i} aria-controls={'area-'+i} onClick={e=>show(open===i&&e.nativeEvent.pointerType!=='mouse'?null:i)}><span className="wrap"><Icon/>{name}<Plus/></span></button>
      <div className="areacard" id={'area-'+i} inert={open!==i}><div><article>
        <Photo src={`/areas/${image}.webp`} width="960" height="540" loading="lazy"/>
        <div className="stack tight"><h3>{name}</h3><p>{text}</p><div className="row">{skills.map(s=><span className="tag" key={s}>{s}</span>)}</div><a className="btn" href={demo+'#area/'+name}>Ver ofertas<ArrowRight/></a></div></article></div></div>
    </li>)}</ul>
}

export function Landing(){
  const [query,set]=useState('')
  return <div className="landing">
    <section className="hero" id="inicio" onPointerMove={light}>
      <div className="stage"><img className="heroPic" src="/campus.webp" width="1536" height="864" fetchPriority="high" alt="Dos jóvenes profesionales conversan mientras caminan por el campus"/><img className="lit" src="/campus.webp" width="1536" height="864" alt=""/></div>
      <div className="wrap pitch" data-tour="portada">
        <Typed lines={['Tu talento.','Tu futuro.']}/>
        <p>Encuentra tu primera oportunidad o da el siguiente paso profesional junto a la comunidad ULEAM.</p>
        <form className="search" role="search" data-tour="buscador" onSubmit={e=>{e.preventDefault();location.href=demo+(query.trim()?'#area/'+encodeURIComponent(query.trim()):'#jobs')}}>
          <label><Search/><input aria-label="Buscar en las ofertas de prueba" placeholder="Cargo, empresa o habilidad" value={query} onChange={e=>set(e.target.value)}/></label>
          <button className="btn">Buscar</button>
        </form>
        <div className="actions"><a className="link" href={demo+'#jobs'}>Ver todas las ofertas<ArrowRight/></a><a className="link" href="#empresa"><Building2/>Soy empresa</a></div>
      </div>
      <Board/>
    </section>

    <section className="wrap doors" data-tour="entradas">
      <h2>Dos entradas al mismo campus.</h2>
      <article className="door talent"><img className="drift" src="/campus.webp" width="1536" height="864" loading="lazy" alt=""/><div className="stack"><h3>Busco trabajo</h3><p>Estudiantes y graduados organizan sus certificados, generan su hoja de vida y postulan en un solo lugar.</p><a className="btn" href="#registro">Crear cuenta<ArrowRight/></a></div></article>
      <article className="door hire"><div className="stack"><h3>Busco talento</h3><p>Verifica tu empresa, publica vacantes y mueve cada candidatura por un tablero claro.</p><a className="btn" href="#empresa">Registrar empresa<ArrowRight/></a></div></article>
    </section>

    <section className="path" id="como-funciona"><div className="pin"><div className="wrap">
      <h2>Del campus al trabajo.</h2>
      <ol>{steps.map(([title,text],i)=><li key={title} style={{'--i':i}}><div><h3>{title}</h3><p>{text}</p></div><b aria-hidden="true">{i+1}</b></li>)}</ol>
    </div></div></section>

    <section className="areas" id="areas"><h2 className="wrap">¿En qué quieres trabajar?</h2><Areas/></section>

    <section className="wrap trust" id="empresas">
      <div className="stack"><h2>Ninguna empresa publica sin revisión.</h2><p>La coordinación de empleo de la ULEAM revisa cada expediente. Así sabes quién está detrás de una oferta antes de enviar tus datos.</p></div>
      <ul>{checks.map(([title,text])=><li key={title}><Check/><div><h3>{title}</h3><p>{text}</p></div></li>)}</ul>
    </section>

    <section className="wrap faq" id="preguntas"><h2>Preguntas frecuentes</h2><div>{questions.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>

    <section className="cta" data-tour="empezar"><div className="wrap stack"><h2>{['Tu primer ','trabajo puede ','empezar hoy.'].map(line=><span key={line}>{line}</span>)}</h2><div className="actions"><a className="btn" href="#registro">Crear cuenta<ArrowRight/></a><a className="btn secondary" href={demo}>Entrar a la demo</a></div></div></section>

    <footer className="foot"><div className="wrap footgrid">
      <div className="stack tight"><a href="#inicio" className="brand">ULEAM<span>Empleo y Centro<br/>de Negocios</span></a><p>Universidad Laica Eloy Alfaro de Manabí<br/>Manta, Ecuador</p></div>
      <nav className="stack tight" aria-label="Comunidad"><h2>Comunidad</h2><a href={demo+'#jobs'}>Empleos</a><a href={demo+'#directory'}>Empresas verificadas</a><a href="#como-funciona">Cómo funciona</a></nav>
      <nav className="stack tight" aria-label="Ayuda"><h2>Ayuda</h2><a href="#preguntas">Preguntas frecuentes</a><a href={demo+'#help'}>Centro de ayuda</a><a href="#legal">Términos y privacidad</a></nav>
      <small>© 2026 ULEAM. Prototipo académico con datos ficticios.</small>
    </div></footer>
  </div>
}
