# Empleo ULEAM · Frontend

Aplicación React y Vite para Vercel con raíz web, salida dist y navegación por hash. El portal y la demo comparten `public/styles.css`: tipografía, colores y componentes.

## Desarrollo

Desde web, con Node 22.12 o posterior, ejecuta:

    npm ci
    npm run dev

Abre http://localhost:5173. Para generar la versión de producción ejecuta npm run build. Para la prueba en Edge instalado usa npm test (respuestas simuladas, puerto 5191 libre).

Configura web/.env.local con VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY y VITE_API_URL según el archivo de ejemplo de la raíz. En Vercel usa esas tres variables en el proyecto web. Nunca pongas una clave de servicio ni TEST_USER_PASSWORD en el navegador. El origen del frontend debe figurar en ALLOWED_ORIGINS de la API.

## Diseño

- Color: negro de fondo (cerca del 60 %), rojo solo para la acción o el rechazo (10 %), verde solo para lo confirmado (5 %) y texto blanco. Los grises oscuros separan planos.
- Forma: esquinas rectas. Titulares en Big Shoulders y texto en Inter, las dos en `public/vendor` con su licencia.
- `public/styles.css` tiene el sistema completo. `src/portal.css` solo tiene la portada.
- Los iconos de Lucide se animan al pasar el puntero según la clase que Lucide les pone (`lucide-arrow-right`, `lucide-download`). Un icono nuevo hereda el movimiento general.
- `public/progress.js` llena la barra de avance de cualquier formulario que tenga un elemento `.fill`. Lo cargan el portal y la demo.
- Las pantallas cambian con View Transitions (`src/ui.jsx` en el portal, `hashchange` en la demo). Los esqueletos usan la clase `.sk`.
- Las fotos de `public/areas` y `campus.webp` son sintéticas.
- El parallax usa animaciones CSS ligadas al scroll. Donde el navegador no las soporta, o si la persona pide menos movimiento, la página se ve quieta y completa.

## Alcance

- Hay una sola portada, en `src/landing.jsx`. La demo abre directo en la selección de rol.
- El registro tiene cuatro pasos (`src/access.jsx`) y guarda los dos consentimientos junto con la cuenta. Si ese guardado falla, el portal los pide al entrar.

- El portal usa Supabase Auth, lee el rol en profiles y exige ambos consentimientos v1.0 antes de mostrar el panel. Estudiantes y graduados usan candidato. Solo se permite el registro público de candidato o empresa. La confirmación de correo de Supabase depende de la configuración del equipo.
- Storage privado usa certificados y documentos-empresa con PDF de hasta 5 MB bajo el UUID del usuario. Volver a subir un documento empresarial sustituye el del mismo tipo.
- Administración consulta companies(id,status) y solicita los cambios a PATCH /companies/{id}/status con el token de sesión. El estado de la conexión se comprueba con GET /health. Requiere las migraciones y las políticas de lectura de profiles y companies.
- Falta el contrato que relaciona companies con el UUID del propietario. El portal no crea expedientes huérfanos ni atribuye documentos a empresas sin esa relación. La API actual tampoco registra un motivo de rechazo.
- La demo independiente en /demo/index.html funciona incluso sin credenciales. Incluye verificación simulada, perfil y CV PDF, directorio, eventos, vacantes, ATS, moderación y reportes con datos sintéticos. En esta demo los archivos se representan por su nombre. Entra con los botones de demostración y cambia de rol en el mismo navegador. Ayuda permite restablecer la demo.
- La demo guarda sus cambios en localStorage y no escribe en Supabase. Sustituir la capa simulada de vacantes y postulaciones cuando existan las rutas y políticas correspondientes. No se inventaron destinos para POST /vacancies ni otras operaciones ausentes.

Para la entrega, declarar el uso de IA en diseño, fotografía sintética, código y pruebas. No usar información personal real.
