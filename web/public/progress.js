// Avance de llenado. Lo cargan el portal y la demo.
// Un formulario con .fill (dentro de él o de su sección) muestra cuántos campos lleva completos.
(()=>{
  const full=el=>el.type==='checkbox'||el.type==='radio'?el.checked:el.type==='file'?el.files.length>0:el.value.trim()!==''&&el.validity.valid
  function paint(form){
    const bar=form?.querySelector('.fill')||form?.closest('section')?.querySelector('.fill')
    if(!bar)return
    const fields=new Map()
    for(const el of form.elements)if(el.name&&el.type!=='hidden'&&!el.hasAttribute('data-optional'))fields.set(el.name,fields.get(el.name)||full(el))
    const total=fields.size,done=[...fields.values()].filter(Boolean).length
    const text=total===1?(done?'Campo completo':'Completa el campo'):`${done} de ${total} campos completos`
    bar.style.setProperty('--fill',total?done/total:0)
    if(bar.getAttribute('role')!=='progressbar'||bar.getAttribute('aria-valuetext')===text)return
    bar.setAttribute('aria-valuemax',total);bar.setAttribute('aria-valuenow',done);bar.setAttribute('aria-valuetext',text)
  }
  const all=()=>document.querySelectorAll('form').forEach(paint)
  document.addEventListener('input',e=>paint(e.target.form))
  document.addEventListener('change',e=>paint(e.target.form))
  document.addEventListener('reset',()=>setTimeout(all))
  new MutationObserver(all).observe(document.documentElement,{childList:true,subtree:true})
})()
