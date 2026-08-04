# Dashboard IA Models

Panel en vivo con las views y likes de Amara Sloan y Chloe Carter
(Instagram + Facebook), con desglose de hoy / semana / mes / total.

## Cómo funciona

- Un cron job (`/api/cron/collect`) se ejecuta automáticamente **cada hora**
  y guarda una "foto" (snapshot) de los totales actuales en la base de
  datos de Vercel.
- La web (`/`) lee esos snapshots y calcula las diferencias para mostrar
  hoy / semana / mes / total. Se refresca sola cada minuto.

## Puesta en marcha (Vercel)

1. Sube este proyecto a un repositorio de GitHub.
2. En Vercel: "Add New" → "Project" → importa ese repositorio.
3. Antes de darle a "Deploy", ve a "Environment Variables" y añade:
   - `META_TOKEN_AMARA` → el token de página de Amara Sloan
   - `META_TOKEN_CHLOE` → el token de página de Chloe Carter
   - `CRON_SECRET` → cualquier texto largo que inventes tú (ej. una contraseña)
4. Dale a "Deploy".
5. Cuando termine, ve a la pestaña **Storage** del proyecto en Vercel →
   "Create Database" → elige **KV** (o "Redis") → conéctala a este proyecto.
   Vercel añadirá solo las variables `KV_REST_API_URL` y `KV_REST_API_TOKEN`
   que la librería `@vercel/kv` necesita — no hay que copiarlas a mano.
6. Vuelve a "Deployments" y haz un "Redeploy" para que la app detecte
   la base de datos ya conectada.

## Primeros datos

El cron tarda hasta 1 hora en ejecutarse solo por primera vez. Si no
quieres esperar, puedes forzarlo manualmente visitando en el navegador:

```
https://TU-DOMINIO.vercel.app/api/cron/collect
```

(Esto pedirá el `CRON_SECRET` como cabecera de autorización si lo has
configurado — para la primera prueba puedes dejarlo vacío en Vercel,
probar, y añadirlo después por seguridad.)

## Renovar los tokens

Los tokens de página duran 60 días. Cuando caduquen, genera unos nuevos
desde el Usuario del Sistema en business.facebook.com y actualízalos en
Vercel → Project Settings → Environment Variables.
