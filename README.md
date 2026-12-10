# Tablero Integral y Motor de Pruebas de Estrés — Polinizando Oaxaca A.C.

Aplicación web interactiva (React + Vite + TypeScript + Tailwind CSS + Recharts) que presenta, permite filtrar, exportar y someter a pruebas de estrés todos los datos del informe integral en 3 partes de **Polinizando Oaxaca A.C.** (Oriente del Istmo de Tehuantepec, 2026–2028; corte de información: **3 de diciembre de 2026**).

---

## 1. Arquitectura modular y qué hace cada módulo

Los datos fuente están separados por módulo en `/src/data/*.json` y se cargan bajo demanda (`React.lazy` + `Suspense` + `import()` dinámico) para mantener la carga inicial ligera y escalar sin degradar el rendimiento.

- **M0. Portada / Visión de conjunto (`/src/components/modules/Module0Overview.tsx`, `/src/data/m0_overview.json`)**
  - Cifras ancla verificables: Plan total **$3,539,944 MXN**, confirmado en plan **$3,145,658 (88.9 %)**, brecha **$394,286**, recibido real **$0**, **5 municipios**, **150–227 apicultores**.
  - Semáforo anual (Año 1 ámbar 86.4 %, Año 2 verde 100 %, Año 3 rojo parcial 69.8 %), alertas críticas (Whitley ciclo 2028 como asignación de planeación, doble conteo potencial de **$395,125**, recibido $0, testimonio «hasta 50 %» categoría C), responsables reales y **prueba de estrés de financiamiento por fuente**.
- **M1. Diagnóstico (`/src/components/modules/Module1Diagnostico.tsx`, `/src/data/m1_diagnostico.json`)**
  - **M1.1**: Ciclo de 4 pasos, testimonio 2017 categoría C («hasta 50 %»), línea de tiempo 2017 → Hoy y árbol del problema editable visualmente en memoria.
  - **M1.2–M1.3**: Población (150–227 apicultores, 5,850–8,853 colmenas estimadas con barra de incertidumbre), análisis geográfico (61 % / 19 % / 14 % / 3 % / corredor), mapa esquemático relativo sin coordenadas inventadas, tarjeta de cifra en disputa (19,211.65 ha SIAP 2022 vs. 23,000–40,000 ha) y **motor de estrés de población y territorio**.
  - **M1.4–M1.7**: TDA asimétrico con filtro por grado de evidencia (A–F), tabla filtrable de actores y vacío central («quién falta»: monitoreo y mediación = nadie), matriz de vacíos, 3 barreras estructurales y diferenciador.
  - **M1.8–M1.9**: Teoría del Cambio (fases 1–3, C1–C5 con **C2 núcleo** y **C5 condicional**), outputs vs. outcomes, PESTEL, 8 riesgos y **motor de estrés de supuestos S1–S6**.
  - **M1.10–M1.12**: KPI-E01…E08 («Por definir tras línea base»), simulador de línea base de prueba, **los 10 escenarios de estrés del PDF** (8 resisten/se adaptan; E1 y E3 más disruptivos; C2 resiste/se adapta en 9 de 10; «sin comprador» solo rompe C5) e índice buscable de **22 fuentes Oxford**.
- **M2. Planeación estratégica, operativa y gobernanza (`/src/components/modules/Module2Planeacion.tsx`, `/src/data/m2_planeacion.json`)**
  - **M2.1–M2.6**: Árbol de soluciones, priorización en 5 pasos (restauración diferida), identidad institucional (8 valores clicables), estrategia externa con puerta de decisión, estrategia interna (9 procesos y ciclo MEAL), matriz OE-01…OE-06 e iniciativas A–D.
  - **M2.7**: POA Años 1, 2 y 3 con semáforos (`ACT-19` en $0 sin financiador; `ACT-16` y `ACT-18` en rojo), comparador interanual y **motor de estrés de recorte presupuestal (0–60 %)** protegiendo el núcleo mínimo viable C1 + C2.
  - **M2.8**: Gobernanza (5 planos, RACI, regla de pagos, conflictos de interés, quejas, riesgos, sucesión, continuidad y 6 controles financieros mínimos).
