import {createClient} from '@supabase/supabase-js'

const {VITE_SUPABASE_URL:url,VITE_SUPABASE_ANON_KEY:key,VITE_API_URL:api} = import.meta.env
export const client = url && key ? createClient(url,key) : null
export const hasApi = Boolean(api)
export const version = '1.0'

function unwrap({data,error}) {
  if (error) throw error
  return data
}

export async function account(session) {
  const id = session.user.id
  const profile = unwrap(await client.from('profiles').select('role').eq('id',id).single())
  if (!['empresa','administrador','candidato'].includes(profile.role)) throw Error('Perfil no disponible.')
  return { id, role:profile.role, email: session.user.email, name:session.user.user_metadata?.name || session.user.email }
}

const signUpErrors = {
  user_already_exists:'Ya hay una cuenta con este correo. Inicia sesión o usa otro.',
  email_exists:'Ya hay una cuenta con este correo. Inicia sesión o usa otro.',
  email_address_invalid:'Revisa el correo electrónico.',
  weak_password:'Elige una contraseña más segura.',
  over_request_rate_limit:'Hay demasiados intentos. Espera unos minutos.',
  over_email_send_rate_limit:'Hay demasiados intentos. Espera unos minutos.'
}
// La sesión nueva avisa al portal antes de que se guarden los consentimientos.
// missingConsents espera esta promesa para no volver a pedir lo que ya se aceptó.
let registering = Promise.resolve()
export function register(...data) {
  const result = signUp(...data)
  registering = result.catch(()=>{})
  return result
}
// Devuelve false si falta confirmar el correo.
async function signUp(email,password,role,name) {
  const {data,error} = await client.auth.signUp({email,password, options:{data:{role,name}}})
  if (error) throw Object.assign(Error(signUpErrors[error.code] || 'No se pudo crear la cuenta. Revisa la conexión y vuelve a intentarlo.'),{code:error.code})
  if (!data.session) return false
  // Si falla, el portal pide los consentimientos al entrar.
  await saveConsents(data.session.user.id,['terminos','privacidad']).catch(()=>{})
  return true
}

async function saveConsents(id,docs) {
  if (docs.length) unwrap(await client.from('consents').insert(docs.map(documento=>({user_id:id,documento,version}))))
}

export async function missingConsents(id) {
  await registering
  const rows = unwrap(await client.from('consents').select('documento').eq('user_id',id).eq('version',version))
  return ['terminos','privacidad'].filter(d=>!rows.some(r=>r.documento===d))
}

export async function accept(id) {
  await saveConsents(id,await missingConsents(id))
}

export async function listCompanies() {
  return unwrap(await client.from('companies').select('id,status,legal_name,ruc').order('created_at'))
}

export async function health() {
  const response = await fetch(api.replace(/\/+$/,'')+'/health',{signal:AbortSignal.timeout(8000)})
  const body=await response.json()
  return response.ok && body.status==='ok' && body.supabase==='ok'
}

async function token() {
  const {session} = unwrap(await client.auth.getSession())
  if (!session) throw Error('Vuelve a iniciar sesión.')
  return session.access_token
}

// detail puede ser un texto o un mapa {campo: mensaje} cuando falla la validación.
async function callApi(path, options={}) {
  if (!api) throw Error('Falta configurar VITE_API_URL.')
  const response = await fetch(api.replace(/\/+$/,'')+path, {
    method: options.method || 'GET',
    headers: {
      Authorization: 'Bearer '+await token(),
      ...(options.body ? {'Content-Type': 'application/json'} : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  const data = await response.json().catch(()=>({}))
  if (!response.ok) {
    const detail = data.detail
    if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
      throw Object.assign(Error('Revisa los campos marcados.'), {fields: detail})
    }
    throw Error(typeof detail === 'string' ? detail : 'No se pudo completar la acción.')
  }
  return data
}

export async function decide(id,status) {
  const data = await callApi('/companies/'+encodeURIComponent(id)+'/status', {method:'PATCH', body:{status}})
  if (data.id!==id || data.status!==status) throw Error('No se confirmó el cambio.')
  return data
}

export function publishVacancy(body) {
  return callApi('/vacancies', {method:'POST', body})
}

export function moveApplication(id, status) {
  return callApi('/applications/'+encodeURIComponent(id)+'/status', {method:'PATCH', body:{status}})
}

export function moderateVacancy(id, status) {
  return callApi('/vacancies/'+encodeURIComponent(id)+'/status', {method:'PATCH', body:{status}})
}

export function loadMetrics() {
  return callApi('/admin/metrics')
}

export async function myCompany(ownerId) {
  return unwrap(await client.from('companies').select('id,status,legal_name').eq('owner_id', ownerId).maybeSingle())
}

export async function listVacancies() {
  const rows = unwrap(await client.from('vacancies').select('id,title,city,modality,status,company_id').order('created_at', {ascending:false}))
  if (!Array.isArray(rows)) throw Error('No se pudieron consultar las vacantes.')
  return rows
}

export async function listApplications() {
  const rows = unwrap(await client.from('applications').select('id,status,candidate_id,vacancies(title)').order('created_at', {ascending:false}))
  if (!Array.isArray(rows)) throw Error('No se pudieron consultar las postulaciones.')
  const ids = [...new Set(rows.map(row => row.candidate_id))]
  const people = ids.length ? unwrap(await client.from('candidate_profiles').select('user_id,first_names,last_names').in('user_id', ids)) : []
  const names = Object.fromEntries((people || []).map(person => [person.user_id, [person.first_names, person.last_names].filter(Boolean).join(' ')]))
  return rows.map(row => ({
    id: row.id,
    status: row.status,
    vacancy: row.vacancies?.title || 'Vacante',
    candidate: names[row.candidate_id] || 'Candidato '+row.candidate_id.slice(0, 8),
  }))
}

function storage(profile) {
  return client.storage.from(profile.role==='empresa'?'documentos-empresa':'certificados')
}
export async function upload(profile,file,kind) {
  if (!file || !file.size || !/\.pdf$/i.test(file.name) || file.type!=='application/pdf'||file.size>5*1024*1024) throw Error('Elige un PDF de hasta 5 MB.')
  const filename = profile.role==='empresa'?kind+'.pdf':crypto.randomUUID()+'.pdf'
  unwrap(await storage(profile).upload(profile.id+'/'+filename,file,{upsert:profile.role==='empresa'}))
}
export async function files(profile) {
  return unwrap(await storage(profile).list(profile.id,{sortBy:{column:'created_at',order:'asc'}})).filter(f=>f.name.endsWith('.pdf'))
}
export async function download(profile,name) {
  const blob=unwrap(await storage(profile).download(profile.id+'/'+name))
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
