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
  let patched=false
  await page.route('https://*.invalid/**',async req=>{
    const url=new URL(req.request().url())
    const key=url.pathname.split('/').pop()
    let json={health:{status:'ok',supabase:'ok'},user:who,token:{access_token:'test-token',refresh_token:'test',expires_in:3600,token_type:'bearer',user:who},profiles:{role:'administrador'},consents:[{documento:'terminos'},{documento:'privacidad'}],companies:[{id:'abc',status:'Pendiente'}]}[key]
    if(key==='status'){
      patched=req.request().method()==='PATCH'&&req.request().headers().authorization==='Bearer test-token'&&req.request().postDataJSON().status==='Aprobada'
      json={id:'abc',status:'Aprobada'}
    }
    await req.fulfill({json:json||{},headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.goto('http://127.0.0.1:5191/')
  await page.waitForSelector('.heroPic')
  for(const width of [360,768,1440]){
    await page.setViewportSize({width,height:900})
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await page.getByRole('link',{name:'Iniciar sesión'}).click()
  await page.fill('[name=email]',who.email)
  await page.fill('[name=password]','test')
  await page.click('form button.btn')
  page.on('dialog',d=>d.accept())
  await page.getByText('Aprobar',{exact:true}).click()
  await page.getByText('Estado actualizado en la API.').waitFor()
  assert(patched)
  await page.getByText('Demo local',{exact:true}).click()
  await page.waitForSelector('.heroPic')
  assert(await page.locator('.heroPic').evaluate(n=>n.naturalWidth>0))
  await page.getByText('Iniciar sesión',{exact:true}).first().click()
  await page.click('[data-act="demo:0"]')
  await page.waitForSelector('.candidate')
  assert.deepEqual(errors,[])
  console.log('OK: portal, PATCH autenticado simulado y demo local')
}finally{await browser?.close();await server.close()}
