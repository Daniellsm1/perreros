# perreros — Memoria persistente del proyecto

> Límite: este archivo no puede pasar de **500 líneas**. Resumir antes de agregar.

## Qué es
PWA (celular primero) **K-9** para una unidad canina. Muestra los caniles y sus perros en tarjetas que giran
(info básica al frente, detallada al dorso) y lleva el control de entrenamiento: días de trabajo, fichas de
calificación con listas desplegables, bitácora diaria, doble ciego y control veterinario.

- **Usuario**: solo lectura. Ve todo, incluidas calificaciones, fortalezas y debilidades de cualquier perro.
- **Administrador** y **Veterinario**: agregan, modifican y eliminan datos.
- Diseño base: canvas `https://claude.ai/code/artifact/980da7f7-da0c-49c8-8948-dcaf880a0310` (`project/Main.dc.html`).
- Repositorio: **perreros**. Documentos fuente (PDF en la raíz):
  - `caninos antiguos.pdf` → Plan Maestro de **Detección de Explosivos** 2027 → perros de **búsqueda** (A y B).
  - `Plan de Entrenamiento ... Defensa y Protección (Vigencia 2027).pdf` → perros de **ataque** (C).
  - `Anexos Operativos 2027 ...pdf` → Anexo A ficha semanal, B doble ciego, C bitácora, D lenguaje corporal.

## Stack
| Capa | Tecnología | Versión |
|---|---|---|
| Framework | React Native + Expo | 0.81.5 / ~54.0.36 |
| Lenguaje | TypeScript (strict) | ~5.9.2 |
| Estilos | NativeWind + Tailwind | 4.2.4 / 3.4.17 |
| Navegación | Expo Router | ~6.0.24 |
| Animación | react-native-reanimated (+ worklets) | ~4.1.1 / 0.5.1 |
| Backend | @supabase/supabase-js + react-native-url-polyfill | ^2.120 / ^4.0 |
| Otros | react-native-svg, expo-linear-gradient, @expo-google-fonts, AsyncStorage, expo-print | — |
| Verificación | playwright-core (usa el Chrome instalado, no descarga navegadores) | ^1.66 |

Instalar paquetes siempre con `npx expo install <pkg>` (versiones compatibles con el SDK).
Expo cambia entre SDKs: ante dudas consultar `https://docs.expo.dev/versions/v54.0.0/`.

## Comandos
- `npx expo start --web` — desarrollo en navegador (`npm run web`).
- `npm run typecheck` — `tsc --noEmit`.
- `node scripts/auditar-movil.mjs [ancho]` — audita dist/ en celular (def. 390 px): desbordes, filas con scroll horizontal
  que ocultan elementos, cosas fuera del borde; capturas en `checks/movil/`. Correrlo también a 360.
- `node scripts/probar-webpush.mjs` — prueba el cifrado Web Push de la función `llamar-grupo` (vector RFC 8291 + ida y vuelta).
- `node scripts/vapid.mjs` — genera las claves VAPID (`.env.vapid.local`, ignorado) y agrega la pública a `.env`. No regenerar.
- `npm run check` — exporta web, abre en Chrome invisible, guarda capturas en `checks/` y lista errores de consola
  (sale con código 1 si hay errores). `npm run check -- --skip-export` reutiliza `dist/`.

### Flujo de verificación (obligatorio)
Correr `npm run check` tras cada mejora grande → mirar capturas (`checks/*-1-inicio.png`, `*-2-bloquea.png`,
`*-3-bloquec.png`, `desktop.png` completa) → corregir. **Máximo 3 rondas.** Listo = 0 errores + capturas con todo lo pedido.

