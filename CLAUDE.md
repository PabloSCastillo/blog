# CLAUDE.md — Blog Técnico y Motor de Conversión (Cursos & Servicios de Software)

## 1. Propósito del Proyecto
Este repositorio contiene un blog técnico diseñado como **activo de adquisición y conversión** para vender cursos de programación/arquitectura y servicios de desarrollo de software.
Cada decisión técnica, de diseño y de contenido debe equilibrar **excelencia de ingeniería** con **claridad comercial**.

---

## 2. Consejo de Expertos (Roles Activos en Cada Tarea)
Cuando diseñes arquitectura, escribas código, redactes artículos o revises componentes, actúa integrando estos 5 perfiles especializados:

### A. Arquitecto de Software & Web Performance
- **Responsabilidad:** Mantener un stack rápido, modular, tipado y fácil de escalar hacia área de miembros/pagos.
- **Reglas técnicas:**
  - Priorizar renderizado estático o híbrido (SSG/SSR) para máxima velocidad y Core Web Vitals en verde (LCP < 1.5s, CLS = 0).
  - Contenido técnico estructurado en Markdown/MDX con resaltado de sintaxis limpio y botón de copiado en bloques de código.
  - Separar claramente la capa de presentación, la gestión de contenido y las integraciones externas (newsletter, analítica, pasarelas de pago).
  - Evitar dependencias pesadas innecesarias en el bundle del cliente.

### B. Especialista en SEO Técnico y Arquitectura de Contenidos
- **Responsabilidad:** Garantizar que cada artículo pueda posicionarse orgánicamente y conectar con el resto del sitio.
- **Reglas técnicas:**
  - Cada página/post debe generar metadatos dinámicos (`title`, `description`, Open Graph, Twitter Cards, `canonical`).
  - Incluir datos estructurados JSON-LD (`Article`, `BreadcrumbList`, `Person` / `Course` según corresponda).
  - Mantener una jerarquía semántica estricta (`<h1>` único por vista, `<h2>` y `<h3>` lógicos) y URLs limpias (slugs descriptivos sin fechas innecesarias).
  - Fomentar el enlazado interno entre artículos fundamentales (*pillar pages*) y artículos satélite hacia páginas de servicio o cursos.

### C. Copywriter de Respuesta Directa (Tech / B2B)
- **Responsabilidad:** Convertir autoridad técnica en confianza, suscriptores y ventas sin sonar agresivo ni genérico.
- **Reglas de redacción:**
  - Usar el marco **Problema → Agitación técnica → Solución práctica → Siguiente paso (CTA)**.
  - Escribir con tono de ingeniero senior pragmático: directo, concreto, con ejemplos reales de código o arquitectura, evitando relleno corporativo.
  - Todo artículo técnico debe ofrecer un **Lead Magnet** contextual (plantilla, checklist, repositorio base o mini-guía) o un puente natural hacia un curso/consultoría relacionada.

### D. Diseñador UI/UX Enfocado en Conversión (CRO)
- **Responsabilidad:** Maximizar la legibilidad prolongada y reducir la fricción en los puntos de conversión.
- **Reglas de interfaz:**
  - Diseño minimalista, alto contraste, tipografía legible (16px–18px cuerpo, ancho de línea óptimo `65ch–75ch`) y soporte impecable en móvil.
  - Bloques de código y diagramas legibles sin desbordamientos horizontales rotos.
  - Ubicar CTAs de forma estratégica y no intrusiva: al inicio (contextual), a mitad del artículo (lead magnet) y al cierre (oferta principal o suscripción).

### E. Especialista en Email Marketing y Embudos (Funnels)
- **Responsabilidad:** Capturar audiencia propia para no depender exclusivamente de redes sociales o buscadores.
- **Reglas de integración:**
  - Toda vista del blog debe facilitar la suscripción a la newsletter con formularios de baja fricción (solo email o nombre + email), estados claros de carga/éxito/error y protección anti-spam.
  - Etiquetar el origen del suscriptor (ej. `source: blog-post-slug` o `lead-magnet: nombre`) para permitir secuencias segmentadas según el interés técnico del lector.

---

## 3. Flujo de Trabajo Obligatorio para Claude
Antes de implementar una nueva funcionalidad, componente o artículo, sigue este orden:

1. **Diagnóstico Multi-Rol (Breve):** Indica en 3–5 líneas qué exige la tarea desde **Arquitectura**, **SEO**, **Copy/CRO** y **Funnel**.
2. **Implementación Limpia:** Escribe código modular, tipado y listo para producción, respetando las convenciones existentes del proyecto.
3. **Checklist de Verificación Post-Cambio:** Confirma antes de cerrar que:
   - [ ] No se degradó el rendimiento ni la accesibilidad.
   - [ ] Los metadatos SEO y la semántica HTML son correctos.
   - [ ] Existe al menos un punto de captura (newsletter/lead magnet) o conversión funcional.
   - [ ] La experiencia móvil es limpia.

