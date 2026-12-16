'use strict'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const key='dcu.demo.v1', demo='UleamDemo1!', now=()=>new Date().toLocaleDateString('es-EC'), roles={C:'Candidato',E:'Empresa',A:'Administración'}
const dates=['Recibida','Entrevista','No seleccionada']
const events=[['17 dic','Feria del talento ULEAM','Campus Manta · Auditorio','Presencial','09:00 – 13:00','Conoce empresas de Manabí y presenta tu portafolio.'],['21 dic','Tu primera entrevista','Sala virtual ULEAM','En línea','16:00 – 17:00','Practica cómo presentar tu experiencia y tus proyectos.']]
function seed(){
const users=[['Valeria Mora','valeria','C'],['Costa Lab','equipo','E'],['Coordinación ULEAM','admin','A'],['Estudio Marea','marea','E'],['Nexo Digital','nexo','E'],['Mar Abierto','mar','E'],['Brisa Studio','brisa','E'],['Luis Castro','luis','C']].map(([name,email,role],id)=>({id,name,email:email+'@example.org',role,kind:role==='C'?'Estudiante':roles[role],status:id===5?'Pendiente':id===6?'Rechazada':'Aprobada',reason:id===6?'El nombramiento es ilegible. Sustituye el PDF.':'',ruc:'13900000'+(id+11)+'001',docs:['RUC.pdf','Nombramiento.pdf'],city:'Manta',phone:'0990000000',career:'Ingeniería de Software',edu:'ULEAM · 2023 – 2026',experience:'Proyecto universitario de interfaces accesibles',skills:'Figma, Prototipado, Investigación UX',languages:'Español nativo, inglés B1',certs:[],saved:[],events:[]}))
users[7].career='Comunicación'
const jobs=[
[1,'Diseño de producto digital','Manta','Híbrido','850.00','Figma, Prototipado','Diseña interfaces para servicios educativos. Entrevista a estudiantes y valida prototipos con el equipo de producto.'],
[3,'Pasantía en marketing','Manta','Presencial','250.00','Redacción, Redes sociales','Planifica contenido para campañas locales y mide su impacto junto al equipo creativo.'],
[4,'Desarrollo web','Ecuador','Remoto','920.00','HTML, CSS, JavaScript','Construye interfaces accesibles y colabora con el equipo de diseño en revisiones de código.'],
[1,'Analista de datos','Portoviejo','Híbrido','780.00','Excel, SQL','Interpreta datos comerciales y construye reportes semanales para el equipo de operaciones.']
].map(([owner,title,city,mode,salary,skills,description],id)=>({id,owner,title,city,mode,salary,skills,description,type:id===1?'Pasantía':'Tiempo completo',start:'01/12/2026',end:'15/01/2027',status:'Activa'}))
const apps=[[0,3,1],[7,0,0],[7,1,2]].map(([user,job,state],id)=>({id,user,job,state,when:'16/12/2026 · 10:00 · Virtual',history:dates.slice(0,1).concat(state?[dates[state]]:[]).map(x=>[x,'14/12/2026'])}))
return {users,jobs,apps,logs:['Mar Abierto solicitó verificación','Costa Lab publicó una oferta'],current:null}
}
let db=JSON.parse(localStorage.getItem(key)||'null')||seed(),me,path,id,part,filters={},draft={},next='',timer,tableState={},selected=0
let guideStep=0,touring=false,glide=0
const user=n=>db.users[n],job=n=>db.jobs[n],mine=()=>db.jobs.filter(j=>j.owner===me.id),received=()=>db.apps.filter(a=>job(a.job).owner===me.id),live=j=>j.status==='Activa'&&user(j.owner).status==='Aprobada'&&!user(j.owner).blocked
function save(log){if(log)db.logs.unshift(log);localStorage.setItem(key,JSON.stringify(db))}
function toast(msg){clearTimeout(timer);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',4400)}
const icon=n=>n?`<i data-lucide="${n}" aria-hidden="true"></i>`:'',icons=()=>window.lucide?.createIcons(),btn=(s,a,i='',c='btn',extra='')=>`<button type="button" class="${c}" data-act="${esc(a)}" ${extra}>${icon(i)}${esc(s)}</button>`, link=(s,to,i='',c='link')=>`<a class="${c}" href="#${esc(to)}">${icon(i)}${esc(s)}</a>`
const plural=(n,one,many)=>n+' '+(n===1?one:many)
const badge=t=>`<span class="badge ${['Aprobada','Activa','Confirmada','Verificada','Inscrito'].includes(t)?'ok':['Pendiente','En revisión','Pausada','Recibida'].includes(t)?'wait':['Retirada','Rechazada','No seleccionada','Suspendido'].includes(t)?'stop':''}">${esc(t)}</span>`
const initials=n=>esc(n.split(' ').slice(0,2).map(t=>t[0]).join('').toUpperCase()),avatar=u=>`<span class="${u.role==='C'?'avatar':'bubble b'+u.id%3}">${initials(u.name)}</span>`
const brand=()=>`<a href="${me?'#home':'../'}" class="brand">ULEAM<span>Empleo y Centro<br>de Negocios</span></a>`
const head=(t,p='',a='')=>`<div class="between"><div class="stack tight"><h1>${esc(t)}</h1>${p?`<p>${esc(p)}</p>`:''}</div>${a}</div>`
const box=(title,html,a='',c='paper')=>`<section class="stack ${c}">${title?`<div class="between"><h2>${esc(title)}</h2>${a}</div>`:''}${html}</section>`
const empty=(t,p,l='')=>`<div class="paper stack empty">${icon('inbox')}<h2>${esc(t)}</h2><p>${esc(p)}</p>${l}</div>`
const stats=rows=>`<div class="stats">${rows.map(([n,t])=>`<div class="stat"><small>${esc(t)}</small><b>${n}</b></div>`).join('')}</div>`
const item=(t,p,a='',lead='')=>`<div class="item">${lead}<div><strong>${esc(t)}</strong>${p?`<p>${esc(p)}</p>`:''}</div>${a}</div>`
const actions=(...a)=>`<div class="actions">${a.join('')}</div>`,secondary='btn secondary'
const field=(name,title,value='',type='text',options=[],extra='')=>{
const id=`id="f-${name}" name="${name}" ${extra}`
const control=type==='select'?`<select ${id}>${options.map(v=>`<option ${v===value?'selected':''}>${esc(v)}</option>`).join('')}</select>`
:type==='textarea'?`<textarea ${id}>${esc(value)}</textarea>`
:type==='password'?`<span class="reveal"><input ${id} type="password" value="${esc(value)}"><button type="button" data-act="show" aria-pressed="false" aria-label="Mostrar contraseña">${icon('eye')+icon('eye-off')}</button></span>`
:`<input ${id} type="${type}" ${type==='file'?'':`value="${esc(value)}"`}>`
return `<div class="field"><label for="f-${name}">${esc(title)}</label>${control}<small class="err" id="err-${name}" role="alert"></small></div>`}
// El registro ya muestra su avance por pasos; los demás formularios llevan su propia barra.
const stepped=n=>['register','documents'].includes(n)||n==='verify'&&!draft.recovery
const fill='<div class="fill" role="progressbar" aria-label="Campos completos" aria-valuemin="0"></div>'
const form=(n,body,s,more='',i='arrow-right',c='btn')=>`<form novalidate class="stack" data-form="${n}">${stepped(n)?'':fill}${body}<div class="actions"><button type="submit" class="${c}">${i==='arrow-right'?s+icon(i):icon(i)+s}</button>${more}</div></form>`
const choices=(n,l,v,opts)=>field(n,l,v,'select',opts)
const menu={P:[['jobs','Empleos'],['directory','Empresas'],['help','Ayuda']],C:[['home','Mi inicio','layout-dashboard'],['jobs','Buscar empleo','search'],['saved','Guardados','bookmark'],['apps','Postulaciones','briefcase-business'],['profile','Mi perfil','user-round'],['directory','Empresas','building-2'],['events','Eventos','calendar-days']],E:[['home','Resumen','layout-dashboard'],['vacancies','Mis vacantes','briefcase-business'],['ats','Selección','columns-3'],['company','Verificación','badge-check']],A:[['home','Indicadores','chart-pie'],['users','Usuarios','users'],['checks','Empresas','building-2'],['moderate','Vacantes','briefcase-business'],['applications','Postulaciones','file-text'],['reports','Reportes','chart-column']]}
const pendingCompany=()=>me?.role==='E'&&me.status!=='Aprobada'
const parents={job:'jobs',apply:'jobs',track:'apps',cv:'profile',edit:'profile',event:'events',create:'vacancies',preview:'vacancies',manage:'vacancies',review:'ats',person:'users',check:'checks',mod:'moderate'}
const section=()=>pendingCompany()?'company':parents[path]||path
const entries=()=>menu[me?.role||'P'].filter(([r])=>!pendingCompany()||r==='company')
const nav=()=>entries().map(([r,t,i])=>{let on=r===section();return `<a class="navlink${on?' active':''}" href="#${r}" ${on?'aria-current="page"':''}>${icon(i)}${t}</a>`}).join('')
const back=()=>{let up=entries().find(([r])=>r===parents[path]);return up?link('Volver a '+up[1].toLowerCase(),up[0],'arrow-left'):''}
const loginActions=()=>actions(link('Crear cuenta','register'),link('Elegir rol','login','','btn'))
const who=()=>`<div class="who row">${avatar(me)}<div class="grow"><b>${esc(me.name)}</b><br><small>${esc(me.kind)}</small></div></div>${link('Ayuda','help','circle-help','navlink')}${btn('Cerrar sesión','logout','log-out','navlink')}`
const tourBtn=()=>btn('Iniciar tour','guide','','btn secondary')
const menuBtn=btn('Menú','menu','menu','mobile btn secondary')
const publicHeader=()=>`<header class="publicbar"><div class="wrap between">${brand()}<nav class="desktop" aria-label="Principal">${nav()}</nav><div class="desktop">${loginActions()}</div>${menuBtn}</div></header>`
const unique=k=>['Todas',...new Set(db.jobs.filter(live).flatMap(j=>k==='skills'?j[k].split(',').map(x=>x.trim()):j[k]))]
function search(){return `<form class="paper stack" data-form="search" role="search"><div class="search"><label>${icon('search')}<input id="f-q" name="q" aria-label="Cargo, empresa o habilidad" placeholder="Cargo, empresa o habilidad" value="${esc(filters.q)}"></label><button class="btn">Buscar</button></div><div class="filters">${[['city','Ubicación'],['mode','Modalidad'],['type','Contrato'],['skills','Competencia']].map(([k,l])=>choices(k,l,filters[k]||'Todas',unique(k))).join('')}${Object.keys(filters).length?btn('Limpiar','clear','x','link'):''}</div></form>`}
const passRules=[['10 caracteres',/.{10}/],['Una mayúscula',/[A-Z]/],['Una minúscula',/[a-z]/],['Un número',/\d/],['Un símbolo',/[^a-zA-Z0-9\s]/]]
const password=(strict=true)=>field('pass','Contraseña','','password',[],`autocomplete="${strict?'new':'current'}-password"`)+(strict?`<ul class="rules" id="reglas">${passRules.map(([t])=>`<li data-rule>${icon('check')}${t}<span class="sr" hidden> (listo)</span></li>`).join('')}</ul>`:'')
const demos=[[0,'user-round','Busca ofertas, postula y sigue tu proceso.'],[1,'building-2','Publica vacantes y evalúa candidaturas.'],[2,'shield-check','Verifica empresas y modera ofertas.']]
function login(){return `<div class="auth"><aside><p class="lema">Recorre la plataforma por dentro.</p><p>Tres roles con datos ficticios. No necesitas crear una cuenta.</p></aside><section class="stack">${head('Elige un rol','Los cambios se guardan solo en este navegador.')}<div class="stack tight">${demos.map(([n,i,p])=>`<button type="button" class="option" data-act="demo:${n}">${icon(i)}<span class="grow"><strong>${roles[user(n).role]}</strong><small>${p}</small></span>${icon('arrow-right')}</button>`).join('')}</div><details><summary>Ver una empresa pendiente o rechazada</summary>${actions(btn('Pendiente','demo:5','',secondary),btn('Rechazada','demo:6','',secondary))}</details><details ${part==='correo'?'open':''}><summary>Entrar con correo y contraseña</summary><div>${form('login',field('email','Correo electrónico','','email',[],'autocomplete="email"')+password(false),'Iniciar sesión',link('Olvidé mi contraseña','recover'))}</div></details></section></div>`}
const progress=(n,e)=>{const steps=['Perfil','Datos','Código'].concat(e?'Documentos':[]);return `<ol class="progress fill" aria-label="Avance del registro">${steps.map((t,i)=>`<li class="${i<n-1?'done':i===n-1?'now':''}" ${i===n-1?'aria-current="step"':''}><span>${t}</span></li>`).join('')}</ol><small>${n>1?`Paso ${n} de ${steps.length}. `:''}Usa solo datos ficticios.</small>`}
const policies=[['terms','Acepto los términos y condiciones','Simulación académica. No ingreses información personal real. Los servicios básicos son gratuitos para graduados.'],['privacy','Autorizo el uso de mis datos personales','La coordinación de empleo ULEAM gestiona perfiles y selección bajo principios de la LOPDP. Solo se comparte la hoja de vida con la empresa seleccionada al confirmar. Los nombres de los archivos y datos de prueba se conservan en este navegador hasta restablecer la demo. No subimos documentos a un servidor. Solicita acceso, rectificación, eliminación o retiro del consentimiento a privacidad@example.org (contacto simulado).']]
const consent=()=>policies.map(([k,t,p])=>`<div class="policy"><label class="check"><input type="checkbox" name="${k}">${t}</label><details><summary>Leer el texto v1.0</summary><p>${p}</p></details><small class="err" id="err-${k}" role="alert"></small></div>`).join('')
const wizard=html=>`<section class="form paper stack">${html}</section>`
function register(){
if(!['C','G','E'].includes(part))return wizard(progress(1)+head('Crea tu cuenta','Elige tu perfil para comenzar.')+[['C','Estudiante','Busca pasantías y tu primer empleo.','book-open'],['G','Graduado','Accede gratis a las ofertas y genera tu hoja de vida.','graduation-cap'],['E','Empresa','Publica vacantes y gestiona candidaturas.','building-2']].map(([k,t,p,i])=>`<a class="option" href="#register/${k}">${icon(i)}<span class="grow"><strong>${t}</strong><small>${p}</small></span>${icon('arrow-right')}</a>`).join(''))
let e=part==='E',v=draft.kind===part?draft:{}
return wizard(progress(2,e)+head(e?'Datos de la empresa':part==='G'?'Registro de graduado':'Registro de estudiante','',btn('Cargar ejemplo','sample','wand','link'))+form('register',`<div class="fields">${field('name',e?'Razón social':'Nombre completo',v.name,'text',[],`autocomplete="${e?'organization':'name'}"`)}${field(e?'ruc':'ced',e?'RUC':'Cédula',e?v.ruc:v.ced,'text',[],'inputmode="numeric"')}${field('email','Correo electrónico',v.email,'email',[],'autocomplete="email"')}${field('phone','Celular',v.phone,'tel',[],'autocomplete="tel"')}${e?field('url','Sitio web',v.url,'url'):field('career','Carrera',v.career)+field('level',part==='G'?'Año de graduación':'Semestre',v.level)}</div>`+password()+consent(),'Enviar código',link('Cambiar perfil','register')))}
function card(j,chosen=false){let u=user(j.owner);return `<article class="paper stack job ${chosen?'chosen':''}"><div class="row">${avatar(u)}<div class="grow"><b>${esc(u.name)}</b></div>${saveBtn(j)}</div><div class="stack tight"><h2><a href="#job/${j.id}" ${chosen?'aria-current="true"':''}>${esc(j.title)}</a></h2><p>${esc(j.city)} · ${esc(j.mode)}</p></div><div class="between"><strong>USD ${esc(j.salary)}</strong><span class="tag">${esc(j.type)}</span></div></article>`}
function saveBtn(j){return me&&me.role!=='C'?'':`<button class="save" data-act="save:${j.id}" aria-label="Guardar ${esc(j.title)}" aria-pressed="${!!me?.saved.includes(j.id)}">${icon('bookmark')}</button>`}
function jobContent(j){let u=user(j.owner),a=db.apps.find(a=>a.job===j.id&&a.user===me?.id)
return `<div class="between"><div class="row">${avatar(u)}<b>${esc(u.name)}</b>${badge('Verificada')}</div>${saveBtn(j)}</div><h2>${esc(j.title)}</h2><p>${esc(j.city)} · ${esc(j.mode)} · ${esc(j.type)}</p><span class="salary">USD ${esc(j.salary)} al mes</span>${live(j)?me&&me.role!=='C'?`<p>Para postular, entra con el rol de candidato.</p>${btn('Entrar como candidato','as:'+j.id,'user-round',secondary)}`:link(a?'Ver mi postulación':me?'Postularme':'Iniciar sesión para postular',a?'track/'+a.id:'apply/'+j.id,'arrow-up-right','btn'):badge(j.status)}<hr><h3>Responsabilidades</h3><p>${esc(j.description)}</p><h3>Competencias</h3><div class="row">${j.skills.split(',').map(s=>`<span class="tag">${esc(s)}</span>`).join('')}</div><small>Vigente del ${esc(j.start)} al ${esc(j.end)}</small>`}
function jobs(saved=false){let list=db.jobs.filter(j=>live(j)&&(!saved||me.saved.includes(j.id))),norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
list=list.filter(j=>Object.entries(filters).every(([k,v])=>k==='q'?norm([j.title,user(j.owner).name,j.skills,j.description].join(' ')).includes(norm(v)):k==='skills'?norm(j.skills).includes(norm(v)):j[k]===v))
let j=list.find(j=>j.id===selected)||list[0]
if(saved&&!me.saved.length)return head('Empleos guardados')+empty('Todavía no guardas ofertas','Toca el marcador de una oferta para encontrarla aquí después.',link('Buscar empleo','jobs','search','btn'))
return head(saved?'Empleos guardados':'Buscar empleo','Solo empresas verificadas por la ULEAM.')+search()+`<b data-count>${plural(list.length,'resultado','resultados')}</b>`+(j?`<div class="jobs"><div class="stack tight">${list.map(x=>card(x,x===j)).join('')}</div><section class="paper stack detail">${jobContent(j)}</section></div>`:empty('No encontramos coincidencias','Prueba otro filtro o consulta el catálogo completo.',btn('Ver todas','all')))}
const profileFields={contact:[['name','Nombre completo'],['city','Ciudad'],['phone','Celular']],study:[['career','Carrera'],['edu','Formación académica']],work:[['experience','Experiencia o proyectos']],skills:[['skills','Competencias separadas por comas'],['languages','Idiomas']]}
const percent=u=>Math.round((Object.values(profileFields).flat().filter(([k])=>u[k]).length+Number(u.certs.length>0))*100/9)
const profileMeter=u=>`<div class="between"><b>Perfil profesional</b><b>${percent(u)} %</b></div><div class="meter"><span style="width:${percent(u)}%"></span></div>`
function profile(){return `<div class="profilehead row">${avatar(me)}<div class="grow"><h1>${esc(me.name)}</h1><p>${esc(me.career)} · ${esc(me.city)}</p></div>${link('Ver hoja de vida','cv','file-text','btn')}</div><div class="split"><div class="paper rows">${Object.entries(profileFields).map(([k,fields])=>`<section><h2>${({contact:'Contacto',study:'Formación',work:'Trayectoria',skills:'Habilidades'})[k]}</h2><div class="stack">${fields.map(([n,l])=>`<div><small>${l}</small><p>${esc(me[n]||'Por completar')}</p></div>`).join('')}</div>${link('Editar','edit/'+k,'pencil')}</section>`).join('')}</div><aside class="stack">${box('',profileMeter(me))}${box('Certificados',me.certs.map((s,i)=>item(s,'PDF',btn('Quitar','delcert:'+i,'x','link'))).join('')+form('cert',field('cert','PDF de hasta 5 MB','','file',[],'accept=".pdf"')+'<small>Solo se guarda el nombre en esta demo.</small>','Añadir certificado','','upload'))}</aside></div>`}
const cvRows=u=>[['Contacto',[u.email,u.phone,u.city].filter(Boolean).join(' · ')],['Formación',[u.career,u.edu].filter(Boolean).join(' · ')],['Experiencia',u.experience],['Competencias',u.skills],['Idiomas',u.languages],['Certificados',u.certs.join(', ')]].filter(([,v])=>v)
const cv=u=>`<article class="paper cv stack"><h2>${esc(u.name)}</h2>${cvRows(u).map(([t,p])=>`<hr><div class="stack tight"><h3>${t}</h3><p>${esc(p)}</p></div>`).join('')}</article>`
function pdf(u){const doc=new jspdf.jsPDF();let y=26;function line(t,s,color){doc.setFontSize(s);doc.setTextColor(color);for(let z of doc.splitTextToSize(t,166)){if(y>275){doc.addPage();y=26}doc.text(z,22,y);y+=s*.5}y+=3}line('ULEAM   /   HOJA DE VIDA',11,'#C8102E');line(u.name,23,'#172331');for(let [k,v] of cvRows(u)){y+=5;line(k,13,'#9E1230');line(v,11,'#182230')}doc.save('Hoja-de-vida-ULEAM.pdf')}
function timeline(a){let j=job(a.job);return head(j.title,user(j.owner).name,link('Ver vacante','job/'+j.id,'arrow-up-right'))+`<div class="split">${box('Historial',`<ol class="timeline">${a.history.map(([t,d])=>`<li class="${t==='No seleccionada'?'stop':t==='Asistencia confirmada'?'ok':''}"><b>${esc(t)}</b><p>${esc(d)}</p></li>`).join('')}</ol>`)}${box('Estado actual',`<div>${badge(dates[a.state])}</div>`+(a.state===1?`<b>${esc(a.when)}</b>`+(a.ok?badge('Confirmada'):btn('Confirmar asistencia','attend:'+a.id)):a.state===0?'<p>La empresa revisará tu perfil.</p>':'<p>El proceso ha finalizado.</p>'))}</div>`}
function appList(list){return list.length?list.map(a=>item(job(a.job).title,user(job(a.job).owner).name,actions(badge(dates[a.state]),link('Historial','track/'+a.id,'arrow-right')),avatar(user(job(a.job).owner)))).join(''):empty('Sin postulaciones','Busca una oportunidad para comenzar.',link('Buscar empleo','jobs'))}
function candidate(){let list=db.apps.filter(a=>a.user===me.id),active=list.filter(a=>a.state!==2),full=percent(me)===100
return head('Hola, '+me.name.split(' ')[0],'Tus procesos y lo próximo en tu agenda.',link('Buscar empleo','jobs','search','btn'))+`<div class="split"><div class="stack">${box('Postulaciones activas',appList(active),link('Ver todas','apps'))}${box('Ofertas para ti',`<div class="duo">${db.jobs.filter(j=>live(j)&&!list.some(a=>a.job===j.id)).slice(0,2).map(j=>card(j)).join('')}</div>`,'','')}</div><aside class="stack">${box('',profileMeter(me)+`<p>${full?'Tu perfil está listo para compartir.':'Completa tus datos y acredita tus competencias.'}</p>`+(full?'':link('Completar perfil','profile','user-round',secondary)))}${box('Próximo evento',eventRow(0))}</aside></div>`}
function eventRow(i){let [d,n,l,m]=events[i];return `<div class="stack tight"><span class="eventdate">${d} 2026</span><h2>${esc(n)}</h2><p>${l} · ${m}</p>${me.events.includes(i)?badge('Inscrito'):''}${link('Ver evento','event/'+i,'arrow-right')}</div>`}
function company(){
let u=me,approved=u.status==='Aprobada'
return head('Verificación',u.name,badge(u.status))+`<div class="split">${box('Información fiscal',item('RUC',u.ruc)+item('Contacto',u.email)+u.docs.map((d,i)=>item(i?'Nombramiento':'Registro tributario',d)).join(''))}${box('Estado de revisión',`<p>${approved?'La empresa puede publicar ofertas.':'La revisión tarda un máximo de 48 horas laborables. Solo las empresas aprobadas pueden publicar.'}</p>`+(u.status==='Rechazada'?`<div class="note bad">${esc(u.reason)}</div>`+form('retry',field('doc','Sustituir '+(u.which||'nombramiento')+' · PDF de hasta 5 MB','','file'),'Reenviar a revisión','','send'):''))}</div>`}
function vacancyRows(){return mine().map(j=>item(j.title,j.mode+' · '+plural(db.apps.filter(a=>a.job===j.id).length,'postulación','postulaciones'),actions(badge(j.status),link('Detalle','manage/'+j.id,'arrow-right')))).join('')||empty('Sin vacantes','Publica tu primera oportunidad.',link('Crear vacante','create'))}
function companyHome(){let list=received(),todo=list.filter(a=>!a.state);return head(me.name,'Lo que espera tu decisión hoy.',link('Crear vacante','create','plus','btn'))+
stats([[mine().filter(live).length,'Vacantes activas'],[list.length,'Postulaciones'],[todo.length,'Por evaluar'],[list.filter(a=>a.state===1).length,'Entrevistas']])+`<div class="split">${box('Por evaluar',todo.map(a=>{let u=a.snapshot||user(a.user);return item(u.name,job(a.job).title,link('Evaluar','review/'+a.id,'arrow-right'),avatar(u))}).join('')||'<p>No tienes candidaturas pendientes.</p>',link('Ver tablero','ats'))}${box('Entrevistas',list.filter(a=>a.state===1).map(a=>item((a.snapshot||user(a.user)).name,a.when,link('Ver','review/'+a.id,'arrow-right'))).join('')||'<p>No tienes entrevistas agendadas.</p>')}</div>`}
function create(j={}){let v=draft.form==='job'&&draft.job===part?draft:j
return head(j.title?'Editar vacante':'Crear vacante','Paso 1 de 2. Información del puesto.')+form('job',box('',`<div class="fields">${field('title','Cargo',v.title)+field('city','Ubicación',v.city)+choices('mode','Modalidad',v.mode,['Presencial','Híbrido','Remoto'])+choices('type','Contrato',v.type,['Tiempo completo','Medio tiempo','Pasantía'])+field('salary','Salario mensual en USD',v.salary,'text',[],'inputmode="decimal"')+field('skills','Competencias',v.skills)+field('start','Inicio',flip(v.start),'date')+field('end','Cierre',flip(v.end),'date')}</div>`+field('description','Responsabilidades',v.description,'textarea')),'Revisar',actions(btn('Cargar ejemplo','sample','','link'),link('Cancelar','vacancies')))}
function board(){return head('Selección de talento','Selecciona una candidatura para consultar su perfil y cambiar la etapa.')+`<nav class="tabs" aria-label="Filtrar por vacante">${[['Todas','ats',!part],...mine().map(j=>[j.title,'ats/'+j.id,j.id===id])].map(([t,to,on])=>`<a href="#${to}" ${on?'aria-current="true"':''}>${esc(t)}</a>`).join('')}</nav>`+`<div class="board">${dates.map((s,i)=>{let arr=received().filter(a=>a.state===i&&(!part||a.job===id));return box(s+' · '+arr.length,arr.map(a=>{let u=a.snapshot||user(a.user);return box('',`<div class="row">${avatar(u)}<b>${esc(u.name)}</b></div><p>${esc(job(a.job).title)}</p><small>${esc(u.skills||'Sin competencias')}</small>${a.ok?badge('Confirmada'):''}`+link('Evaluar perfil','review/'+a.id,'arrow-right'))}).join('')||'<p>Sin candidaturas en esta etapa.</p>','','lane')}).join('')}</div>`}
function review(a){return head('Evaluar candidatura',job(a.job).title)+`<div class="split">${cv(a.snapshot||user(a.user))}${box('Cambiar etapa',`<div>${badge(dates[a.state])}</div>`+form('stage',choices('stage','Nuevo estado',dates[a.state],dates)+field('when','Fecha y hora de entrevista',a.when||'16/12/2026 · 10:00 · Virtual'),'Revisar decisión'))}</div>`}
function chart(list){let f=i=>list.filter(a=>a.state===i).length
return box('Postulaciones por etapa',list.length?`<div class="bar" aria-hidden="true">${dates.map((_,i)=>f(i)?`<span class="s${i}" style="flex:${f(i)}"></span>`:'').join('')}</div><ul class="legend">${dates.map((t,i)=>`<li><i class="s${i}"></i>${t}<b>${f(i)}</b></li>`).join('')}</ul>`:'<p>No hay postulaciones.</p>')}
function table(type){let s=tableState[type]||={q:'',filter:'Todos',page:0,asc:true},base=({users:db.users.map(u=>[u.name,u.kind,u.blocked?'Suspendido':'Activo',link('Gestionar','person/'+u.id)]),checks:db.users.filter(u=>u.role==='E').map(u=>[u.name,u.ruc,u.status,link('Revisar','check/'+u.id)]),moderate:db.jobs.map(j=>[j.title,user(j.owner).name,j.status,link('Moderar','mod/'+j.id)]),applications:db.apps.map(a=>[user(a.user).name,job(a.job).title,dates[a.state],btn('Historial','history:'+a.id,'','link')])})[type]
let cols=({users:['Usuario','Perfil'],checks:['Empresa','RUC'],moderate:['Vacante','Empresa'],applications:['Candidato','Puesto']})[type].concat('Estado','Acción')
let rows=base.filter(r=>r.slice(0,2).join(' ').toLowerCase().includes(s.q.toLowerCase())&&(s.filter==='Todos'||s.filter===r[2])).sort((a,b)=>a[0].localeCompare(b[0])*(s.asc?1:-1))
let pages=Math.max(1,Math.ceil(rows.length/4));s.page=Math.min(s.page,pages-1)
return box('',`<form novalidate class="filters" data-form="table"><div class="wide">${field('q','Buscar por '+cols.slice(0,2).join(' o ').toLowerCase().replace('ruc','RUC'),s.q)}</div>${choices('filter','Estado',s.filter,['Todos',...new Set([...base.map(r=>r[2]),...(s.filter==='Todos'?[]:[s.filter])])])}<button class="btn">Buscar</button>${s.q||s.filter!=='Todos'?btn('Limpiar','resettable','x','link'):''}</form><div class="between"><small data-count>${plural(rows.length,'resultado','resultados')}</small>${btn(s.asc?'Orden A a Z':'Orden Z a A','sort','arrow-up-down','link')}</div><table><thead><tr>${cols.map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${rows.slice(4*s.page,4*s.page+4).map(r=>`<tr>${r.map((v,i)=>i?`<td data-title="${cols[i]}">${i===3?v:i===2?badge(v):esc(v)}</td>`:`<th scope="row" data-title="${cols[0]}">${esc(v)}</th>`).join('')}</tr>`).join('')}</tbody></table>${pages>1?`<div class="pages">${btn('Anterior','prev','',secondary,s.page?'':'disabled')}<small>Página ${s.page+1} de ${pages}</small>${btn('Siguiente','next','',secondary,s.page<pages-1?'':'disabled')}</div>`:''}`)}
function admin(){let p=db.users.filter(u=>u.status==='Pendiente')
return head('Resumen de actividad','Empresas por revisar y movimiento de la bolsa de empleo.')+stats([[db.users.length,'Usuarios'],[p.length,'Empresas pendientes'],[db.jobs.filter(live).length,'Ofertas visibles'],[db.apps.length,'Postulaciones']])+`<div class="split">${box('Empresas por revisar',p.map(u=>item(u.name,'RUC '+u.ruc,link('Revisar','check/'+u.id,'arrow-right'),avatar(u))).join('')||'<p>No hay solicitudes pendientes.</p>')}${chart(db.apps)}</div>${box('Actividad reciente',db.logs.slice(0,5).map(l=>item(l,'')).join(''))}`}
function reports(){let count=(title,of)=>{let map={};for(let a of db.apps){let k=of(a)||'Sin dato';map[k]=(map[k]||0)+1}return box(title,Object.entries(map).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<div><div class="between"><b>${esc(k)}</b>${n} / ${db.apps.length}</div><div class="meter"><span class="s0" style="width:${100*n/db.apps.length}%"></span></div></div>`).join(''))}
return head('Reportes','Se cuentan postulaciones, no personas únicas.')+`<div class="duo">${count('Por carrera',a=>user(a.user).career)}${count('Por vacante',a=>job(a.job).title)}</div>`}
function check(u){return head(u.name,'Expediente empresarial',badge(u.status))+`<div class="split">${box('Identificación',item('RUC',u.ruc)+item('Correo',u.email)+item('Sitio web',u.url||'https://example.org')+u.docs.map((s,i)=>item(i?'Nombramiento':'RUC',s,btn('Revisar','doc:'+i,'file-text','link'))).join('')+'<small>Los documentos son fichas simuladas del expediente.</small>')}${box('Decisión',u.status==='Pendiente'?btn('Aprobar empresa','approve','check','btn approve')+'<hr>'+form('reject',choices('which','Documento observado','Nombramiento',['Nombramiento','RUC'])+field('reason','Motivo del rechazo','','textarea'),'Rechazar solicitud','','x'):`<p>${esc(u.reason||'Empresa verificada.')}</p>`)}</div>`}
function page(){
let j=job(id),a=db.apps[id],u=user(id),e=events[id]
if(path==='help')return wizard(head('Centro de ayuda')+[['¿Cómo postulo?','Entra como candidato, busca una oferta, revisa tu hoja de vida y confirma el envío.'],['¿Cómo publico?','Registra tu empresa y espera su aprobación en un máximo de 48 horas laborables.'],['¿Cómo pruebo los roles?','Cierra sesión y usa una cuenta de demostración en el mismo navegador. Los cambios se guardan localmente.'],['Contacto','ayuda@example.org · Atención simulada']].map(([t,p])=>`<details><summary>${t}</summary><p>${p}</p></details>`).join('')+link('Privacidad','legal')+btn('Restablecer demo','reset','','link'))
if(path==='legal')return wizard(head('Términos y privacidad','Versión 1.0')+policies.map(([,t,p],i)=>`<h2>${['Términos y condiciones','Política de uso de datos'][i]}</h2><p>${p}</p>`).join('')+link('Volver al inicio','home'))
if(!me||me.role==='C'||['jobs','job','directory'].includes(path)){
if(path==='jobs'||path==='saved'&&me)return jobs(path==='saved')
if(path==='directory')return head('Empresas verificadas','Directorio de organizaciones aprobadas')+`<div class="grid">${db.users.filter(u=>u.role==='E'&&u.status==='Aprobada'&&!u.blocked).map(u=>box('',avatar(u)+`<h2>${esc(u.name)}</h2><p>${esc(u.city)} · ${plural(db.jobs.filter(j=>j.owner===u.id&&live(j)).length,'oferta activa','ofertas activas')}</p>`+link('Ver oportunidades','companyjobs/'+u.id,'arrow-right'))).join('')}</div>`
if(path==='job'&&j&&(live(j)||me&&db.apps.some(a=>a.user===me.id&&a.job===id)))return head('Detalle de la oferta')+box('',jobContent(j))
}
if(!me){if(path==='home'||path==='login')return login()
if(path==='register')return register()
if(path==='recover')return wizard(head('Recuperar acceso','Simulación local con un código de prueba.')+form('recover',field('email','Correo electrónico'),'Solicitar código',link('Cancelar','login')))
if(path==='verify'&&draft.email)return wizard((draft.recovery?'':progress(3,draft.kind==='E'))+head('Verifica tu correo',draft.email)+`<div class="note">Código simulado: 482016</div>`+form('verify',field('code','Código de seis dígitos')+(draft.recovery?password():''),'Confirmar',link('Volver',draft.recovery?'recover':'register/'+draft.kind)))
if(path==='documents'&&draft.email)return wizard(progress(4,true)+head('Acredita la empresa','Solo documentos ficticios. PDF de hasta 5 MB cada uno.')+form('documents',field('rucFile','Registro tributario','','file')+field('doc','Nombramiento','','file')+field('logo','Logo opcional · JPG o PNG de hasta 2 MB','','file',[],'data-optional'),'Enviar solicitud',link('Cancelar','register/E')))
}
if(me?.role==='C'){
if(path==='home')return candidate()
if(path==='profile')return profile()
if(path==='edit'&&Object.hasOwn(profileFields,part))return wizard(head('Editar perfil')+form('edit',profileFields[part].map(([k,l])=>field(k,l,me[k],k==='experience'?'textarea':'text')).join(''),'Guardar cambios',link('Cancelar','profile'),'check'))
if(path==='cv')return head('Hoja de vida','Así la recibe la empresa cuando postulas.',btn('Descargar PDF','pdf','download'))+cv(me)
if(path==='apps')return head('Mis postulaciones')+stats(dates.map((t,i)=>[db.apps.filter(a=>a.user===me.id&&a.state===i).length,t]))+box('',appList(db.apps.filter(a=>a.user===me.id).reverse()))
if(path==='track'&&a?.user===me.id)return timeline(a)
if(path==='apply'&&j&&live(j))return head('Revisa tu postulación',j.title+' · '+user(j.owner).name)+`<div class="split">${cv(me)}${box('Confirmar envío','<p>Compartirás estos datos y tu hoja de vida con la empresa.</p>'+btn('Enviar postulación','apply','send')+link('Cancelar','job/'+id))}</div>`
if(path==='events')return head('Ferias y eventos','Agenda de diciembre de 2026',link(part?'Ver todos':'Mis inscripciones',part?'events':'events/mine','calendar-days'))+`<div class="duo">${events.map((_,i)=>!part||me.events.includes(i)?box('',eventRow(i)):'').join('')}</div>`+(part&&!me.events.length?empty('Sin inscripciones','Consulta los eventos disponibles.',link('Ver eventos','events')):'')
if(path==='event'&&e)return wizard(head(e[1],e[5])+item(e[0]+' 2026 · '+e[4],e[2]+' · '+e[3])+(me.events.includes(id)?badge('Inscrito')+link('Ver inscripciones','events/mine'):btn('Inscribirme','event','calendar-plus')))
}
if(me?.role==='E'){
if(path==='company'||me.status!=='Aprobada')return company()
if(path==='home')return companyHome()
if(path==='vacancies')return head('Mis vacantes','',link('Crear vacante','create','plus','btn'))+box('',vacancyRows())
if(path==='create'&&(!part||j?.owner===me.id&&j.status!=='Retirada'))return create(j)
if(path==='preview'&&draft.form==='job')return wizard(head(draft.title,'Paso 2 de 2. Revisa antes de publicar.')+item(draft.mode+' · '+draft.city,draft.type+' · USD '+draft.salary)+item('Competencias',draft.skills)+item('Responsabilidades',draft.description)+item('Vigencia',draft.start+' – '+draft.end)+btn(draft.job?'Confirmar cambios':'Publicar vacante','publish')+link('Editar','create/'+draft.job))
if(path==='manage'&&j?.owner===me.id)return head(j.title,j.city+' · '+j.mode,badge(j.status))+box('',item('Descripción',j.description)+item('Vigencia',j.start+' – '+j.end)+item('Competencias',j.skills)+(j.status==='Retirada'?item('Motivo',j.reason):actions(link('Editar','create/'+id,'pencil',secondary),btn(j.status==='Activa'?'Pausar':'Reactivar','toggle','',secondary),link('Ver postulantes','ats/'+id,'users','btn'))))
if(path==='ats')return board()
if(path==='review'&&a&&job(a.job).owner===me.id)return review(a)
}
if(me?.role==='A'){
if(path==='home')return admin()
if(['users','checks','applications','moderate'].includes(path))return head(menu.A.find(x=>x[0]===path)[1])+table(path)
if(path==='reports')return reports()
if(path==='check'&&u?.role==='E')return check(u)
if(path==='person'&&u)return wizard(head(u.name,u.email)+item(u.kind,u.blocked?'Suspendido':'Activo')+(u.role==='A'?'':btn(u.blocked?'Reactivar usuario':'Suspender usuario','block',u.blocked?'check':'x')))
if(path==='mod'&&j)return wizard(head(j.title,user(j.owner).name,badge(j.status))+item('Descripción',j.description)+(j.status==='Retirada'?item('Motivo',j.reason):form('moderate',field('reason','Motivo de retirada','','textarea'),'Retirar publicación','','x')))
}
return empty('Página no disponible','Comprueba la sesión y los permisos.',link('Inicio','home'))}
function go(to){if(location.hash==='#'+to)render();else location.hash=to}
function render(){
$('dialog').close();me=user(db.current);[path,part='']=location.hash.slice(1).split('/');path=path||'home';id=part?Number(part):NaN
if(path==='area'||path==='companyjobs'){filters={q:path==='area'?decodeURIComponent(part):user(id)?.name||''};return go('jobs')}
if(path==='jobs'&&!me&&next.startsWith('apply/'))next='';if(!me&&path==='apply'){next='apply/'+id;return go('login')}
if(me&&['login','register','documents','verify','recover'].includes(path))return go('home')
let html=page(),start=path==='home'||path==='login'
$('#app').innerHTML=me?`<div class="account ${me.role==='A'?'admin':me.role==='E'?'company':'candidate'}"><aside class="sidebar stack">${brand()}<span class="eyebrow">${roles[me.role]}</span>${tourBtn()}<nav class="stack tight" aria-label="Principal">${nav()}</nav>${who()}</aside><div class="publicbar mobile"><div class="wrap between">${brand()}${tourBtn()}${menuBtn}</div></div><main tabindex="-1" id="contenido"><div class="stack">${back()}${html}</div></main></div>`:publicHeader()+`<main tabindex="-1" id="contenido" class="${start?'':'wrap stack pad'}">${start?'':back()}${html}</main>`
icons();document.title=($('h1')?.textContent||'Empleo')+' · ULEAM';$('#contenido').focus({preventScroll:true});window.scrollTo(0,0)
if(touring&&me)openGuide(guideStep)
}
// Redibuja la misma pantalla sin perder el lugar: mantiene el scroll, devuelve el foco al control y anuncia el resultado.
function redraw(){
let el=document.activeElement,key=el?.dataset.act?`[data-act="${el.dataset.act}"]`:el?.id?'#'+el.id:'',y=scrollY
render();scrollTo(0,y)
let next=key&&$(key);(next&&!next.disabled?next:$('#contenido')).focus({preventScroll:true})
$('#resultado').textContent=$('[data-count]')?.textContent||''}
let confirmAction
function modal(title,html,fn,yes='Confirmar'){confirmAction=fn;let d=$('dialog');d.className='';d.innerHTML=`<div class="stack"><div class="between"><h2 id="dialog-title">${esc(title)}</h2>${btn('Cerrar','close','x','link')}</div>${html}${fn?actions(btn(yes,'yes'),btn('Cancelar','close','',secondary)):''}</div>`;icons();d.showModal()}
const guideText={
C:{home:'En el inicio ves las postulaciones activas, cuánto llevas del perfil y el próximo evento.',jobs:'Buscas ofertas de empresas verificadas, guardas las que te interesan y postulas.',saved:'Aquí quedan las ofertas que marcaste con el marcador.',apps:'Sigues cada postulación. Si hay entrevista, confirmas la asistencia.',profile:'Completas tus datos, añades certificados y armas la hoja de vida en PDF.',directory:'Consultas las empresas ya aprobadas y cuántas ofertas tienen activas.',events:'Te inscribes a ferias y talleres. La inscripción se guarda en este navegador.'},
E:{home:'Ves vacantes activas, postulaciones por evaluar y entrevistas del día.',vacancies:'Creas una vacante, la editas, la pausas o la vuelves a mostrar.',ats:'Mueves cada candidatura entre Recibida, Entrevista y No seleccionada.',company:'Revisas el RUC, el nombramiento y si la empresa ya puede publicar.'},
A:{home:'Ves usuarios, empresas pendientes, ofertas visibles y el movimiento reciente.',users:'Consultas cada cuenta y puedes suspender o reactivar el acceso.',checks:'Aplicas el expediente: aprobar deja publicar; rechazar pide un motivo.',moderate:'Retiras una vacante para ocultarla de la búsqueda.',applications:'Revisas el historial de cada postulación.',reports:'Cuentas las postulaciones por carrera y por vacante.'}
}
function guideSteps(){
const intro=me.role==='E'&&me.status!=='Aprobada'
?'Esta empresa está '+me.status+'. Hasta que la aprueben, la barra solo muestra la verificación.'
:'Cada paso es una sección de la barra de este perfil.'
return [{title:'Perfil de '+roles[me.role],text:intro}].concat(entries().map(([to,title])=>({to,title,text:guideText[me.role][to]||'Abre esta sección desde la barra.'})))
}
function endGuide(){touring=false;cancelAnimationFrame(glide);$$('.tour-target').forEach(n=>n.classList.remove('tour-target'));$('#tour-root')?.remove()}
const edge=16,gap=14
function stops(target,ch){
const raw=target.getBoundingClientRect()
if(raw.height<8||target.closest('.sidebar'))return [scrollY]
const absTop=raw.top+scrollY,h=raw.height,maxScroll=Math.max(0,document.documentElement.scrollHeight-innerHeight)
const clamp=y=>Math.min(maxScroll,Math.max(0,y))
if(target.querySelector('.pin')&&h>innerHeight*1.4)return [clamp(absTop+h-innerHeight)]
const room=innerHeight-edge*2-ch-gap
if(h<=room)return [clamp(absTop-Math.max(edge,(innerHeight-(h+gap+ch))/2))]
const leftover=innerHeight-edge-h
if(leftover>=ch+gap)return [clamp(absTop-edge)]
return [clamp(absTop-edge),clamp(absTop-(innerHeight-edge-ch-gap-h))]
}
function glideTo(points){
cancelAnimationFrame(glide)
const path=[scrollY,...points]
if(matchMedia('(prefers-reduced-motion: reduce)').matches){scrollTo(0,path.at(-1));return}
const legs=[]
for(let i=0;i<path.length-1;i++)if(Math.abs(path[i+1]-path[i])>=2)legs.push([path[i],path[i+1]])
if(!legs.length)return
const distance=legs.reduce((sum,[a,b])=>sum+Math.abs(b-a),0)
const duration=Math.min(2400,Math.max(1100,distance*0.8)),t0=performance.now(),ease=t=>(1-Math.cos(Math.PI*t))/2
const tick=now=>{
const p=Math.min(1,(now-t0)/duration)
let left=ease(p)*distance,y=legs.at(-1)[1]
for(const [a,b] of legs){const span=Math.abs(b-a);if(left<=span){y=a+(b-a)*(span?left/span:1);break}left-=span}
scrollTo(0,y)
if(p<1)glide=requestAnimationFrame(tick)
}
glide=requestAnimationFrame(tick)
}
function tourAnchor(current){
const main=$('#contenido')
if(!current?.to){const side=$('.sidebar');if(side&&side.getBoundingClientRect().width>40)return side}
return main||document.querySelector(`nav a[href="#${current?.to}"]`)
}
function tourSpot(target,card){
const raw=target.getBoundingClientRect(),ch=card?.offsetHeight||210,cw=card?.offsetWidth||Math.min(420,innerWidth-32)
const visTop=Math.max(edge,raw.top),visBottom=Math.min(innerHeight-edge,raw.bottom)
const visLeft=Math.max(edge,raw.left),visRight=Math.min(innerWidth-edge,raw.right)
const below=innerHeight-edge-visBottom,above=visTop-edge
let cardTop,cardLeft=Math.min(Math.max(edge,raw.left),innerWidth-cw-edge)
if(below>=ch+gap)cardTop=visBottom+gap
else if(above>=ch+gap)cardTop=visTop-ch-gap
else cardTop=below>=above?Math.max(edge,innerHeight-ch-edge):edge
let holeTop=visTop,holeBottom=visBottom,holeLeft=visLeft,holeRight=visRight
if(cardTop<holeBottom&&cardTop+ch>holeTop&&cardLeft<holeRight&&cardLeft+cw>holeLeft){
if(cardTop<=holeTop)holeTop=Math.min(holeBottom-48,cardTop+ch+gap)
else holeBottom=Math.max(holeTop+48,cardTop-gap)
}
if(holeBottom<holeTop+48)holeBottom=Math.min(innerHeight-edge,holeTop+48)
return {cardTop,cardLeft,rect:{top:holeTop,left:holeLeft,width:Math.max(48,holeRight-holeLeft),height:Math.max(48,holeBottom-holeTop)}}
}
function paintTour(){
const root=$('#tour-root'),current=guideSteps()[guideStep],target=tourAnchor(current),card=root?.querySelector('.tour-card')
if(!root||!target||!card)return
$$('.tour-target').forEach(n=>n.classList.remove('tour-target'));target.classList.add('tour-target')
const box=tourSpot(target,card),r=box.rect,w=innerWidth,h=innerHeight
const shades=[[0,0,w,r.top],[r.top,0,r.left,r.height],[r.top,r.left+r.width,Math.max(0,w-r.left-r.width),r.height],[r.top+r.height,0,w,Math.max(0,h-r.top-r.height)]]
root.querySelectorAll('.tour-shade').forEach((el,i)=>{const [top,left,width,height]=shades[i];Object.assign(el.style,{top:top+'px',left:left+'px',width:width+'px',height:height+'px'})})
const ring=root.querySelector('.tour-ring');Object.assign(ring.style,{top:r.top+'px',left:r.left+'px',width:r.width+'px',height:r.height+'px'})
Object.assign(card.style,{top:box.cardTop+'px',left:box.cardLeft+'px',visibility:'visible'})
}
function moveGuide(delta){
const steps=guideSteps(),i=Math.max(0,Math.min(guideStep+delta,steps.length-1))
guideStep=i;touring=true
const dest=steps[i].to
if(dest&&path!==dest)return go(dest)
openGuide(i)
}
function openGuide(step){
if(!me)return
const steps=guideSteps(),i=Math.max(0,Math.min(step??0,steps.length-1)),current=steps[i]
guideStep=i;touring=true;confirmAction=null
const anchor=tourAnchor(current)
let root=$('#tour-root');if(!root){root=document.createElement('div');root.id='tour-root';document.body.appendChild(root)}
root.innerHTML=`<div class="tour-shade"></div><div class="tour-shade"></div><div class="tour-shade"></div><div class="tour-shade"></div><div class="tour-ring"></div><div class="tour-card" role="dialog" aria-labelledby="dialog-title" style="visibility:hidden"><div class="stack"><div class="between"><h2 id="dialog-title" tabindex="-1">${esc(current.title)}</h2>${btn('Cerrar','guide:close','x','link')}</div><p>${esc(current.text)}</p><p class="eyebrow">${i+1} de ${steps.length}</p>${actions(i?btn('Anterior','guide:prev','arrow-left','btn secondary'):'',i<steps.length-1?btn('Siguiente','guide:next','arrow-right'):btn('Listo','guide:close','check'),btn('Cerrar tour','guide:close','','link'))}</div></div>`
icons();if(anchor)glideTo(stops(anchor,root.querySelector('.tour-card')?.offsetHeight||210));paintTour();requestAnimationFrame(paintTour);$('#dialog-title')?.focus({preventScroll:true})
}
function enter(n){if(user(n).blocked)return toast('La cuenta está suspendida.');db.current=n;save();draft={};filters={};tableState={};let target=user(n).role==='C'&&next?next:'home';next='';go(target)}
function update(msg,to,log=true){save(log?msg:null);toast(msg);go(to)}
async function digest(str){let buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(str));return Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,'0')).join('')}
function ced(s){if(!/^\d{10}$/.test(s)||+s.slice(0,2)<1||+s.slice(0,2)>24||+s[2]>5)return false;return [...s].reduce((sum,d,i)=>{let v=d*(i%2?1:2);return sum+v-(v>9?9:0)},0)%10===0}
function ruc(s){return /^\d{13}$/.test(s)&&+s.slice(0,2)>0&&+s.slice(0,2)<=24&&+s.slice(-3)>0&&(+s[2]<6?ced(s.slice(0,10)):s[2]==='9'||s[2]==='6'&&s[9]==='0')}
const date=s=>Date.parse(s)||0,flip=(s='')=>s.split(/[-/]/).reverse().join(s.includes('/')?'-':'/')
function validate(f,v){
let errors={},n=f.dataset.form
for(let el of f.elements){let k=el.name;if(!k)continue;let s=v[k],file=el.files?.[0]
if(el.type==='checkbox'){if(!el.checked)errors[k]='Marca esta casilla para continuar.'}
else if(el.type==='file'){if(!file){if(k!=='logo')errors[k]='Selecciona un PDF de prueba.'}else if(k==='logo'?!/\.jpe?g$|\.png$/i.test(file.name)||!['image/jpeg','image/png'].includes(file.type)||file.size>2097152:!file.name.toLowerCase().endsWith('.pdf')||file.type!=='application/pdf'||file.size>5242880)errors[k]=k==='logo'?'Elige JPG o PNG de hasta 2 MB.':'Elige un PDF de hasta 5 MB.'}
else if(!s&&k!=='q'&&k!=='when')errors[k]='Completa este campo.'
else if(k==='email'&&(s.length>120||s!==s.toLowerCase()||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)))errors[k]='Usa un correo válido en minúsculas de hasta 120 caracteres.'
else if(k==='ced'&&!ced(s))errors[k]='Ingresa 10 dígitos y revisa el dígito verificador de la cédula.'
else if(k==='ruc'&&!ruc(s))errors[k]='Ingresa un RUC de 13 dígitos con provincia, tipo y establecimiento válidos.'
else if(k==='phone'&&!/^09\d{8}$/.test(s))errors[k]='Escribe 10 dígitos que comiencen por 09.'
else if(k==='pass'&&n!=='login'&&!(s.length>=10&&/[A-Z]/.test(s)&&/[a-z]/.test(s)&&/\d/.test(s)&&/[^a-zA-Z0-9\s]/.test(s)))errors[k]='Usa mínimo 10 caracteres, mayúscula, minúscula, número y símbolo.'
else if(k==='url'&&!/^https:\/\/[^\s/]+\.[^\s]+$/.test(s))errors[k]='Escribe una dirección válida que empiece por https://.'
else if(k==='salary'&&(!/^\d+([.,]\d{1,2})?$/.test(s)||Number(s.replace(',','.'))<=0))errors[k]='Ingresa un valor mayor que cero con máximo dos decimales, por ejemplo 850,00.'
else if(['start','end'].includes(k)&&!date(s))errors[k]='Elige una fecha.'
else if(k==='end'&&date(s)<=date(v.start))errors[k]='El cierre debe ser posterior al inicio.'
else if(k==='code'&&s!=='482016')errors[k]='Ingresa el código de prueba 482016.'
else if(k==='when'&&v.stage===dates[1]&&!s)errors[k]='Indica fecha, hora y modalidad.'
}
return errors}
function showErrors(f,errors){for(let el of f.elements){if(!el.name)continue;let out=$('#err-'+el.name);if(out){out.textContent=errors[el.name]||'';el.setAttribute('aria-invalid',String(!!errors[el.name]));el.setAttribute('aria-describedby',out.id+(el.name==='pass'&&$('#reglas')?' reglas':''))}}f.elements.namedItem(Object.keys(errors)[0]||'_')?.focus()}
function createUser(){let {kind,hash,name,email,phone,city,career,level,ruc,url,docs}=draft,n=db.users.length,isE=kind==='E'
db.users.push({id:n,kind:isE?'Empresa':kind==='G'?'Graduado':'Estudiante',name,hash,email,phone,city:city||'Manta',career,edu:level?'ULEAM · '+level:'',ruc,url,docs:docs||[],role:isE?'E':'C',status:isE?'Pendiente':'Aprobada',saved:[],events:[],certs:[],consent:'v1.0 · '+now()});db.logs.unshift(name+' completó el registro');enter(n);toast(isE?'Solicitud enviada a revisión.':'Cuenta verificada. Bienvenido a ULEAM.')}
document.addEventListener('submit',async event=>{
event.preventDefault();let f=event.target,n=f.dataset.form,v=Object.fromEntries(new FormData(f));for(let k in v)if(typeof v[k]==='string'&&k!=='pass')v[k]=v[k].trim()
let errors=validate(f,v),match=db.users.find(u=>u.email===v.email)
if(n==='register'&&match)errors.email='Ya hay una cuenta con este correo. Inicia sesión o cámbialo.'
if(n==='recover'&&!match)errors.email='Usa una cuenta de demostración registrada.'
if(n==='login'&&(!match||!(match.hash?await digest(v.pass)===match.hash:v.pass===demo)))errors.pass='Revisa tu correo y contraseña o usa el acceso rápido.'
showErrors(f,errors);if(Object.keys(errors).length)return
switch(n){
case 'login':return enter(match.id)
case 'register':draft={...v,kind:part,hash:await digest(v.pass)};delete draft.pass;return go('verify')
case 'recover':draft={email:v.email,recovery:true};return go('verify')
case 'verify':if(draft.recovery){let u=db.users.find(u=>u.email===draft.email);u.hash=await digest(v.pass);draft={};return update('Contraseña de prueba actualizada','login/correo',false)}if(draft.kind==='E')return go('documents');return createUser()
case 'documents':draft.docs=[v.rucFile.name,v.doc.name];return createUser()
case 'edit':Object.assign(me,v);return update('Perfil actualizado','profile',false)
case 'cert':me.certs.push(v.cert.name);return update('Certificado añadido','profile',false)
case 'retry':me.docs[me.which==='RUC'?0:1]=v.doc.name;me.status='Pendiente';me.reason='';return update(me.name+' solicitó una nueva revisión','company')
case 'search':filters=Object.fromEntries(Object.entries(v).filter(([,x])=>x&&x!=='Todas'));return redraw()
case 'job':draft={...v,start:flip(v.start),end:flip(v.end),salary:Number(v.salary.replace(',','.')).toFixed(2),form:'job',job:part};return go('preview')
case 'stage':{let a=db.apps[id],i=dates.indexOf(v.stage);return modal('Confirmar cambio',`<p>${esc(user(a.user).name)} verá el estado <b>${dates[i]}</b> en su historial.</p>`,()=>{a.state=i;a.ok=false;a.when=v.when;a.history.push([dates[i],now()]);update('Etapa actualizada: '+dates[i],'ats/'+a.job)})}
case 'table':tableState[path]={...v,page:0,asc:tableState[path].asc};return redraw()
case 'reject':return modal('¿Rechazar la solicitud?',`<p>${esc(v.reason)}</p>`,()=>{Object.assign(user(id),v,{status:'Rechazada'});update('Solicitud rechazada: '+user(id).name,'checks')})
case 'moderate':return modal('¿Retirar la publicación?',`<p>Se ocultará en las búsquedas. Motivo: ${esc(v.reason)}</p>`,()=>{Object.assign(job(id),v,{status:'Retirada'});update('Vacante retirada: '+job(id).title,'moderate')})
}})
document.addEventListener('click',event=>{
let navLink=event.target.closest('a[href]');if(navLink?.getAttribute('href')==='#contenido'){event.preventDefault();return $('#contenido').focus()}if(navLink){$('dialog').close();let target=navLink.getAttribute('href');if(target==='#jobs'&&path!=='jobs')filters={};if(target.startsWith('#job/')&&['jobs','saved'].includes(path)&&matchMedia('(min-width:761px)').matches){event.preventDefault();selected=Number(target.split('/')[1]);let y=scrollY;render();scrollTo(0,y);let detail=$('.detail');detail.tabIndex=-1;detail.focus({preventScroll:true});return}}let el=event.target.closest('[data-act]');if(!el)return
let [cmd,arg]=el.dataset.act.split(':'),idx=Number(arg),j=job(id),u=user(id),a=db.apps[id],t=tableState[path]
switch(cmd){
case 'menu':return modal('Menú',`<nav class="menu">${nav()}${me?who():loginActions()}</nav>`)
case 'close':return $('dialog').close()
case 'yes':$('dialog').close();return confirmAction?.()
case 'reset':return modal('¿Restablecer la demostración?','<p>Se perderán los cambios locales y las cuentas nuevas de este navegador.</p>',()=>{db=seed();draft={};next='';filters={};tableState={};update('Demo restablecida','home',false)})
case 'guide':if(arg==='next')return moveGuide(1);if(arg==='prev')return moveGuide(-1);if(arg==='close')return endGuide();guideStep=0;return openGuide(0)
case 'demo':return enter(idx)
case 'as':next='apply/'+idx;return enter(0)
case 'logout':touring=false;db.current=null;draft={};next='';filters={};tableState={};return update('Sesión cerrada','home',false)
case 'show':{let p=el.previousElementSibling,on=p.type==='password';p.type=on?'text':'password';el.setAttribute('aria-pressed',on);return}
case 'sample':{let n=db.users.length,vals=path==='register'?{name:part==='E'?'Litoral '+n:'Ana Ríos',ced:'1300000005',ruc:'1390000010001',phone:'0990000000',url:'https://example.org',email:'prueba'+n+'@example.org',pass:demo,career:'Comunicación',level:part==='G'?'2026':'7'}:{title:'Diseño de servicios',description:'Investiga las necesidades de estudiantes y prueba prototipos.',salary:'850,00',city:'Manta',skills:'Figma, Investigación',start:'2026-12-15',end:'2027-01-15'};for(let [k,v] of Object.entries(vals)){let input=$('#f-'+k);if(input){input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}))}}return}
case 'clear':filters={};return redraw()
case 'all':filters={};return go('jobs')
case 'save':if(!me){next='job/'+idx;return go('login')}if(me.saved.includes(idx))me.saved=me.saved.filter(x=>x!==idx);else me.saved.push(idx);save();el.setAttribute('aria-pressed',String(me.saved.includes(idx)));toast(me.saved.includes(idx)?'Oferta guardada':'Oferta eliminada de guardados');if(path==='saved')render();else $$('[data-act="save:'+idx+'"]').forEach(b=>b.setAttribute('aria-pressed',el.getAttribute('aria-pressed')));return
case 'pdf':if(el.getAttribute('aria-disabled'))return;el.setAttribute('aria-disabled','true');el.setAttribute('aria-busy','true');el.textContent='Generando PDF…';requestAnimationFrame(()=>setTimeout(()=>{try{pdf(me);toast('Hoja de vida generada')}catch{toast('No se pudo generar el PDF. Vuelve a intentarlo.')}finally{el.removeAttribute('aria-disabled');el.removeAttribute('aria-busy');el.textContent='Descargar PDF'}},50));return
case 'delcert':return modal('¿Quitar este certificado?',`<p>${esc(me.certs[idx])}</p>`,()=>{me.certs.splice(idx,1);update('Certificado eliminado','profile',false)})
case 'apply':if(db.apps.some(x=>x.job===id&&x.user===me.id))return go('apps');if(!live(j))return toast('La oferta ya no está disponible.');{let n=db.apps.length;let {name,role,email,phone,city,career,edu,experience,languages,skills,certs}=me;db.apps.push({id:n,user:me.id,job:id,state:0,history:[[dates[0],now()]],snapshot:{name,role,email,phone,city,career,edu,experience,languages,skills,certs:[...certs]}});return update('Postulación enviada: '+j.title,'track/'+n)}
case 'attend':a.ok=true;a.history.push(['Asistencia confirmada',now()]);return update('Asistencia confirmada','track/'+id)
case 'event':return modal('Confirmar inscripción',`<p>${events[id][1]} · ${events[id][0]} de 2026</p>`,()=>{if(!me.events.includes(id))me.events.push(id);update('Inscripción confirmada','events/mine',false)})
case 'publish':{if(me.status!=='Aprobada'||draft.form!=='job')return;let {job:q,form,...values}=draft,n=q?+q:db.jobs.length;if(q&&job(n)?.owner!==me.id)return;db.jobs[n]={status:'Activa',...job(n),...values,id:n,owner:me.id};draft={};return update(q?'Oferta actualizada':'Vacante publicada: '+values.title,'manage/'+n)}
case 'toggle':return modal('Cambiar visibilidad',`<p>${j.status==='Activa'?'Se ocultará':'Se mostrará'} la oferta en búsquedas.</p>`,()=>{j.status=j.status==='Activa'?'Pausada':'Activa';update('Vacante '+j.status.toLowerCase(),'manage/'+id)})
case 'sort':t.asc=!t.asc;t.page=0;return redraw()
case 'next':t.page++;return redraw()
case 'prev':t.page--;return redraw()
case 'resettable':delete tableState[path];return redraw()
case 'doc':return modal('Ficha simulada',`<p>${esc(u.docs[idx])}</p><b>${esc(u.name)} · ${esc(u.ruc)}</b><p>Documento de ejemplo para revisión de ${idx?'representación legal':'registro tributario'}.</p>`)
case 'history':return modal('Historial de solicitud',db.apps[idx].history.map(([s,d])=>item(s,d)).join(''))
case 'block':return modal('¿Cambiar el acceso?',`<p>${esc(u.name)} · ${u.blocked?'Reactivar':'Suspender'}</p>`,()=>{u.blocked=!u.blocked;update('Acceso actualizado','users')})
case 'approve':return modal('¿Aprobar la empresa?',`<p>${esc(u.name)} podrá publicar vacantes.</p>`,()=>{u.status='Aprobada';u.reason='';update('Empresa aprobada: '+u.name,'checks')})
}})
document.addEventListener('input',e=>{if(e.target.name==='pass')$$('[data-rule]').forEach((li,i)=>{let ok=passRules[i][1].test(e.target.value);li.classList.toggle('ok',ok);li.lastChild.hidden=!ok})})
document.addEventListener('change',e=>{let f=e.target.form;if(e.target.matches('select')&&['search','table'].includes(f?.dataset.form))f.requestSubmit()})
// Cambiar de pantalla lleva una transición de vista; sin soporte, o con menos movimiento, es directo.
// Si el navegador no ejecuta la actualización, se pinta igual y las siguientes van sin animación.
let viewTransitionsReliable=true
window.addEventListener('scroll',()=>{if(touring)paintTour()},true)
window.addEventListener('resize',()=>{if(touring)paintTour()})
window.addEventListener('hashchange',()=>{
if(!viewTransitionsReliable||!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches)return render()
let applied=false,giveUp=0
const apply=()=>{if(applied)return;applied=true;clearTimeout(giveUp);render()}
giveUp=setTimeout(()=>{viewTransitionsReliable=false;apply()},300)
try{
const view=document.startViewTransition(apply)
view.ready.catch(()=>{})
view.finished.catch(()=>{if(!applied){viewTransitionsReliable=false;apply()}})
}catch{viewTransitionsReliable=false;apply()}
})
window.addEventListener('storage',e=>{if(e.key===key&&e.newValue){db=JSON.parse(e.newValue);render()}})
render()