## Estructura
```
app/_layout.tsx        fuentes, providers (Rol, Store); en web pinta tras montar (evita error de hidratación #418)
app/index.tsx          pantalla principal (hero, buscador, bloques, modal)
app/+html.tsx          HTML raíz web: manifest, service worker, theme-color (requiere web.output "static")
app/perro/[id].tsx     ficha del perro: cabecera + pestañas (generateStaticParams para export estático)
app/evaluar/[id].tsx   formulario de calificación (?ev=ID para editar): encabezado, criterios con desplegables,
                       falta crítica, falsas alarmas/tiempo (búsqueda), barra fija con total y APTO/REFUERZO en vivo.
                       Búsqueda: sin Humedad; panel «Sustancias del día» (explosivos del plan precargados, + agregar)
app/bitacora/[id].tsx  bitácora diaria (?fecha= o ?entrada=): semana + día lun–jue, nivel por ejercicio, horas olfativo,
                       ciclos CDC/bloques, temp. corporal (alerta > 39.5 °C). Un registro por perro y día (reemplaza)
app/doble-ciego/[id].tsx  doble ciego Anexo B (solo búsqueda, sem. 18–20): set time, 10 pistas, firmas; dictamen en vivo
app/perro-editar.tsx   alta (?canil=A-01) / edición (?id=p001) de canino: datos, estado, mover de canil (solo
                       caniles de su especialidad con cupo) y baja (borra también todos sus registros)
app/control-vet.tsx    control veterinario (?perro=&registro=): fecha con 3 desplegables, peso, temperatura (fiebre
                       > 39.5), vacunas, desparasitación, estado tras el control. El más reciente actualiza la ficha
app/trabajo.tsx        orden de trabajo del día: fecha, RuedaCristal 1–4 y «Sortear» (solo admin) con el personal DISPONIBLE;
                       uno por día, fijo (admin lo borra con confirmación); los demás roles solo ven el listado de hoy.
                       «Llamado de grupos»: admin «Llamar grupo N» (avisos push), todos ven EN TURNO / YA PASÓ en vivo
lib/avisos.ts          Web Push en el cliente: estadoAvisos / activarAvisos / desactivarAvisos (tabla suscripciones_push)
supabase/functions/llamar-grupo/index.ts  función Deno (un solo archivo, se pega en el panel): valida admin, avanza
                       grupo_llamado y envía «Grupo N: es su turno» + nombres; cifrado RFC 8291 propio (WebCrypto)
app/personal.tsx       personal (solo admin): 12 filas al inicio, «+» flotante hasta 50, nombre + estado (Select con
                       «+ Nuevo estado»), ✕ por fila, «Guardar» (descarta filas vacías), aviso al salir sin guardar
data/personal.ts       Persona, ESTADOS_BASE (DISPONIBLE, VACACIONES, AGREGADO, COMISIÓN, NO DISPONIBLE), normalizarEstado
data/trabajo.ts        OrdenTrabajo (grupos = nombres), sortearGrupos (Fisher–Yates; el último grupo lleva los sobrantes)
components/RuedaCristal.tsx  rueda selectora de cristal (arrastrar, tocar, ▲▼, rueda del mouse en web)
app/reporte.tsx        reporte PDF (?perro=): vista previa en iframe (web) + «Imprimir / Guardar PDF» (todos los roles)
components/Graficas.tsx  Radar (ejes numerados + leyenda), LineaEvolucion (escala 40–100, línea del mínimo apto) y
                       SemanaTrabajo (7 días: color = estado del día, altura = horas olfativas de la bitácora)
lib/graficas.ts        geometría compartida app/PDF: ejesRadar (plantilla más reciente), radar(), linea()
lib/reporte.ts         reporteHtml(): HTML claro A4 (datos, KPIs, radar, evolución, fortalezas/debilidades, fichas,
                       doble ciego, bitácora, control vet, firmas); responsive solo en pantalla
lib/exportar.ts        exportarPdf(html): web = iframe oculto + print(); nativo = expo-print printAsync
components/ui/SelectFecha.tsx  fecha = desplegables día/mes/año
components/ui/FormPantalla.tsx  esqueleto de formularios (cabecera, barra fija, Eliminar con confirmación), SinPermiso
components/perro/Tab*.tsx  Resumen · Calendario (lun–jue; admin/vet cambian estado y abren la bitácora del día) ·
                       Calificaciones · Bitácora · Doble ciego (solo búsqueda) · Veterinaria
components/ui/Select.tsx  ÚNICA lista desplegable (Select + Campo) · components/ui/Entrada.tsx campo de texto
components/ui/Hoja.tsx ventana pequeña centrada · components/ui/Panel.tsx  Panel, Etiqueta, Barra, Vacio
components/ui/Btn.tsx  ÚNICO botón: variantes primary | ghost | icon | tab, con hover y presionado
components/TopBar.tsx  marca, selector de rol simulado, Instalar app (beforeinstallprompt)
components/Hero.tsx    slot de imagen, "K-9" con efecto scramble, stats, pestañas de bloque + «Personal» (solo admin) + «Trabajo»
components/SearchFilters.tsx  buscador + chips de estado
components/BlockSection.tsx   encabezado de bloque + grupos (delantera/trasera; C lista única)
components/Masonry.tsx columnas 5/4/3/2/1 (>1200/>960/>720/>480/resto), reparte a la columna más baja
components/Reveal.tsx  aparición al hacer scroll (IntersectionObserver en web)
components/KennelCard.tsx  tarjeta con giro 3D (rotateY), 1 o 2 ocupantes
components/KennelModal.tsx ficha ampliada del canil
components/icons.tsx   Paw (búsqueda), Claw (ataque), SearchIcon
constants/theme.ts     colores C, fuentes F, ESTADOS
constants/hero.ts      HERO_IMAGE = assets/images/hero.jpg (copia 1920 px ~270 KB de assets/heroprincipal.jpg)
data/types.ts          tipos del dominio (espejo del futuro esquema Supabase)
data/mock.ts           BLOQUES, CANILES (57), PERROS de ejemplo
data/plan.ts           PLAN 2027 por especialidad (20 sem. búsqueda; prep. + 16 ataque), semanaDelPlan()
data/plantillas.ts     NIVELES, PLANTILLAS (Anexo A + 4 fases), totalDe, esApto, fortalezasYDebilidades
data/demo.ts           evaluaciones (sem. 1–4), bitácora y controles vet de ejemplo (deterministas)
lib/fechas.ts          fechas 'YYYY-MM-DD' locales: lunesDe, sumarDias, corta, rango
lib/supabase.ts        sb() cliente perezoso (null en render estático) · MODO_DEMO = faltan EXPO_PUBLIC_SUPABASE_URL/KEY
lib/mapeo.ts           filas snake_case de Supabase ↔ tipos de la app
lib/roles.tsx          RolProvider / useRol → { modo, rol, setRol (solo demo), puedeEditar, usuario, cargando, cerrarSesion };
                       con Supabase el rol sale de `perfiles`; en demo es simulado (AsyncStorage)
lib/store.tsx          useStore → perros/caniles, CRUD de perros, asistencia, evaluaciones, bitácora, doble ciego, vet;
                       error/limpiarError/recargar. Cambio optimista → persistir(): demo = AsyncStorage; Supabase = insert/
                       upsert/delete y, si la base lo rechaza (RLS, cupo), aviso + recarga. Ids de texto `<prefijo><ts36><rnd>`
components/Login.tsx   inicio de sesión / crear cuenta (correo + contraseña); `_layout` lo muestra si hay Supabase y no hay sesión
components/AvisoError.tsx  aviso flotante cuando Supabase rechaza un cambio
supabase/migrations/   esquema inicial (tablas, enums, triggers, RLS, siembra de los 57 caniles)
supabase/seed.sql      65 perros de ejemplo (opcional; lo genera `node scripts/seed-sql.mjs` desde data/mock.ts)
data/dobleCiego.ts     PISTAS (3, 6 y 10 en blanco), RESULTADOS, dictamen()
public/                manifest.json, sw.js (caché + `push` y `notificationclick` → /trabajo), íconos (icon-192/512 «any», icon-maskable-512, apple-touch-icon)
scripts/iconos.mjs     regenera TODOS los íconos (web y nativos) desde assets/icono-fuente.jpg con Chrome
scripts/check.mjs      verificación con Playwright
```
Alias de imports: `@/` = raíz del proyecto.