- **M3. Procuración integral (`/src/components/modules/Module3Procuracion.tsx`, `/src/data/m3_procuracion.json`)**
  - **M3.1**: Calendario del donante, campaña de floración 1–14 dic 2026, ventanas críticas (CFH 22 dic 2026, PPD-GEF 30 mar 2027, Whitley 2028, Amanda Rimoch 19 mar 2027, Monarch Depot 31 ene 2027) y **simulador de retrasos en semanas**.
  - **M3.2**: Proyecto MIP ($1,743,545 otorgados al 50 %, desglose por categoría y fuentes, ajuste de alcance 10→5 parcelas, 25→17 monitores, 200→140 productores, banderas detectadas).
  - **M3.3–M3.4**: Buyer personas (A, B, C) y ruta del donante (5 etapas) etiquetadas explícitamente como **HIPÓTESIS — NO SON DATOS MEDIDOS**, con **simulador de embudo y donantes por arquetipo** frente a la brecha de $394,286.
  - **M3.5**: Réplica visual de las **24 pestañas** (`00_LEEME` a `21_DICCIONARIO_DATOS`), CRM de financiadores (campos no publicados dejados en blanco) y descarga CSV.
- **Resumen de Resiliencia (`/src/components/modules/ResilienceSummaryView.tsx`)**
  - Tabla agregada en tiempo real con el estado de cada módulo, exportación CSV/PDF y botón global «Restablecer todo».

---

## 2. Cómo correrlo en local

Requisitos: Node.js 20+ y npm.

```bash
npm install
npm run dev
```

Abre `http://localhost:3000`. Para verificar compilación de producción y tipado TypeScript:

```bash
npm run lint
npm run build
npm run preview
```

---

## 3. Despliegue paso a paso en Cloudflare Pages

El proyecto está listo para desplegarse como aplicación estática de alto rendimiento en **Cloudflare Pages** (sin claves ni backend obligatorio).

### Archivos de configuración incluidos
- `wrangler.toml`: define `pages_build_output_dir = "dist"`.
- `public/_headers`: configura **CSP** (`Content-Security-Policy`), cabeceras de seguridad (`X-Frame-Options`, `X-Content-Type-Options`) y caché inmutable (`max-age=31536000`) para `/assets/*`, además de `no-cache` para `/index.html`.
- `public/_redirects`: regla `/* /index.html 200` para soporte de rutas SPA.

### Opción A · Conexión automática vía GitHub / GitLab
1. Sube este repositorio a GitHub o GitLab.
2. En el panel de Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Selecciona el repositorio y configura el build:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. **Variables de entorno**: no se requieren secretos para la versión estática. Si agregas analítica o endpoints futuros, configúralos en *Settings → Environment variables*.
5. Haz clic en **Save and Deploy**. Cloudflare emitirá HTTPS automático sobre `*.pages.dev`.
6. **Dominio personalizado y HTTPS**: en *Custom domains → Set up a custom domain*, agrega tu dominio (p. ej. `tablero.polinizandooaxaca.org`) y apunta el registro CNAME indicado; Cloudflare aprovisiona el certificado TLS/SSL automáticamente.

### Opción B · Despliegue directo con Wrangler CLI
```bash
npm run build
npx wrangler login
npx wrangler pages deploy dist --project-name=polinizando-oaxaca-dashboard
```
Para actualizar el sitio tras cualquier cambio en los datos JSON o componentes:
```bash
npm run build && npx wrangler pages deploy dist --project-name=polinizando-oaxaca-dashboard
```

### Verificación post-despliegue
1. Comprueba la URL de producción y verifica que el título muestre `Polinizando Oaxaca A.C.`.
2. Navega por M0, M1, M2, M3 y Resumen de Resiliencia confirmando que los gráficos Recharts renderizan y no hay errores de consola ni bloqueo de fuentes por CSP.
3. Ejecuta una prueba de estrés (ej. «Quitar doble conteo $395,125» en M0 y «E10 Sin comprador» en M1.10) y verifica que «Restablecer todo» restaure los valores base y la descarga CSV/PDF funcione.

