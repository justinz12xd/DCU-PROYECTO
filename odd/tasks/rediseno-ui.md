# Rediseño de la interfaz

Objetivo: nuevo sistema visual recto y oscuro en el portal React y en la demo, landing completa y registro por pasos.
Rama: `main`, por pedido directo de jose (2026-12-15). Entrega: `exception-ok`. Pruebas: `node smoke.mjs` dentro de `web/`.
Límites: no tocar `supabase/`, `docker-compose*`, `.env` ni `env`. No crear datos en la base de producción.

## Specs

- S1. "hacer mas rustico, funcional, practico e intuitivo el diseño de todos las vistas (comenzando por aplicar un estilo recto a las cards redondeadas, animaciones hover en los iconos)". Alcance: todas las vistas de candidato, empresa y administración, en el portal y en la demo.
- S2. "mejorar el login".
- S3. "no hacer tan rebundante el proyecto". Supuesto: se refiere a pantallas y bloques repetidos (dos landings, accesos duplicados, tarjetas que repiten el menú).
- S4. "el layout del hero section me gusta pero puede mejorar haciendolo un poco mas interactivo". Se conserva texto a la izquierda, foto a la derecha y buscador encima de la foto.
- S5. "haz una landing mucho mas completa con fotter un CTA, efectos de scroll parallax en y y un herosection con movimientos infinite op un carousel".
- S6. "Para el formulario de registro requiero barra de progreso, boton de ver contrase;a, checlkist de politicas de uso de datos terminos y condiciones".
- S7. "cambia a una paleta de colores roja10%, negra60%, verde 5%, blanca para los textos sin incurrir al ruido visual". Supuesto: el 25 % restante son grises oscuros de apoyo y texto.
- S8. "hagas un artefacto con el diseño de todas las pantallas de todos los roles incluida la landing page".
- S9. Comprobaciones: contraste AA, teclado, `prefers-reduced-motion`, sin desborde horizontal en 360, 768 y 1440 px, sin errores de consola.

- S10. "el titulo de tu talento tu futuro aparezca caracter por caracter hazta formar el titulo".
- S11. "el carousel de abajo no me gusta es muy soso".
- S12. "en la seccion del campus al trabajo debe mantenerse el fondo hasta que acaben de posicionarse las cards y lleguen a esta posicion pero debe mantener el fondo gris, cuando sin que se vea brusco el cambio". La posición es la captura: los tres tableros apilados con el tercero completo.
- S13. "en la seccion de en que quieres trabajar al momento de pasar el mouse por cada uno de los elementos debe aparecer una descripcion de cada opcion en forma de card modal interactiva con una respectiva imagen".
- S14. "Implementa view transitions".
- S15. "el login y todos los formularios deben tener barra de progreso al llenarse sus campos". Supuesto: los filtros y buscadores no cuentan como formularios.
- S16. "EL CTA debe tener el siguiente efecto parallax, al bjar el scroll en y debe aparecer desde el lado derecho la primera linea de la frase, la sedunga linea del izquierdo y la tercera desde el derecho".
- S17. "Implementa skeleton loading".

## Tasks

- [x] T1. Sistema visual compartido en `web/public/styles.css` (S1, S7, S9). Ruta: inline.
- [x] T2. Demo: vistas de los tres roles sin bloques repetidos (S1, S3). Ruta: inline.
- [x] T3. Portal: acceso, registro por pasos y paneles por rol (S1, S2, S6). Ruta: inline.
- [x] T4. Landing única en React (S3, S4, S5). Ruta: inline.
- [x] T5. Pruebas y revisión independiente (S9). Ruta: prueba inline y revisión delegada.
- [x] T6. Artefacto con todas las pantallas (S8). Ruta: inline.
- [x] T7. Portada: título por letras, carrusel nuevo, pasos fijados, tarjetas por área y CTA por líneas (S10 a S13, S16). Ruta: inline.
- [x] T8. Transiciones de vista, avance de llenado y esqueletos en portal y demo (S14, S15, S17). Ruta: inline.

## Log