## Diseño (reglas fijas)
- Estilo **oscuro premium**. Tokens (`constants/theme.ts`, también en `tailwind.config.js`):
  bg `#0A0A0C` · card `#121316` · card2 `#15171B` · line `#1F2229` · t1 `#F4F4F5` · t2 `#B4B5BD` · t3 `#9A9BA5`.
- **Un solo acento**: `#F59E0B` (ámbar). `#F26A6A` solo como color semántico de "ocupado" (servicio/vet/obs/adiestramiento).
- **Máximo 2 tipografías**: Space Grotesk (títulos, números: `F.display`, `F.displaySemi`) + Inter (texto: `F.body*`).
- **Todo botón** usa `Btn` → hover `translateY(-2px)` + borde acento; presionado `scale(0.96)` + fondo acento 16 %.
  Tarjetas: hover borde acento 45 %, presionado `scale(0.985)`.
- Botones ≥ 48 px (pequeños 40 px). Radio tarjetas 16, modales 20, botones 10.
- Layout **masonry** + **hero con imagen** (`assets/images/hero.jpg`; alto proporcional: celular ≈ 16:9, escritorio
  340–560 px). Entrada «desde el fondo»: escala 0.72→1, sube 28 px y aparece; la foto se acerca 1.18→1 (1.6 s).
  En web usar `Image` con width/height 100 % (ImageBackground sin tamaño explícito toma el tamaño natural).
  El título «K-9» (scramble) va DENTRO del hero, abajo a la izquierda, y aparece a los 0.9 s, cuando la imagen ya llegó.