---

## 4. Cómo agregar un nuevo escenario de estrés

1. Abre `/src/utils/stressEngine.ts` y define la función pura de cálculo (input → output con `semaforo`, `explicacion` y `formula` visible).
2. Si es un nuevo escenario de Teoría del Cambio, añade una entrada al arreglo `indicadoresEstres.escenariosEstres` en `/src/data/m1_diagnostico.json`.
3. Envuelve los controles del módulo con `<StressPanelShell>` de `/src/components/ui/SharedUI.tsx` y registra el resultado en `resilienceSummaries` dentro de `/src/App.tsx`. No es necesario modificar los demás módulos.

---

## 5. Pruebas de carga y estrés técnico del dashboard (1,000 usuarios concurrentes)

El proyecto incluye `/scripts/k6-stress-test.js` para probar la capacidad de respuesta de la URL desplegada en Cloudflare Pages bajo **1,000 usuarios concurrentes**.

```bash
# Instalar k6 (https://k6.io/docs/get-started/installation/)
k6 run -e BASE_URL=https://polinizando-oaxaca-dashboard.pages.dev scripts/k6-stress-test.js
```

**Métricas clave a revisar tras la ejecución:**
- **TTFB (`ttfb_ms` p95 < 300 ms)**: tiempo hasta el primer byte servido desde la red edge de Cloudflare.
- **Errores 5xx / `http_req_failed` (< 1 %)**: debe ser `0.00 %` al servirse activos estáticos cacheados.
- **Tiempo de render por módulo (Lighthouse / DevTools Performance)**: verificar que el cambio entre M0–M3 y el recálculo de sliders permanezcan por debajo de `100 ms` por interacción y Lighthouse ≥ 90 en Performance y Accesibilidad.

---

## 6. Campos pendientes de validación (no inventados)

- Desglose poblacional por estrato, género y pertenencia indígena (pendiente de censo propio en Fase 1).
- Metas numéricas de indicadores `KPI-E01`…`E08` y `OE-01`…`OE-06` («Por definir tras línea base»).
- Puestos «Por contratar» (Territorial, MEAL y Datos, Técnico de Campo) y «Por definir» (Consejo/Patronato, Especialista Técnico Externo, Enlace de Quejas, Comunicación).
- Discrepancia de superficie de mango (`19,211.65 ha` SIAP 2022 vs. `23,000–40,000 ha` periodísticas).
- Elegibilidad geográfica del Istmo en PPD-GEF Fase 8 y resolución del doble conteo de `$395,125` (Rufford + Global EbA).
- Datos de contacto y montos no publicados en el PDF dentro del CRM `FIN-01…FIN-30` (dejados intencionalmente en blanco).

---

## 7. Lista de verificación de aceptación

- [x] Los 5 módulos (M0–M3 con subsecciones + Resumen de Resiliencia) están implementados y navegables.
- [x] Las cifras ancla coinciden con el PDF (`$3,539,944`; `88.9 %`; brecha `$394,286`; recibido `$0`) y se verifican en M0, M2.7, M3.5 y Resumen.
- [x] Cada módulo tiene su panel de prueba de estrés funcional, reversible, con fórmula visible y semáforo.
- [x] El escenario de Teoría del Cambio reproduce: 8 resisten/se adaptan, C2 resiste/se adapta en 9/10, «sin comprador» solo rompe C5.
- [x] «Hasta 50 %» aparece siempre etiquetado como testimonio 2017 categoría C.
- [x] Whitley aparece como asignación de planeación (ciclo 2028) y el doble conteo `$395,125` como alerta.
- [x] Nombres reales (`Carlos López Montero`, `Steffi Guadalupe Morales Castro`) y «Por contratar / Por definir» exactamente como en el PDF.
- [x] Descarga CSV/PDF por tabla y por escenario.
- [x] `npm run build` sin errores; archivos listos para Cloudflare Pages (`wrangler.toml`, `public/_headers`, `public/_redirects`).
- [x] Interfaz 100 % en español, responsive, accesible y con modo oscuro opcional.
