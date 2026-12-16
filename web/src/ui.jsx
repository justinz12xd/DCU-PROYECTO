import React from 'react'
import {flushSync} from 'react-dom'

// Cambia de pantalla con una transición de vista. Sin soporte, o si la persona pide menos movimiento, el cambio es directo.
export function morph(update){
  if(!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches)return update()
  const view=document.startViewTransition(()=>flushSync(update))
  view.ready.catch(()=>{});view.finished.catch(()=>{})
}

// public/progress.js la actualiza al escribir.
export const Fill=()=><div className="fill" role="progressbar" aria-label="Campos completos" aria-valuemin={0}/>

export const Rows=({n=2})=><div role="status"><span className="sr">Cargando</span>{Array.from({length:n},(_,i)=><div className="item" key={i}><i className="sk box"/><div><i className="sk line"/><i className="sk line short"/></div></div>)}</div>
export const PageSkeleton=()=><div className="wrap pad stack" role="status"><span className="sr">Cargando</span><i className="sk title"/><i className="sk line short"/><div className="split"><div className="paper stack"><i className="sk line"/><i className="sk block"/></div><div className="paper stack"><i className="sk line"/><i className="sk line short"/><i className="sk button"/></div></div></div>

// Mientras la foto baja se ve el esqueleto en su lugar.
export const Photo=({src,alt='',...rest})=><span className="photo sk"><img src={src} alt={alt} draggable="false" {...rest} onLoad={e=>e.currentTarget.parentElement.classList.remove('sk')}/></span>