- Animaciones de aparición al hacer scroll (`Reveal`), entrada escalonada del hero (`FadeInUp`), scramble del título.
  Respetar `useReducedMotion`.
- Responsive celular primero: en < 720 px padding 16, títulos de bloque 28 px, 1 columna en ≤ 480 px.
- NativeWind: `className` para layout estático en `View`/`Text`. **No usar `className` en `Animated.View`**
  (no se aplica): usar `style`. Valores dinámicos/animados siempre en `style`.
- Textos en español. Estados del canino: **Disponible, Servicio, Veterinaria, Comisión** (los 3 últimos = ocupado, rojo).
  Estados del día: Trabaja, Descanso, Veterinaria, Servicio, Comisión (`ESTADOS_DIA` en `constants/theme.ts`).
- Edad: nunca se guarda; se calcula de `fechaNac` con `edadDe()` / `edadCorta()` (`lib/fechas.ts`).

## Reglas de caniles
- Bloque **A**: caniles **1–20**; Bloque **B**: **21–40** (numeración consecutiva). Búsqueda (huella).
  Cada uno: 10 en la **parte delantera** + 10 en la **parte trasera**. **Capacidad 2 perros**.
- Bloque **C**: caniles **1–17**, **lista única** (sin delantera/trasera). Ataque (garra). **Capacidad 1**.
- ID de canil: `A-01`, `B-21`, `C-05` (`canilId(bloque, numero)`).
- Solo admin/vet ven "+ 2.º canino" / "+ Asignar". `agregarPerro` respeta la capacidad.

## Roles y permisos
| Acción | usuario | veterinario | admin |
|---|---|---|---|
| Ver panel, fichas, calificaciones, fortalezas/debilidades | ✔ | ✔ | ✔ |
| Crear/editar/eliminar perros, caniles, calificaciones, bitácora | ✘ | ✔ | ✔ |
| Control veterinario | ✘ | ✔ | ✔ |
Hoy la sesión es **simulada** (selector "Rol: …" en la barra superior). Con Supabase: tabla `perfiles` + RLS.

## Modelo de datos (Supabase: `supabase/migrations/20261212000000_esquema_inicial.sql`)
- `perfiles` (id = auth.users.id, nombre, rol enum admin|veterinario|usuario, def. usuario) — se crea solo al registrarse
  (trigger `private.crear_perfil`, nombre de `raw_user_meta_data.nombre`).
- `caniles` (id 'A-01', bloque, numero, ubicacion, capacidad) — fijos, sembrados en la migración, solo lectura.
- `perros` (id texto, nombre, raza, sexo, fecha_nac (≤ hoy), peso, microchip, guia, especialidad, estado, canil_id, motivo, cuidados,
  ultima_revision). Trigger `private.validar_canil`: cupo del canil (con bloqueo de fila) y C ↔ ataque.
- `asistencia` (perro_id, fecha, estado; PK perro+fecha; check lunes–jueves)
- `evaluaciones` (perro_id, plantilla_id, semana, fecha, evaluador, items jsonb, falta_critica, ambiente jsonb,
  falsas_alarmas, tiempo_min, observaciones). Total y APTO se calculan en la app (no se guardan).
- `bitacora` (perro_id, fecha única por perro, ejercicios jsonb, horas_olfativo, ciclos, temp_corporal, observaciones)
- `doble_ciego` (perro_id, fecha, set_time_min, pistas jsonb[10], firmas jsonb, observaciones)
- `control_vet` (perro_id, fecha, peso, temperatura, vacunas, desparasitacion, observaciones, veterinario)
- `orden_trabajo` (fecha PK, tamano 1–4, grupos jsonb de nombres de personas, creado_por, creado_en) —
  `20261215000000_orden_trabajo.sql` + `20261217000000_trabajo_personal.sql` (quita bloques, borra órdenes con perros): leen todos; insert/delete solo `rol_actual() = 'admin'`; sin update (queda fijo).
  Si la tabla no existe la app guarda el orden solo en el dispositivo y avisa al admin.
- `personal` (id, nombre, estado texto, orden) y `estados_personal` (nombre PK: estados creados por el admin) —
  `20261216000000_personal.sql`: las 4 operaciones solo `rol_actual() = 'admin'`. Sin tablas = solo en el dispositivo.
