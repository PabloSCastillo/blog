# Deploy en Cloudflare Pages (plan gratuito)

El build genera HTML estático por página (`npm run build` → `dist/`). Cloudflare lo sirve desde su CDN; Supabase sigue siendo la base de datos y se consulta por HTTPS, así que no hay nada especial que configurar para que funcionen juntos.

## 1. Subir el código a GitHub
Cloudflare Pages despliega desde un repositorio. Crear un repo **privado** en GitHub y subir el proyecto. `.env.local` no se sube: está en `.gitignore`.

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin git@github.com:<usuario>/blog_castle.git
git push -u origin main
```

## 2. Crear el proyecto en Cloudflare Pages
Dashboard de Cloudflare → **Workers & Pages → Create → Pages → Connect to Git** → elegir el repo.

| Campo | Valor |
|---|---|
| Framework preset | `None` |
| Build command | `npm run build` |
| Build output directory | `dist` |

**Environment variables** (Production y Preview):

| Variable | Valor |
|---|---|
| `VITE_SUPABASE_URL` | el mismo de `.env.local` |
| `VITE_SUPABASE_ANON_KEY` | el mismo de `.env.local` |
| `VITE_SITE_URL` | `https://<proyecto>.pages.dev` (después, tu dominio) |
| `VITE_AUTHOR_NAME` | tu nombre, como querés que aparezca como autor |

La versión de Node se toma de `.node-version` (22). Si falta `VITE_SITE_URL`, el build falla a propósito: sin ella, Google recibiría URLs canónicas incorrectas.

## 3. Recompilar al publicar un artículo
Cada artículo es un HTML generado en el build, así que hay que recompilar cuando cambia el contenido.

1. Cloudflare: proyecto → **Settings → Builds → Deploy hooks → Add** (rama `main`). Copiar la URL.
2. Supabase: **Database → Webhooks → Create a new hook**
   - Table: `articles`
   - Events: Insert, Update, Delete
   - Type: HTTP Request, método `POST`, URL: la del deploy hook.

El sitio queda actualizado en ~1–2 minutos después de publicar. Mientras tanto, el artículo nuevo ya se ve en el navegador; solo Google espera al build.

> Guardar un borrador también dispara un build. El plan gratuito permite 500 builds por mes, de sobra para un blog.

## 4. Dominio propio (cuando lo compres)
1. Comprarlo en **Cloudflare Registrar** (precio de costo, sin recargos) o apuntar el DNS de otro registrador a Cloudflare.
2. Proyecto de Pages → **Custom domains → Set up a domain**.
3. Cambiar `VITE_SITE_URL` al dominio nuevo y volver a desplegar (**Deployments → Retry deployment**).

La URL `*.pages.dev` sigue funcionando, pero cada página declara su canonical en el dominio propio, así que Google indexa solo ese.

## 5. Google Search Console
1. Agregar la propiedad de tipo **Dominio** y verificarla con el registro TXT (en Cloudflare DNS se agrega en un clic).
2. **Sitemaps** → enviar `https://<dominio>/sitemap.xml`.
3. Probar un artículo con **Inspección de URL** y con la [prueba de resultados enriquecidos](https://search.google.com/test/rich-results) (valida el JSON-LD).