- L1 (2026-12-15). Pedido original de jose, textual:

  > Vamos a hacer una mejora de la UI bestial, enfocada a tres cosas, usar la skill de impecable para refinar la UI, hacer mas rustico, funcional, practico e intuitivo el diseño de todos las vistas (comenzando por aplicar un estilo recto a las cards redondeadas, animaciones hover en los iconos), mejorar el login y no hacer tan rebundante el proyecto
  >
  > Cuando acabes necesito que le heches una mejora a la landing, el layout del hero section me gusta pero puede mejorar haciendolo un poco mas interactivo, haz una landing mucho mas completa con fotter un CTA, efectos de scroll parallax en y y un herosection con movimientos infinite op un carousel usa la skill de  /anthropic-skills:steban para hacer la mejora en el hero section
  >
  > Para el formulario de registro requiero barra de progreso, boton de ver contrase;a, checlkist de politicas de uso de datos terminos y condiciones
  >
  > Y el cambio mas grande cambia a una paleta de colores roja10%, negra60%, verde 5%, blanca para los textos sin incurrir al ruido visual, necesito que tambien hagas un artefacto con el diseño de todas las pantallas de todos los roles incluida la landing page

- L2. Dirección: letrero de puerto. Titulares en Big Shoulders (OFL, rectos y condensados), cuerpo en Inter, tableros rectos con filete interior. De Steban se toma la familia Noche Cinemática: un solo héroe, título grande y rojo solo para la acción.
- L3. Línea base: `node smoke.mjs` pasa antes de los cambios.
- L4. Verificado: `node smoke.mjs` ampliado pasa (registro, consentimientos, cartelera, aprobación) y un recorrido de la demo por los tres roles pasa. Portada medida: negro 66 %, rojo 13 %, verde 6 %.
- L5 (2026-12-15 23:07). Segundo pedido de jose, textual:

  > Necesito que el titulo de tu talento tu futuro aparezca caracter por caracter hazta formar el titulo, el carousel de abajo no me gusta es muy soso, en la seccion del campus al trabajo  debe mantenerse el fondo hasta que acaben de posicionarse las cards y lleguen a esta posicion  pero debe mantener el fondo gris, cuando sin que se vea brusco el cambio, en la seccion de en que quieres trabajar al momento de pasar el mouse por cada uno de los elementos debe aparecer una descripcion de cada opcion en forma de card modal interactiva con una respectiva imagen haciendolo aun mas interactivo
  >
  > Implementa view transitions, el login y todos los formularios deben tener barra de progreso al llenarse sus campos
  >
  > EL CTA debe tener el siguiente efecto parallax, al bjar el scroll en y debe aparecer desde el lado derecho la primera linea de la frase, la sedunga linea del izquierdo y la tercera desde el derecho
  >
  > Implementa skeleton loading  go ahead
- L6. Revisión independiente con cuatro lentes (código, accesibilidad, visual, adaptación): 1 bloqueante y 24 importantes. Se corrigieron en la misma pasada. El bloqueante (el enlace "Saltar al contenido" de la demo borraba la pantalla) ya existía antes del rediseño. Quedó sin hacer, por ser menor: pasar Big Shoulders de TTF a WOFF2 (ahorra 54 KB).
- L7. Verificado sobre los archivos del proyecto: `node smoke.mjs` pasa y el recorrido de la demo por los tres roles pasa. `localhost:5173` abre la portada, el registro y la demo sin errores de consola. No se probó un registro real contra producción.
- L8. Artefacto: https://claude.ai/artifact/MbEvcbtbRJzpKCMZCxTvB2 (69 pantallas en 7 páginas, enlazadas entre sí). Se comprobó dibujando los tableros en local, no dentro del visor de Claude.
- L9. Imágenes de áreas: generadas con ElevenLabs, en `web/public/areas`.
- L10. jose autorizó publicar: "Excelente push a main directamente". Riesgo: ítem 3 (cambia el momento en que se guardan los consentimientos: ahora junto con el registro; si falla, el portal los pide al entrar).