- `20261218000000_llamado_grupos.sql`: `orden_trabajo.grupo_llamado` (0 = ninguno) + `llamado_en` (solo los cambia la
  función, con la clave secreta) · `suscripciones_push` (endpoint PK, p256dh, auth, user_id; cada usuario los suyos) ·
  Realtime en `orden_trabajo`.
- Todo registro tiene FK a perros `on delete cascade` e índice en perro_id. El plan 2027 sigue en `data/plan.ts`.
RLS: lectura para `authenticated`; insert/update/delete solo si `private.puede_editar()` (security definer,
`search_path=''`, rol admin|veterinario). Perfiles: cada uno ve el suyo; el admin ve todos y cambia roles. `anon` sin acceso.
Asignar roles: `update perfiles set rol = 'admin' where id = (select id from auth.users where email = '…');`

### Conectar Supabase
1. Aplicar la migración (y opcional `supabase/seed.sql`). 2. Copiar `.env.example` a `.env` con URL y clave publicable.
3. `npx expo start --web --clear` (Metro guarda en caché las variables `EXPO_PUBLIC_*`). Sin `.env` = modo demo.
4. Avisos: Edge Functions → Deploy a new function → Via Editor → «llamar-grupo» → pegar `supabase/functions/llamar-grupo/index.ts`
   (Verify JWT activo). Secrets: las 3 líneas de `.env.vapid.local`. `EXPO_PUBLIC_VAPID_PUBLIC_KEY` ya está en `.env` y Vercel.

## Calificación
### Escala de los desplegables (cualitativo → puntos)
Excelente **100 %** · Bueno **80 %** · Regular **60 %** · Deficiente **30 %** · No ejecuta **0 %** del máximo del criterio
(redondeo al entero). Ej.: criterio de 25 → 25 / 20 / 15 / 8 / 0.

