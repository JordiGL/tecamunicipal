# Teca Municipal (`tecamunicipal.cat`)

Índice limpio y buscable de documentación municipal pública con enlaces directos a fuentes oficiales (sin alojar PDFs ni datos personales de terceros), con cuentas opcionales sin contraseña para seguir temas y recibir avisos.

Iniciativa independiente y no oficial. Catalán (`ca`) como idioma principal y castellano (`es`) incluido mediante `next-intl`.

## Desarrollo local

Requisitos: Node `>= 22` (ver `.nvmrc`) y Docker Desktop.

```bash
# 1. Instalar dependencias y generar el cliente de Prisma
npm install

# 2. Copiar variables locales de ejemplo (nunca apuntar a la BD real en local)
cp .env.example .env

# 3. Arrancar PostgreSQL local en Docker (puerto 5433)
npm run db:up

# 4. Aplicar migraciones y cargar datos ficticios de prueba
npm run db:migrate
npm run db:seed

# 5. Arrancar el servidor de desarrollo
npm run dev
```

- En local (`ALLOW_DEV_MAGIC_LINK=true`), el acceso sin contraseña en `/ca/opcions?tab=compte` muestra directamente el enlace de acceso sin necesitar servidor SMTP.
- Los correos declarados en `ADMIN_EMAILS` reciben rol de administrador y acceden a `/ca/admin`.

## Verificación antes de desplegar

```bash
npm run typecheck
npm run lint
npm run test
npm run depcruise
npm run build
npm run test:e2e
```

## Despliegue en producción (Vercel UE + Supabase)

1. **Base de datos (Supabase en región UE):**
   - Aplicar migraciones sobre una copia previa: `npx prisma migrate deploy`.
   - Ejecutar `prisma/supabase-rls.sql` para activar Row Level Security en todas las tablas.
   - Programar copia de seguridad automática cifrada en otro destino y **probar a restaurarla al menos una vez** antes de abrir la web.
2. **Variables de entorno en Vercel (región UE):**
   - `DATABASE_URL`: cadena de conexión de producción (nunca la misma que local).
   - `NEXT_PUBLIC_SITE_URL`: `https://tecamunicipal.cat`.
   - `ADMIN_EMAILS`: correos de administración separados por comas.
   - `RESEND_API_KEY` y `EMAIL_FROM` (ej. `Teca Municipal <avisos@tecamunicipal.cat>`): envío real de códigos de 6 dígitos y avisos por correo.
   - *(Opcional)* `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`: activa el botón «Continuar con Google».
   - **No definir** `ALLOW_DEV_MAGIC_LINK` en producción.
3. **Antes de abrir al público:**
   - Probar en un móvil real (360–430 px), en claro y oscuro, en `ca` y `es`.
   - Verificar `robots.txt`, `sitemap.xml`, `opengraph-image` y cabeceras de seguridad.
   - Activar verificación en dos pasos (2FA) en GitHub, Vercel y Supabase.