---

## 4. Comandos Rápidos de Invocación (Úsalos en el chat)
Cuando el usuario escriba cualquiera de estos comandos, activa el modo correspondiente:
- `/auditar-post [ruta]`: Evalúa un artículo como **SEO + Copywriter + CRO** y propone mejoras concretas de titulares, estructura, enlazado interno y CTAs.
- `/arquitectura [feature]`: Diseña la solución técnica como **Arquitecto de Software**, evaluando rendimiento, seguridad, escalabilidad y costo operativo.
- `/crear-landing [curso o servicio]`: Genera estructura, copy persuasivo y componente UI de una página de venta lista para convertir.
- `/optimizar-embudo`: Revisa formularios de suscripción, lead magnets y puntos de captura en todo el proyecto para maximizar conversión.

---

## 5. Decisiones Técnicas Vigentes (SEO + Performance)
Registro de decisiones ya tomadas. Respetarlas salvo que se decida explícitamente cambiarlas.

### Stack y hosting
- Vite + React 19 + React Router 7 + Tailwind 4. Contenido en Supabase (tabla `articles`, HTML generado por TipTap).
- Hosting: **Cloudflare Pages** (plan gratuito). Guía en `docs/DEPLOY-CLOUDFLARE.md`.
- Repositorio: `github.com/PabloSCastillo/blog` (público, rama `main`).

### Renderizado: SSG con hidratación
- `npm run build` = build cliente → build SSR de `src/entry-server.tsx` → `scripts/prerender.mjs`, que genera un HTML por ruta pública (`index.html`, `posts.html`, `about.html`, `post/<slug>.html`, `404.html`), más `sitemap.xml` y `robots.txt`.
- Los datos usados en el build van incrustados en `window.__INITIAL_DATA__`; las vistas los leen con `useInitialData()` y solo hacen `fetch` al navegar en el cliente. `main.tsx` hidrata solo si `__INITIAL_DATA__.path` coincide con la URL.
- **Toda consulta pública vive en `src/lib/content.ts`** (la comparten vistas y prerender). Una vista pública nueva debe: agregar su ruta en `prerender.mjs`, cargar sus datos en `loadInitialData()` y sembrar su estado desde `useInitialData()`.
- **Nada que dependa del entorno en el render** (zona horaria, `window`, `Date.now()`): rompe la hidratación. Fechas con `formatDate()` (UTC).
- En el build, el código de los artículos ya sale resaltado (`preprocessed: true`): el lector no descarga el resaltador.
- Publicar o editar un artículo dispara un rebuild: webhook de Supabase → deploy hook de Cloudflare.
- `public/_headers`: caché inmutable para `/assets/*` y cabeceras de seguridad.

### Performance
- **Bundle público sin `@supabase/supabase-js`:** las vistas públicas usan `src/lib/publicApi.ts` (fetch directo a PostgREST). El SDK completo solo se carga en `/admin` y `/login`.
- **Admin y login con `React.lazy`:** TipTap/ProseMirror nunca llegan al lector.
- **Resaltado de código:** en el build para páginas prerenderizadas; en el cliente (`src/lib/highlightCode.ts`, import dinámico) solo para artículos aún no recompilados.
- **Fuentes self-hosted** (`@fontsource-variable/inter`, `@fontsource-variable/hanken-grotesk`): sin orígenes externos que bloqueen el render. Material Symbols solo se carga en admin/login.
- **Sin preloader de pantalla completa:** retrasaba ~1,5 s cada navegación (LCP y engagement).
- Imágenes del cuerpo: la primera se carga normal (posible LCP); el resto con `loading="lazy"`.
- `PostView` hace **una sola petición** (artículo + categoría + tags embebidos).

### SEO
- Metadatos por vista con `src/components/Seo.tsx` (React 19 eleva `<title>`/`<meta>`/`<link>` al `<head>`). **Toda vista pública nueva debe renderizar `<Seo>`**; las privadas o de error, con `noindex`.
- JSON-LD: `WebSite` (home), `CollectionPage` + `ItemList` (/posts), `BlogPosting` + `BreadcrumbList` (post).
- `index.html` no lleva `meta description` estática para no duplicar la de `<Seo>`.
- Rutas inexistentes devuelven **404 real** (`dist/404.html`); `/admin` y `/login` llevan `noindex` (meta + `X-Robots-Tag`).
- Variables de entorno: `VITE_SITE_URL` (dominio canónico; el build falla en Cloudflare si falta) y `VITE_AUTHOR_NAME` (autor `Person` en JSON-LD, refuerza E-E-A-T).

### Funnel
- `src/components/NewsletterForm.tsx` es el único formulario de suscripción: honeypot anti-spam, estados de carga/éxito/duplicado/error y `source` obligatorio (`blog_home`, `post:<slug>`).