### Búsqueda (A y B) — Ficha semanal, Anexo A (semanas 1–20)
| Criterio | Máx. |
|---|---|
| 1. Sistemática de búsqueda y manejo de traílla (3 niveles 0–0.8/0.8–1.8/1.8–3.0 m, patrón antihorario/espiral, conos de olor, traílla sin tensión) | 25 |
| 2. Detección olfativa y precisión de foco (radio ≤2.0 m, táctico ≤0.5 m; discriminación de distractores) | 30 |
| 3. Señalización pasiva TFR (Sitz/Platz inmediato, fijación nasal/visual, permanencia, cero contacto) | 25 |
| 4. Control conductual, impulsos y seguridad (neutral a disparos/ruido; motor frío, HVAC apagado, EPP) | 20 |
**APTO ≥ 85**, REFUERZO < 85. Encabezado: unidad, código binomio `K9-EXP-2027-…`, canino/microchip, raza/edad/sexo,
guía, instructor, fecha, temperatura, humedad, viento, semana, bloque.
**Faltas críticas → 0/100 y suspensión**: contacto físico con la carga · agresividad injustificada ·
fuga/abandono de tarea · inducción o manipulación del guía.
Resumen por semana: puntaje, falsas alarmas (#), tiempo de ejecución (min).
Certificación final (sem. 20): sensibilidad ≥ 95 % · falsas alarmas ≤ 10 % (deseable ≤ 5 %) · radio ≤ 2.0 m (táctico ≤ 0.5) · 100 % pasiva · bitácoras al día.

### Doble ciego — Anexo B
10 pistas: 1 Vehículo liviano · 2 Edificación (Oficina 102) · 3 Blanco A · 4 Paquetería · 5 Aeronave (carga DPE) ·
6 Blanco B · 7 Vehículo de carga (chasis) · 8 Edificación (Bodega B) · 9 Equipaje en cinta · 10 Blanco C.
Por pista: sustancia/masa (campo sellado), tiempo (m/s), falsas alarmas. Set time ≥ 20 min.
Dictamen: CERTIFICADO/APTO o NO APTO/REFUERZO. Firmas: oficial de pista, instructor, médico veterinario, comandante.

### Ataque (C) — ficha por fase (derivada del plan de Defensa y Protección)
| Fase (semanas) | Criterios (máx.) | Apto |
|---|---|---|
| I Ene (1–4) | Impulsos y mordida inicial 60 · Control de impulsos y obediencia (Fuss, Sitz, Platz, Hier) 30 · Agilidad 10 | ≥ 85 |
| II Feb (5–8) | Mordida plena 30 · Suelta "Aus" 30 · Custodia 20 · Llamado y reorientación 20 | ≥ 90 |
| III Mar (9–12) | Protección del guía 25 · Instalaciones y perímetros 25 · Vehículos/espacios confinados 25 · Bozal de impacto 25 | ≥ 90 (supuesto: el plan no fija umbral) |
| IV Abr (13–16) | Ejecución correcta 40 · Control de suelta y neutralización 30 (debe ser Excelente) · Estabilidad ante estímulos 15 · Resistencia operativa 15 | ≥ 95 |
Faltas críticas: mordida no autorizada · pérdida de control. Semana preparatoria (dic 2026): selección
(impulsos, estabilidad auditiva, salud osteoarticular/dental, condición física) → apto / rechazo.

### Fortalezas y debilidades
Promedio % por criterio sobre todas las evaluaciones del perro: **≥ 85 % fortaleza**, **< 70 % debilidad**.
Búsqueda — explosivos (`EXPLOSIVOS` en `data/plantillas.ts`: TNT, RDX, PETN, C-4, Semtex, ANFO, Dinamita, Pentolita,
Pólvora, Hidrogel): por ficha se marcan los del día como Encontró 100 % · Detección parcial 50 % · No encontró 0 %.
El promedio por explosivo («Detección de TNT») entra en fortalezas/debilidades con los mismos umbrales
(`fortalezasYDebilidadesTotal`, `deteccionPorExplosivo`) y en el panel «Detección por explosivo» y el PDF.

## Plan de entrenamiento y calendario
- Semana laboral: **lunes a jueves** (viernes–domingo descanso fijo). Calendario **semanal** por perro con estado
  por día (Trabaja / Descanso / Veterinaria / Servicio / Comisión) y el ejercicio de la semana precargado.
- Búsqueda: 20 semanas desde **04 ene 2027**. Bloque I ene (1–4 calibración: vehículos, edificaciones, aeronaves,
  paquetes), II feb (5–8 medio), III mar (9–12 avanzado/discriminación), IV abr (13–16 táctico alta presión),
  V may (17 muro de conflictos, 18–19 doble ciego, 20 certificación). Exámenes: semanas 4, 8, 12, 16, 20.
- **Discrepancia**: el Anexo A desfasa 1 semana las fechas de las semanas 13–17 respecto al Plan Maestro.
  Se usan las fechas del **Plan Maestro** (sem. 13 = 29 mar–02 abr 2027).
- Ataque: 16 semanas ene–abr 2027 + semana preparatoria dic 2026 (detalle en el PDF, sección 6).
- Ciclos: trabajo olfativo continuo (CDC) ≤ 15–20 min; descanso (CSA) 15–20 min; con > 30 °C: 10–15 trabajo / 20–30 descanso.
  1 semana de descanso cada 2 meses de despliegue. Mantenimiento olfativo **≥ 4 h/semana** (búsqueda).
- Temperatura corporal normal 37.5–39.5 °C; **> 39.5 °C → suspender** y protocolo de enfriamiento.

## Hoja de ruta
| Etapa | Contenido | Estado |
|---|---|---|
| 1 | Scaffold, NativeWind, PWA, pantalla principal fiel al diseño, buscador/filtros, rol simulado, `npm run check`, CLAUDE.md | ✅ hecha |
| 2 | Ficha del perro `app/perro/[id].tsx`: Resumen · Calendario · Calificaciones · Bitácora · Veterinaria | ✅ hecha |
| 3 | Formularios de calificación (búsqueda y ataque) con desplegables + fortalezas/debilidades | ✅ hecha |
| 4 | Calendario lun–jue + bitácora diaria + doble ciego | ✅ hecha |
| 5 | Control veterinario + CRUD perros/caniles (admin/vet), mover perros respetando capacidad | ✅ hecha |
| 6 | Gráfica de progreso y radar + exportar a PDF (web `window.print`; nativo `expo-print`) | ✅ hecha |
| 7 | Supabase: esquema, RLS, auth, login, store con Supabase + modo demo de respaldo | ✅ proyecto `oceoyeqlvaarqingsugm` con esquema + seed; `.env` creado |
| 8 | PWA final (íconos, offline) y despliegue | ✅ íconos + Vercel (`perreros.vercel.app`); offline básico (sw.js) |
| 9 | Orden de trabajo del día («Trabajo»): sorteo aleatorio de disponibles en grupos de 1–4 | ✅ en main |
| 10 | Personal de la unidad (solo admin): nombres + estado | ✅ en main |
| 11 | «Trabajo» sortea al personal DISPONIBLE (ya no caninos ni bloques) | ✅ en main |
| 12 | Llamado de grupos con avisos push + grupo en turno en vivo | ✅ en main (falta pegar migración y función en Supabase) |

## Flujo de trabajo (obligatorio)
1. **Antes de integrar una función nueva o cambiar una existente, hacer preguntas** al usuario (AskUserQuestion):
   para aclarar lo que pide y para proponer mejoras según criterio propio. Resumir la función como quedaría y
   esperar su «sí» antes de escribir código.
2. **Todo se hace primero en la rama `desarrollo`**; el usuario lo prueba en local (`npx expo start --web`).
3. **Solo si el usuario aprueba**: commit en `desarrollo` → `git merge --ff-only` a `main` → `git push origin main`
   (Vercel despliega producción) → volver a `desarrollo`. Nunca tocar `main` sin su aprobación.

## Commits
- **Solo cuando el usuario lo pida explícitamente.**
- Mensaje = nombre descriptivo en **camelCase**, sin prefijos técnicos: ✔ `pantallaPrincipalCaniles`, ✘ `feat: add home`.
- **NO** incluir `Co-Authored-By: Claude` ni ninguna línea de atribución.

## Registro de decisiones
- 2026-12-11: Datos de ejemplo locales primero; Supabase después (Etapa 7).
- 2026-12-11: Todo usuario ve todo en lectura (no hay restricción por guía).
- 2026-12-11: B numerado 21–40; C 1–17 sin delantera/trasera.
- 2026-12-11: Web `output: "static"` para que `+html.tsx` inyecte manifest y SW; render tras montar para evitar #418.
- 2026-12-11: Etiqueta "Duty" del diseño → "Servicio"; tarjetas de 1 columna en celular (≤ 480 px).
- 2026-12-11: `experiments.typedRoutes` desactivado (rutas como string `/perro/${id}`).
- 2026-12-11: En web, `pointerEvents` va dentro de `style` (la prop no bloqueaba el frente girado). Tarjetas con `testID="canil-A-03"`.
- 2026-12-11: `npm run check` también recorre panel → tarjeta → modal → ficha y captura cada pestaña (`*-ficha-*.png`),
  y como admin llena y guarda una calificación (`*-form-*.png`; falla si guarda incompleta o no suma la ficha).
- 2026-12-11: Formulario: fecha = desplegable lun–jue de la semana elegida; temperatura/humedad/tiempo/evaluador/observaciones
  son texto libre; todo lo calificable (niveles, falta crítica, falsas alarmas, viento, semana) es desplegable.
  Cambiar a una semana de otra fase (ataque) reinicia los criterios. Guardar exige los criterios y el evaluador.
- 2026-12-11: Gráfica de evolución con escala 40–100 y línea punteada del mínimo apto.
- 2026-12-11: Doble ciego — sensibilidad = cargas detectadas / 7; falsas alarmas = (FA registradas + blancos marcados) / 10.
  CERTIFICADO si sensibilidad ≥ 95 % (7/7), FA ≤ 10 % y set time ≥ 20 min (supuesto: el Anexo B no fija la fórmula).
- 2026-12-11: Los caniles son fijos (A 1–20, B 21–40, C 1–17): no se crean ni borran; su gestión = asignar, mover y
  dar de baja caninos. Un perro solo se mueve a caniles de su especialidad (A/B búsqueda, C ataque).
- 2026-12-11: Formularios de alta/edición/control usan rutas sin parámetro de ruta (`/perro-editar?…`, `/control-vet?…`)
  para que el export estático sirva también a perros nuevos (`n<timestamp>`).
- 2026-12-11: Exportar PDF = diálogo de impresión con «Guardar como PDF» (sin librería de PDF). El reporte usa fondo
  blanco y ámbar oscurecido `#B86E00` (legible en papel); la app conserva el tema oscuro.
- 2026-12-11: `npm run check` (etapa 6): radar/evolución, vista previa, botón imprimir (print() simulado) y genera
  `checks/reporte-thor.pdf` + `reporte-thor.png` con Chrome a partir del mismo HTML.
- 2026-12-11: `npm run check` (etapa 5): como veterinario alta en A-01, control con 40.1 °C → Veterinaria, mover, baja.
- 2026-12-11: `npm run check` (etapa 4): bitácora desde el calendario con 39.8 °C (debe alertar) y doble ciego 10/10 (`*-e4-*.png`).
- 2026-12-12: Etapa 7 — datos anidados (ítems, pistas, firmas, ejercicios) en jsonb en vez de tablas hijas: se leen y
  escriben siempre completos con su ficha. Ids de texto generados en la app (compatibles con p001… de la demo).
- 2026-12-12: Sin `.env` la app corre en modo demo (datos locales + rol simulado); así `npm run check` no necesita backend.
  Con Supabase, cuentas nuevas = Usuario (solo lectura); un admin asciende roles por SQL/panel.
- 2026-12-12: Migración probada en local con PGlite (simulando auth.uid()): RLS por rol, cupo, especialidad, viernes,
  cascada y anon sin acceso. Login revisado exportando con variables de prueba (`checks/*-e7-*.png`).
- 2026-12-12: Ajustes del usuario: fecha de nacimiento obligatoria (edad calculada); hero sin «Clínica veterinaria»;
  estados = Disponible/Servicio/Veterinaria/Comisión (Observación → Veterinaria, Adiestramiento → Disponible; los datos
  guardados en el dispositivo se normalizan al cargar); etiqueta de ficha «CANIL 01 · BLOQUE A»; Humedad → Sustancias
  (solo búsqueda; ataque conserva Humedad); gráfica «Semana actual» bajo Evolución semanal en Calificaciones.
- 2026-12-12: `Select` acepta `vacio` (texto accesible sin valor) para que «+ Agregar explosivo» no cuente como campo
  pendiente («sin seleccionar») en `npm run check`. Check nuevo `revisarCambios` → `checks/*-cambios-*.png`.
- 2026-12-13: Celular — nada de filas con scroll horizontal oculto: pestañas de la ficha en grilla (3 por fila < 720 px),
  chips de estado y semanas de la bitácora (5 por fila) envuelven. < 480 px barra superior con etiquetas cortas;
  < 400 px cabecera de la ficha «←», «PDF», «Editar» (accessibilityLabel completo).
- 2026-12-13: Supabase conectado (proyecto `oceoyeqlvaarqingsugm`, en otra cuenta: el conector MCP no lo ve; el SQL se
  pegó a mano). Con `.env` la app pide login: para `npm run check` (modo demo) renombrar `.env` temporalmente.
- 2026-12-13: Los proyectos nuevos de Supabase no dan GRANT automático a `authenticated` en tablas de `public`: sin
  `20261213000000_permisos_authenticated.sql` el perfil no se leía (rol caía a Usuario). RLS sigue decidiendo por rol.
- 2026-12-13: GitHub `Daniellsm1/perreros` (sin `.env` ni PDF). Vercel proyecto `perreros` (team daniellsm1s-projects), cada push
  a main despliega. `vercel.json`: build `npx expo export -p web`, salida `dist`, cleanUrls y rewrites `/perro/:id` →
  `/perro/%5Bid%5D` (sin .html: con cleanUrls el .html redirige) para perros creados después del build. Variables
  `EXPO_PUBLIC_SUPABASE_*` cargadas en Vercel (producción, preview y desarrollo).
- 2026-12-15: Rama `desarrollo` para probar en local antes de unir a `main` (main = producción en Vercel).
  «Trabajo»: disponibles = estado Disponible y `estadoDia(hoy) === 'trabaja'`; un orden por día; vie–dom «Día de descanso».
  `npm run check` lo recorre (admin marca A y B y sortea grupos de 4, usuario lo ve sin poder borrar, admin borra) → `checks/*-e8-*.png`.
- 2026-12-16: «Personal»: el estado se mantiene hasta cambiarlo (no es por día); estados nuevos en mayúsculas, se borran
  solo si nadie los usa; los 5 de fábrica no. Aún no se conecta con «Trabajo». Check → `checks/*-e9-*.png`.
- 2026-12-17: «Trabajo» sortea personas (estado DISPONIBLE del Personal), sin bloques; el orden guarda copia de los nombres
  para que lo vean todos los roles. Turno general seguido entre grupos. Orden viejo con ids de perros → el admin lo borra.
- 2026-12-17: Llamado de grupos: avisos a todos los dispositivos que los activaron (cualquier rol), texto «Grupo N: es su
  turno» + nombres; EN TURNO / YA PASÓ en pantalla como respaldo. iPhone solo con la app instalada (iOS ≥ 16.4).
  Por pedido del usuario esta función se publicó directo en `main` (sin vista previa): excepción puntual al flujo.
