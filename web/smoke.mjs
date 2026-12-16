import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
process.env.VITE_SUPABASE_URL='https://example.invalid'
process.env.VITE_SUPABASE_ANON_KEY='test-only'
process.env.VITE_API_URL='https://api.invalid'
const server=await createServer({server:{host:'127.0.0.1',port:5191}})
await server.listen()
let browser
try {
  browser=await chromium.launch({channel:'msedge'})
  const page=await browser.newPage()
  page.setDefaultTimeout(15000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const who={id:'test',email:'admin@example.org',user_metadata:{}}
  let patched=false,signup,consents,published,role='administrador'
  const metrics={users:{candidato:2,empresa:1,administrador:1},companies:{Pendiente:1,Aprobada:0,Rechazada:0},vacancies:{Publicada:0,Retirada:0},applications:{Enviada:0,'En revisión':0,Entrevista:0,Aceptada:0,Rechazada:0}}
  await page.route('https://*.invalid/**',async req=>{
    const url=new URL(req.request().url())
    const key=url.pathname.split('/').pop()
    let json={health:{status:'ok',supabase:'ok'},user:who,token:{access_token:'test-token',refresh_token:'test',expires_in:3600,token_type:'bearer',user:who},profiles:{role},consents:[{documento:'terminos'},{documento:'privacidad'}],companies:url.search.includes('owner_id')?{id:'abc',status:'Aprobada',legal_name:'Empresa de prueba'}:[{id:'abc',status:'Pendiente',legal_name:'Empresa de prueba',ruc:'1234567890123'}],vacancies:role==='administrador'?[{id:'vac-9',title:'Oferta vieja',city:'Manta',modality:'Remoto',status:'Publicada',company_id:'abc'}]:[],applications:role==='empresa'?[{id:'app-1',status:'Enviada',candidate_id:'cand-1',vacancies:{title:'Analista de datos'}}]:[],candidate_profiles:[{user_id:'cand-1',first_names:'Ana',last_names:'Ríos'}]}[key]
    if(key==='metrics')json=metrics
    if(key==='vacancies'&&req.request().method()==='POST'){
      published=req.request().postDataJSON()
      json={id:'vac-1',company_id:'abc',status:'Publicada',city:'',modality:'Presencial',area:'',...published}
    }
    if(key==='signup'){signup=req.request().postDataJSON();json={access_token:'test-token',refresh_token:'test',expires_in:3600,token_type:'bearer',user:who}}
    if(key==='consents'&&req.request().method()==='POST')consents=req.request().postDataJSON()
    if(key==='status'){
      const body=req.request().postDataJSON()
      const allowed=req.request().method()==='PATCH'&&req.request().headers().authorization==='Bearer test-token'
      if(url.pathname.includes('/companies/'))patched=allowed&&body.status==='Aprobada'
      json={id:url.pathname.split('/').at(-2),status:body.status}
    }
    await req.fulfill({json:json||{},headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.goto('http://127.0.0.1:5191/')
  await page.waitForSelector('.heroPic')
  await page.getByRole('button',{name:'Iniciar tour'}).click()
  await page.getByRole('dialog',{name:'La portada'}).waitFor()
  await page.getByRole('button',{name:'Siguiente',exact:true}).click()
  await page.getByRole('heading',{name:'El buscador'}).waitFor()
  await page.getByRole('button',{name:'Cerrar tour'}).click()
  await page.getByRole('dialog').waitFor({state:'hidden'})
  await page.getByRole('button',{name:'Iniciar tour'}).click()
  await page.getByRole('heading',{name:'La portada'}).waitFor()
  await page.getByRole('button',{name:'Cerrar tour'}).click()
  for(const width of [360,768,1440]){
    await page.setViewportSize({width,height:900})
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  // El título se lee completo aunque se dibuje letra por letra.
  await page.getByRole('heading',{level:1,name:'Tu talento. Tu futuro.'}).waitFor()
  // Los tres pasos quedan apilados y fijos antes de soltar la sección.
  const stacked=await page.evaluate(async()=>{
    const path=document.querySelector('.path'),frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))),tops=()=>[...path.querySelectorAll('li')].map(n=>Math.round(n.getBoundingClientRect().top))
    const at=async share=>{scrollTo(0,path.offsetTop+share*(path.offsetHeight-innerHeight));await frame();return tops()}
    const landed=await at(.8),held=await at(.98);scrollTo(0,0);await frame();return {landed,held}
  })
  assert.deepEqual(stacked.landed,stacked.held);assert.equal(stacked.held[2]-stacked.held[0],152)
  // Cada área abre su tarjeta.
  await page.getByRole('button',{name:'Marketing'}).hover()
  await page.getByRole('link',{name:'Ver ofertas',exact:true}).waitFor()
  await page.mouse.move(5,5);await page.evaluate(()=>scrollTo(0,0))
  // La cartelera se mueve sola y se puede pausar.
  const track=page.locator('.strip-track'),shift=()=>track.evaluate(n=>getComputedStyle(n).transform)
  const start=await shift();await page.waitForTimeout(400);assert.notEqual(await shift(),start)
  await page.getByRole('button',{name:'Pausar'}).click()
  const still=await shift();await page.waitForTimeout(300);assert.equal(await shift(),still)
  // Registro por pasos: avance, contraseña visible, requisitos y las dos políticas.
  await page.getByRole('banner').getByRole('link',{name:'Crear cuenta'}).click()
  const step=n=>page.locator(`[role=progressbar][aria-valuenow="${n}"]`).waitFor(),next=()=>page.locator('form .btn:not(.secondary)').click()
  await page.getByLabel('Graduado').check();await next()
  await step(2)
  const fill=()=>page.locator('.progress.fill').evaluate(n=>n.style.getPropertyValue('--fill'))
  await page.fill('[name=name]','Ana Ríos');assert.equal(await fill(),'0.5');await page.fill('[name=email]','Ana@Example.org');assert.equal(await fill(),'1');await next();await step(3)
  await page.fill('[name=password]','corta');await next()
  await page.getByText('Completa los cinco requisitos de la contraseña.').waitFor()
  await page.getByRole('button',{name:'Mostrar contraseña'}).click()
  assert.equal(await page.getAttribute('[name=password]','type'),'text')
  await page.fill('[name=password]','Manta2026!x');await next();await step(4)
  await page.getByLabel('Acepto los términos y condiciones').check();await next()
  assert.equal(signup,undefined)
  await page.getByLabel('Autorizo el uso de mis datos personales').check();await next()
  await page.getByRole('button',{name:'Cerrar sesión'}).waitFor()
  assert.equal(signup.email,'ana@example.org');assert.equal(signup.data.role,'candidato')
  assert.deepEqual(consents.map(c=>c.documento),['terminos','privacidad'])
  await page.getByRole('button',{name:'Cerrar sesión'}).click()
  await page.getByRole('banner').getByRole('link',{name:'Iniciar sesión'}).click()
  await page.fill('[name=email]',who.email)
  assert.equal(await page.title(),'Iniciar sesión · ULEAM')
  await page.fill('[name=password]','test')
  assert.equal(await page.getByRole('progressbar').getAttribute('aria-valuetext'),'2 de 2 campos completos')
  await page.click('form button.btn')
  await page.getByRole('button',{name:'Aprobar: Empresa de prueba'}).click()
  await page.getByRole('dialog').getByRole('button',{name:'Aprobar'}).click()
  await page.getByText('Estado actualizado.').waitFor()
  assert(patched)
  // La API responde solo {id,status}: la fila debe conservar el resto.
  await page.getByRole('button',{name:/^Aprobadas/}).click()
  await page.getByText('Empresa de prueba',{exact:true}).waitFor()
  await page.getByText('RUC 1234567890123',{exact:true}).waitFor()
  await page.getByRole('heading',{name:'Indicadores'}).waitFor()
  await page.getByRole('group',{name:'Personas'}).getByText('2',{exact:true}).waitFor()
  await page.getByRole('heading',{name:'Moderación de vacantes'}).waitFor()
  await page.getByRole('button',{name:'Retirar'}).click()
  await page.getByRole('dialog').getByRole('button',{name:'Retirar'}).click()
  await page.getByText('Vacante actualizada.').waitFor()
  await page.getByText('Retirada',{exact:true}).waitFor()
  role='empresa'
  await page.getByRole('button',{name:'Cerrar sesión'}).click()
  await page.getByRole('banner').getByRole('link',{name:'Iniciar sesión'}).click()
  await page.fill('[name=email]','empresa@example.org')
  await page.fill('[name=password]','test')
  await page.click('form button.btn')
  await page.getByRole('heading',{name:'Publicar vacante'}).waitFor()
  await page.getByLabel('Cargo').fill('Pasantía de diseño')
  await page.getByLabel('Descripción').fill('Acompañar al equipo en piezas para la feria de empleo.')
  await page.getByRole('button',{name:'Publicar vacante'}).click()
  await page.getByText('Vacante publicada.').waitFor()
  await page.locator('section',{has:page.getByRole('heading',{name:'Mis vacantes'})}).getByText('Pasantía de diseño',{exact:true}).waitFor()
  assert.equal(published.title,'Pasantía de diseño')
  assert.equal(published.modality,'Presencial')
  await page.getByRole('button',{name:'Pasar a revisión'}).click()
  await page.getByRole('dialog').getByRole('button',{name:'Pasar a revisión'}).click()
  await page.getByText('Postulación actualizada.').waitFor()
  await page.getByText('En revisión',{exact:true}).waitFor()
  await page.goto('http://127.0.0.1:5191/demo/index.html')
  await page.click('[data-act="demo:0"]')
  await page.waitForSelector('.candidate')
  await page.getByRole('button',{name:'Iniciar tour'}).click()
  await page.getByRole('dialog',{name:'Perfil de Candidato'}).waitFor()
  await page.getByRole('button',{name:'Siguiente',exact:true}).click()
  await page.getByRole('heading',{name:'Mi inicio'}).waitFor()
  await page.getByRole('button',{name:'Cerrar tour'}).click()
  await page.getByRole('button',{name:'Iniciar tour'}).click()
  await page.getByRole('heading',{name:'Perfil de Candidato'}).waitFor()
  await page.getByRole('button',{name:'Cerrar tour'}).click()
  assert.deepEqual(errors,[])
  console.log('OK: portal, PATCH autenticado simulado y demo local')
}finally{await browser?.close();await server.close()}
