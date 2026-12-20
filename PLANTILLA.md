# Modelo de web

Directrices para crear una web nueva, del tema que sea: herramientas, estructura, diseño, componentes, textos, seguridad, tests y despliegue.

**Este archivo se basta solo.** No depende de ningún otro proyecto: lo necesario para empezar está en el anexo de código.

## Cómo usarlo

1. Crear una carpeta vacía y copiar dentro este archivo.
2. Rellenar la ficha del punto 1.
3. Pedirle a Claude: *«Lee PLANTILLA.md entero. Quiero hacer esta web: [ficha]. Escríbeme primero el plan por fases y una maqueta con varias opciones; no programes nada hasta que elija.»*
4. Crear el `CLAUDE.md` del punto 12, para que las reglas valgan en todas las conversaciones.

**Índice:** 1 Ficha · 2 Piezas según la web · 3 Herramientas · 4 Estructura · 5 Diseño · 6 Componentes · 7 Pantallas · 8 Textos · 9 Datos y seguridad · 10 Tests · 11 Despliegue · 12 Forma de trabajar · 13 Lista final · Anexo: código base

---

## 1. Ficha de la web

| Pregunta | Respuesta |
|---|---|
| Nombre y dominio | |
| Qué hace, en una frase | |
| Quién la usa | |
| ¿Pública o con cuenta? | |
| ¿Qué guarda? ¿Hay datos personales? | |
| ¿Qué puede hacer cada tipo de usuario? | |
| Idiomas (y cuál es el principal) | |
| ¿Se usa más en el móvil o en el ordenador? | |
| Color de marca, letra, carácter (seria, alegre, elegante…) | |
| Webs que te gustan, y qué te gusta de ellas | |

## 2. Qué piezas lleva según la web

Empezar con lo mínimo y añadir cuando haga falta.

| Pieza | Informativa | Con contenido que cambia (blog, catálogo) | Aplicación con cuentas |
|---|---|---|---|
| Next.js, estilos, componentes, textos aparte | Sí | Sí | Sí |
| Base de datos | No | Sí, o un gestor de contenidos | Sí |
| Cuentas y permisos | No | Solo para quien la edita | Sí |
| API aparte | No | No | Solo a veces (ver abajo) |
| Aparecer en buscadores | **Sí** | **Sí** | Solo la portada |
| Instalable, sin conexión, notificaciones | No | No | Si se usa a diario en el móvil |
| Tema oscuro | Opcional | Opcional | Sí |

**¿Hace falta una API aparte?** Casi nunca al principio. Next.js puede leer y guardar en la base de datos por su cuenta.

| Solo Next.js | Next.js + API (NestJS) |
|---|---|
| La usa solo la web | También la usan una app móvil, aparatos u otros programas |
| Pocas reglas de negocio | Muchas reglas, avisos, tareas programadas |
| Un proyecto que desplegar | Dos proyectos, dos configuraciones |

Las capas del punto 4 son las mismas en los dos casos, así que se puede separar más adelante.

## 3. Herramientas

| Para | Qué | ¿Siempre? |
|---|---|---|
| La web | Next.js (App Router), React, TypeScript con `strict` | Sí |
| Estilos | Tailwind CSS 4 | Sí |
| Componentes | shadcn/ui sobre Radix: se copian al proyecto y son tuyos | Sí |
| Variantes y clases | `class-variance-authority`, `clsx`, `tailwind-merge` | Sí |
| Iconos | `lucide-react` | Sí |
| Avisos breves | `sonner` | Sí |
| Textos e idiomas | `next-intl` | Sí, aunque haya un solo idioma |
| Formularios | `react-hook-form` + `zod` | Si hay formularios con varios campos |
| Gráficas | Recharts | Si hay |
| Base de datos | PostgreSQL (Supabase) + Prisma | Si guarda datos |
| API aparte | NestJS + `class-validator` | Ver el punto 2 |
| Permisos | CASL | Si hay más de dos papeles; si no, una función basta |
| Tests | Vitest, Testing Library, Playwright, axe-core | Sí |
| Dónde corre | Vercel, en la región de la UE más cercana; GitHub Actions | Sí |

- **Versiones:** la última estable de cada una al empezar, con la de Node fijada en `.nvmrc` y en `engines`.
- **React Compiler** activado: no hace falta `useMemo` ni `useCallback` por costumbre.
- **Antes de añadir una librería:** ¿se puede hacer en pocas líneas con lo que hay? Nada de librerías de animación, de fechas ni de estado global hasta que se demuestre que hacen falta.

## 4. Estructura

```
src/
  app/[locale]/        páginas: una carpeta por pantalla
  app/api/             rutas que llama el navegador
  components/ui/       piezas sin tema propio: botón, campo, ventana
  components/<módulo>/ lo de cada parte de la web
  config/              nombre, idiomas, tema, zona horaria
  hooks/
  lib/                 lógica sin React, con su test al lado
  server/<módulo>/     servicio y repositorio (si no hay API aparte)
  types/
messages/              los textos, un archivo por idioma
e2e/                   pruebas de navegador
```

**Reglas:**
- **Una ruta por pantalla** (`/es/pedidos`), no una página única que cambia por dentro. Los filtros y las pestañas van en la dirección (`?estado=pendiente`): se puede recargar, compartir y volver atrás.
- **La página carga los datos en el servidor** y los pasa a los componentes. `'use client'` solo en lo que responde al usuario, lo más abajo posible.
- **La lógica no vive en los componentes.** Si se puede probar sin pantalla, va en `lib/`.
- **Un componente de más de unas 300 líneas** probablemente son dos.
- **Nombre, dominio, idiomas y zona horaria, en `config/app.ts`** y en ningún otro sitio. También el prefijo de lo que se guarda en el navegador.

**Con base de datos, tres capas:**

| Capa | Hace | No puede |
|---|---|---|
| Presentación (páginas, rutas, controladores) | Recibe, valida y responde | Tocar la base de datos |
| Negocio (servicios) | Las reglas | Saber nada de HTTP ni de pantallas |
| Persistencia (repositorios) | Leer y guardar. **Lo único que usa Prisma** | Tener reglas |

Se comprueba solo, con `dependency-cruiser` en la CI (anexo, 9).

**Con API aparte, el navegador no habla con ella:** llama a la propia web (`/api/backend/*`), que añade el token y reenvía. Así no hace falta CORS y el token no llega al navegador.

## 5. Diseño

### La idea

Tranquilo y ordenado: superficies neutras, **un solo color de acción** y los colores vivos solo para lo que significa algo. Jerarquía por tamaño, peso y espacio, no por adornos.

### Qué cambia en cada web y qué no

Para que no parezcan todas la misma:

| Se elige en cada web | Se mantiene |
|---|---|
| Color de acción y logo | Nombres de los colores y cómo se usan |
| Letra | Escala de tamaños |
| Tono de los neutros (azulado, gris, cálido, verdoso) | Contraste mínimo |
| Esquinas (`--radius`) | Qué pieza lleva qué esquina |
| Fondo: liso, degradado suave, cuadrícula | Que el contenido vaya en tarjetas legibles |
| Forma del menú: lateral o superior | Comportamiento en el móvil |

En una web informativa hay más libertad: portada grande, imágenes, secciones a todo el ancho. Las reglas de componentes siguen valiendo.

### Colores

**Siempre por su nombre** (`bg-card`, `text-muted-foreground`), nunca `bg-slate-800` ni un código suelto. Así el tema oscuro y los cambios de marca salen solos. Los valores de partida están en el anexo, 1.

| Nombre | Para |
|---|---|
| `background` / `foreground` | Página y texto |
| `card`, `popover` | Tarjetas, menús, ventanas |
| `muted` / `muted-foreground` | Cajas grises / texto secundario |
| `muted-strong` | Un tono más: caja gris al pasar el ratón, pantalla abierta en el menú |
| `hover` | Fila o elemento al pasar el ratón |
| `segment` | Opción elegida en un selector |
| `border`, `input`, `ring` | Bordes, borde de los campos, foco |
| `primary` | Acción principal y selección |
| `destructive` | Borrar |
| `success`, `warning`, `danger` | Bien, aviso, error |

- **Al pasar el ratón cambia el tono, no el color.** Ni azul de repente, ni bordes marcados, ni iconos que cambian de color.
- **El color nunca va solo:** un aviso lleva también icono o texto.
- **Contraste:** 4,5:1 en texto, 3:1 en iconos, bordes de campos y gráficas.
- **Tema:** claro, oscuro o el del dispositivo. Se guarda en una cookie, para que el servidor ya pinte el bueno y no parpadee.

### Letra y medidas

| Qué | Valor |
|---|---|
| Título de pantalla | `text-xl font-bold tracking-tight` |
| Título de bloque | `font-semibold` |
| Texto | `text-sm` en aplicaciones, `text-base` en textos para leer |
| Texto secundario | `text-sm text-muted-foreground` |
| Etiqueta de campo | `text-xs font-bold uppercase text-muted-foreground` |
| Números en columna | `tabular-nums` |
| Línea de lectura | 70 caracteres como mucho (`max-w-prose`) |
| Esquinas | Botones, campos y etiquetas `rounded-md`; cajas interiores `rounded-lg`; tarjetas `rounded-xl`; bloques `rounded-2xl` |
| Sombras | `shadow-sm` en tarjetas, `shadow-lg` en ventanas. Nada más |
| Iconos | 16 px en botones, 18 px en menús y cabeceras, 22 px en ventanas |
| Zona para tocar | 44 px en listas y menús, 40 px en botones |
| Espacio | Entre bloques, 16 px; dentro de un bloque, 16 px; entre secciones, 32 px |

## 6. Componentes

### Cuál usar

| Para | Pieza |
|---|---|
| Acción | `Button`: `default` la principal, `outline` la secundaria, `ghost` en menús, `destructive` al confirmar un borrado |
| Solo un icono | `IconAction`: `Button` con `aria-label` y `title` |
| Elegir una entre 2 y 4 | `Segmented` |
| Elegir una de una lista | `Select` |
| Marcar varias | Menú con ✓ en el ordenador; hoja desde abajo en el móvil |
| Sí o no | `Switch`, y se guarda al momento |
| Etiqueta o contador | `Badge` |
| Confirmar, editar o mostrar algo | `ConfirmDialog` con `useModalTarget` |
| Plegar y desplegar | `Collapse` |
| Aviso breve | `toast` |
| Algo tarda | Esqueleto con la forma de lo que viene |

### Botones

1. **A la derecha**, en el ordenador y en el móvil.
2. **Del tamaño de su texto.** Nunca `w-full`.

- Al final de un formulario o ventana: `flex justify-end gap-2`, primero el secundario y después el principal.
- Si no caben, `flex-wrap justify-end`: bajan de línea y siguen a la derecha.
- Una sola acción principal por pantalla.
- Editar y borrar en una fila: pequeños y discretos. El rojo lleno, solo al confirmar.
- **No son botones de acción**, y sí ocupan todo el ancho: las opciones de una lista o de un menú y las cabeceras plegables.
- En una web informativa, el botón de la portada puede ir centrado o a la izquierda, con el texto. Del tamaño de su texto, igualmente.

### Campos

El ancho lo marca **lo que se va a escribir**, no el hueco que queda.

| Qué se escribe | Ancho |
|---|---|
| Un número | `w-40` como mucho |
| Código o unidad | `w-20` a `w-40` |
| Fecha u hora | Media columna |
| Nombre, correo, búsqueda, nota | Toda su columna |

- Texto de 16 px en el móvil (`text-base md:text-sm`): con menos, el iPhone hace zoom al tocar.
- Los numéricos, con `inputMode` y sin flechas.
- Siempre con etiqueta visible o `aria-label`. El texto de ejemplo no sustituye a la etiqueta.
- El error, debajo del campo, y dice cómo arreglarlo.

### Selectores

- El ancho lo marca **la opción más larga**: normalmente, de `w-44` a `w-64`.
- La flecha, a 12 px del borde derecho.
- Del mismo alto que los campos de al lado.

### Etiquetas y contadores

Siempre `Badge`: esquinas poco redondeadas, borde fino, texto pequeño en negrita. **Nunca redondos del todo** (`rounded-full`).

### Bloques

Lo que tiene varias partes va en bloques, no en filas separadas solo por líneas.

| Nivel | Clases |
|---|---|
| Bloque | `rounded-2xl border border-border p-4`, sin fondo propio |
| Bloque interior | `rounded-lg border border-border bg-muted/30 px-4 py-3` |

- **No hay un tercer nivel.**
- Cabecera: icono en un recuadro suave, título y, debajo, una explicación corta.
- Plegables: la cabecera entera es el botón, con `aria-expanded`, una flecha que gira y un resumen en un `Badge`.
- En dos columnas, cada una va por su cuenta, para que no queden huecos.

### Ventanas

Siempre `ConfirmDialog`; nada de montar una a mano.

- **Título:** qué se va a hacer, con el nombre de lo afectado.
- **Descripción:** solo si avisa de una consecuencia. Nada que explique lo evidente.
- **Botones:** «Cancelar» y un verbo corto («Borrar», «Guardar»). Nunca «Aceptar».
- **Solo mostrar algo:** un único botón, «Cerrar».
- Nunca más alta que la pantalla: si no cabe, se desplaza.
- Se cierra con Escape, con la X y con «atrás».
- En el móvil, para elegir entre opciones, mejor una hoja desde abajo.

### Tablas

- Los nombres de las columnas, cortos; la unidad, debajo y pequeña.
- Columnas del ancho de su contenido.
- Si se desplaza de lado: la primera columna fija, y que se pueda mover con el teclado.
- Los botones de cada fila, al final y a la derecha, en una columna sin título visible.
- En el móvil, ofrecer también tarjetas.
- Listas largas, por tandas, con «Mostrar más».

### Animaciones

Que se note qué ha cambiado, sin hacer esperar.

| Duración | Para |
|---|---|
| 150 ms | Colores y respuesta al tocar |
| 200 ms | Aparecer, plegar, cambiar de pestaña, ventanas |
| 300 ms | Hojas y menús que entran desde un lado |

- Al entrar `ease-out`; al salir `ease-in`.
- Con «reducir movimiento» en el sistema, todo cambia al instante, salvo los indicadores de carga.
- Nada de números que cuentan solos ni efectos al desplazar en una aplicación. En una portada, con medida.
- Solo CSS y View Transitions.

### Al crear uno nuevo

- Acepta `className` y lo combina con `cn()`. Las variantes, con `cva`.
- Se usa con el teclado, con el foco visible y con nombre para los lectores de pantalla.
- Si no sabe nada del tema de la web, en `components/ui`.

## 7. Pantallas

| | Ordenador (desde 1024 px) | Móvil |
|---|---|---|
| **Aplicación** | Menú fijo a la izquierda, 280 px; contenido `max-w-7xl` | Cabecera fija con botón de menú y título; el menú entra desde la izquierda |
| **Informativa** | Menú arriba; contenido `max-w-6xl` | Logo y botón de menú |
| **Márgenes** | 32 px | 16 px |

- **Menú de una aplicación:** logo arriba, pantallas en medio y preferencias abajo. Con más de siete, en grupos plegables.
- **Pantalla de lista:** una tarjeta con su cabecera (contador, buscar, filtros, vista y acción principal) y la lista debajo.
- **Acción principal:** en la cabecera, a la derecha. En el móvil puede quedarse en un «+». Sin botones flotantes.

**Toda pantalla tiene resueltos estos estados:**

| Estado | Qué se ve |
|---|---|
| Cargando | Esqueleto, sin saltos al llegar los datos |
| Vacía | Qué va a haber aquí y el botón para empezar |
| Sin resultados | Que nada cumple el filtro, y cómo quitarlo |
| Error | Qué ha pasado y «Reintentar». Nunca en blanco |
| Sin permiso | Lo que no se puede hacer no se enseña |

**Detalles que se notan:**
- «Atrás» cierra primero la ventana o el menú abierto.
- Salir con cambios sin guardar pregunta antes.
- Al guardar, se actualiza la lista sin recargar y lo nuevo se resalta un momento.
- Lo que se elige (vista, columnas, grupos abiertos) se recuerda en el dispositivo.

## 8. Textos

- **Ninguno en el código:** todos en `messages/`, aunque haya un solo idioma. Un test falla si falta o sobra alguno.
- **Tono:** frases cortas, de tú y sin tecnicismos. Se ajusta a cada web, pero siempre claro.
- Los botones dicen lo que hacen. Los errores, qué ha pasado y qué se puede hacer.
- Cambiar de idioma no pierde la pantalla en la que se está.
- **Fechas siempre en la misma zona horaria**, también en el servidor. Si no, el servidor y el navegador pintan horas distintas y React falla.
- En el código, nombres en inglés y comentarios en castellano. Se comenta **por qué**, no qué.

**Si tiene que salir en buscadores:** título y descripción propios en cada página, imagen para compartir, `sitemap`, idiomas enlazados entre sí (`hreflang`) y un solo `h1`. Si es privada, lo contrario: `noindex`.

## 9. Datos y seguridad

Solo si la web guarda algo o tiene cuentas.

| Regla | Cómo |
|---|---|
| Se valida siempre en el servidor | Lo del navegador es comodidad. Los campos no declarados se rechazan |
| **Decide el servidor** | La pantalla solo oculta botones |
| Los permisos, en un solo archivo | Una ruta sin permiso declarado no deja pasar a nadie, y un test lo avisa |
| Cada consulta filtra por su dueño | También al buscar por identificador. Lo ajeno responde 404, para no delatar que existe |
| La sesión, en una cookie `httpOnly` | Ningún script puede leerla. `secure` y `sameSite=lax` |
| Contraseñas | `bcrypt` o similar, y límite de intentos. Mejor aún: entrar con Google o con huella, y no guardarlas |
| Cerrar sesión o cambiar la contraseña | Anula las sesiones anteriores |
| Cabeceras de seguridad | Las del anexo, 10 |
| Errores | En los logs, sin el contenido de la petición. Al usuario, un mensaje general |
| Supabase | Row Level Security activada en **todas** las tablas |
| Claves | En `.env` y en Vercel. Nunca en git, y distintas en cada web |

**Base de datos:**
- **En local, siempre una de mentira** (Docker), con datos inventados. Programar contra la real acaba en un susto.
- Las migraciones se prueban en la de mentira y se aplican a mano en la real, con una copia antes. Las que borran, después de desplegar el código nuevo.
- Copia de seguridad automática, cifrada y en otro sitio. **Probar a restaurarla.**
- Lo que envía el navegador lleva un identificador creado allí: si se manda dos veces, no se duplica.

**Datos personales:** guardar los mínimos, en la UE. Si son de otras personas se aplica el RGPD: política de privacidad, base legal, poder borrar los datos y aviso de cookies si hay analítica. Con datos delicados (salud, menores), consultarlo antes con un profesional.

## 10. Tests

| Qué | Con |
|---|---|
| Lógica de `lib/` y servicios | Vitest, en un archivo al lado |
| Componentes con comportamiento | Testing Library |
| Los recorridos importantes | Playwright, sobre la versión compilada |
| Accesibilidad (WCAG 2.1 AA) | axe-core en cada pantalla, en claro y en oscuro, en móvil y en ordenador |

- En las pruebas se espera a un elemento o a una respuesta, nunca un tiempo fijo.
- La de accesibilidad comprueba también que no haya salido la página de error: una pantalla rota también puede ser «accesible».
- Un fallo arreglado deja un test que lo habría detectado.
- Se busca por lo que ve el usuario (`getByRole`, `getByLabel`), no por clases.

## 11. Despliegue

- Ramas `dev` (pruebas) y `main` (producción). Cada push a `main` publica.
- La CI comprueba: tipos, lint, tests, compilación, pruebas de navegador, reglas de capas y vulnerabilidades.
- Dependabot propone actualizaciones cada semana.
- Commits: `feat: …`, `fix: …`, `test: …`, `docs: …`.
- Verificación en dos pasos en GitHub, Vercel y la base de datos.

## 12. Forma de trabajar

1. **Plan escrito** para cada cambio grande (`MEJORAS-N.md`): punto de partida, decisiones, fases y cuándo se da por hecho.
2. **Maqueta con varias opciones** para lo visual, y se elige.
3. **Por fases**, probando cada una en local.
4. **Si se corrige algo de diseño, se apunta la regla** en este archivo, para no repetirla.

**Antes de dar algo por hecho:** tipos, lint, tests, compilación y pruebas de navegador; y mirarlo a 360 px y en ordenador, en claro y en oscuro.

**`CLAUDE.md`**, en la raíz del proyecto:

```markdown
# Reglas del proyecto

- Responde en castellano, claro y breve.
- Commit, push y merge solo cuando se pidan.
- Antes de tocar una pantalla o un componente, lee los puntos 5, 6 y 7 de PLANTILLA.md.
- Colores solo por su nombre (`bg-card`), nunca códigos ni `slate-800`.
- Ningún texto en el código: en `messages/`, en todos los idiomas.
- Nombre, dominio e idiomas, solo en `config/app.ts`.
- El servidor valida y decide los permisos. Solo los repositorios usan Prisma.
- En local, siempre la base de datos de mentira. Nunca escribas en la real sin permiso.
- Antes de dar algo por hecho: tipos, lint, tests, build y pruebas de navegador,
  y míralo a 360 px y en ordenador, en claro y en oscuro.
- Un cambio grande empieza con un plan escrito; uno visual, con una maqueta con opciones.
```

## 13. Lista para empezar

**Fase 1. Base**
- [ ] Ficha del punto 1 y piezas del punto 2 decididas.
- [ ] Proyecto de Next.js con TypeScript, Tailwind y ESLint; shadcn/ui iniciado.
- [ ] `globals.css` y piezas del anexo, con el color y la letra de esta web.
- [ ] `config/app.ts`, idiomas, tema y `CLAUDE.md`.
- [ ] Repositorio en GitHub, CI y primer despliegue. **Desplegar el primer día**, aunque esté vacía.

**Fase 2. Estructura**
- [ ] Menú, cabecera y pantallas vacías, con sus direcciones.
- [ ] Página de error, página no encontrada, icono e imagen para compartir.
- [ ] Prueba de accesibilidad en marcha.

**Fase 3. Datos y cuentas** (si los hay)
- [ ] Base de datos local, primera migración y datos inventados.
- [ ] Entrar, salir y permisos.
- [ ] Una sección completa, de la tabla a la pantalla, que sirva de modelo para las demás.

**Fase 4. El resto**, sección a sección.

**Antes de abrirla**
- [ ] Probada en un móvil de verdad.
- [ ] Copia de seguridad programada y restaurada una vez.
- [ ] Privacidad y cookies, si hacen falta.
- [ ] Buscadores: que salga, o que no.

---

# Anexo: código base

Para copiar tal cual. Las piezas que no están (`Input`, `Select`, `Dialog`, `Sheet`, `Table`…) son las de shadcn/ui, que ya usan los mismos nombres de color.

## 1. Colores y base

Con `npm i tw-animate-css` para las animaciones de aparecer. El tema oscuro es la clase `dark` en `<html>`.

**`src/app/globals.css`**

```css
@import "tailwindcss";
@import "tw-animate-css";

@custom-variant dark (&:is(.dark *));

:root {
  --radius: 0.5rem;

  /* Marca: lo que cambia en cada web. */
  --primary: #2563eb;
  --primary-foreground: #ffffff;
  --ring: #2563eb;

  /* Superficies y texto. */
  --background: #f8fafc;
  --foreground: #0f172a;
  --card: #ffffff;
  --card-foreground: #0f172a;
  --popover: #ffffff;
  --popover-foreground: #0f172a;
  --secondary: #f1f5f9;
  --secondary-foreground: #0f172a;
  --muted: #f1f5f9;
  --muted-strong: #e2e8f0;
  --muted-foreground: #5b697e;
  --accent: #f1f5f9;
  --accent-foreground: #0f172a;
  --hover: #f1f5f9;
  --segment: #ffffff;
  --border: #cbd5e1;
  --input: #a9b6c8;

  /* Con significado: no cambian con la marca. */
  --destructive: #dc2626;
  --destructive-foreground: #ffffff;
  --success: #059669;
  --warning: #b45309;
  --danger: #b91c1c;
}

.dark {
  --ring: #3b82f6;
  --background: #020617;
  --foreground: #f8fafc;
  --card: #121c30;
  --card-foreground: #f8fafc;
  --popover: #121c30;
  --popover-foreground: #f8fafc;
  --secondary: #25324a;
  --secondary-foreground: #f8fafc;
  --muted: #25324a;
  --muted-strong: #31405d;
  --muted-foreground: #94a3b8;
  --accent: #25324a;
  --accent-foreground: #f8fafc;
  --hover: #19253b;
  --segment: #3b4a66;
  --border: #2c3a54;
  --input: #45556f;
  --success: #34d399;
  --warning: #fbbf24;
  --danger: #f87171;
}

/* Cada color, con su nombre en Tailwind (`bg-card`, `text-danger`…). */
@theme inline {
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-ring: var(--ring);
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-strong: var(--muted-strong);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-hover: var(--hover);
  --color-segment: var(--segment);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-success: var(--success);
  --color-warning: var(--warning);
  --color-danger: var(--danger);
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
}

@layer base {
  * {
    @apply border-border;
  }
  html {
    scrollbar-color: color-mix(in srgb, var(--muted-foreground) 45%, transparent) transparent;
  }
  body {
    @apply bg-background text-foreground;
  }
}

/* «Reducir movimiento»: todo cambia al instante, salvo los indicadores de carga. */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-delay: 0ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0ms !important;
    scroll-behavior: auto !important;
  }
  .animate-spin {
    animation-duration: 1s !important;
    animation-iteration-count: infinite !important;
  }
}
```

## 2. Configuración

**`src/config/app.ts`**

```ts
/** Todo lo propio de esta web. El nombre y el dominio no se escriben en ningún otro sitio. */
export const APP = {
  name: 'Mi web',
  url: 'https://example.com',
  /** Prefijo de lo que se guarda en el navegador: `${APP.storage}:vista`. */
  storage: 'miweb',
  locales: ['es', 'ca'],
  defaultLocale: 'es',
  timeZone: 'Europe/Madrid',
  /** false: los buscadores no la muestran. */
  indexable: true,
} as const;

export type Locale = (typeof APP.locales)[number];
```

Para `next-intl`. Lee `messages/es.json`, `messages/ca.json`…

**`src/config/i18n.ts`**

```ts
import { notFound } from 'next/navigation';
import { getRequestConfig } from 'next-intl/server';
import { APP, type Locale } from './app';

const isLocale = (value: string | undefined): value is Locale => APP.locales.some((locale) => locale === value);

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = await requestLocale;
  if (!isLocale(locale)) notFound();
  return {
    locale,
    timeZone: APP.timeZone,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
```

## 3. Unir clases

**`src/lib/utils.ts`**

```ts
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}
```

## 4. Botón

**`src/components/ui/button.tsx`**

```tsx
import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-[color,background-color,border-color,box-shadow,opacity,scale] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-input bg-background hover:bg-hover hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-hover",
        ghost: "hover:bg-hover hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
```

## 5. Etiqueta, selector y plegado

**`src/components/ui/badge.tsx`**

```tsx
import { cn } from '@/lib/utils';

/** La forma de todas las etiquetas y contadores. */
const SHAPE = 'inline-flex w-fit items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-bold';

const TONES = {
  /** Contadores. */
  primary: 'border-primary/20 bg-primary/10',
  /** Datos que acompañan: contexto, lugar, tipo de evento. */
  neutral: 'border-border bg-muted text-muted-foreground',
};

export function Badge({ tone = 'neutral', className, ...props }: React.ComponentProps<'span'> & { tone?: keyof typeof TONES }) {
  return <span className={cn(SHAPE, TONES[tone], className)} {...props} />;
}
```

**`src/components/ui/segmented.tsx`**

```tsx
import { cn } from '@/lib/utils';

export interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
  /** Nombre de la opción cuando solo lleva un icono. */
  title?: string;
}

/**
 * Selector de una opción entre pocas: un grupo de botones (`aria-pressed`) en columnas
 * iguales, con un indicador que se desliza hasta la elegida.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  variant = 'segment',
  className,
  optionClassName,
  indicatorClassName,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Nombre del grupo para los lectores de pantalla. */
  label: string;
  /** `segment`: la elegida va sobre fondo claro; `primary`: en el color de acción. */
  variant?: 'segment' | 'primary';
  className?: string;
  optionClassName?: string;
  indicatorClassName?: string;
}) {
  const selected = options.findIndex((option) => option.value === value);
  return (
    <div role="group" aria-label={label} className={cn('rounded-lg border border-border bg-muted p-1', className)}>
      <div className="relative grid auto-cols-fr grid-flow-col">
        {selected >= 0 && (
          <span
            aria-hidden
            data-testid="segmented-indicator"
            className={cn(
              'absolute inset-y-0 left-0 rounded-md shadow-sm transition-transform duration-200 ease-out',
              variant === 'primary' ? 'bg-primary' : 'bg-segment ring-1 ring-black/5 dark:ring-white/10',
              indicatorClassName,
            )}
            style={{ width: `${100 / options.length}%`, transform: `translateX(${selected * 100}%)` }}
          />
        )}
        {options.map((option, index) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={index === selected}
            aria-label={option.title && typeof option.label === 'string' ? `${option.label}, ${option.title}` : option.title}
            title={option.title}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-medium transition-[color,scale] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              index === selected
                ? variant === 'primary'
                  ? 'text-primary-foreground'
                  : 'text-foreground'
                : 'text-muted-foreground hover:text-foreground',
              optionClassName,
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
```

**`src/components/ui/collapse.tsx`**

```tsx
import { cn } from '@/lib/utils';

/**
 * Despliega y pliega su contenido animando la altura, solo con CSS (`grid-template-rows`).
 * El contenido sigue montado (no se pierde lo escrito); plegado no se ve, no recibe el foco
 * ni lo leen los lectores de pantalla.
 */
export function Collapse({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div
      inert={!open}
      className={cn(
        'grid transition-[grid-template-rows,visibility] duration-200',
        // `visibility` cambia al final de plegar y al principio de desplegar.
        open ? 'visible grid-rows-[1fr] ease-out' : 'invisible grid-rows-[0fr] ease-in',
      )}
    >
      {/* Sin relleno ni borde aquí: plegado tiene que medir cero. */}
      <div className="min-h-0 min-w-0 overflow-hidden">{children}</div>
    </div>
  );
}
```

## 6. Ventana

Usa el `Dialog` de shadcn/ui, con el cambio de debajo.

**`src/components/ui/confirm-dialog.tsx`**

```tsx
'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

/**
 * Ventana para confirmar una acción delicada: icono, título y explicación arriba, el detalle
 * (`children`) en medio y los botones abajo, separados. Cancelar es lo que tiene el foco al abrirse.
 * Con `asForm` es un formulario: el foco es para el campo y Enter confirma.
 */
export function ConfirmDialog({
  open,
  icon,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel,
  destructive = false,
  confirmDisabled = false,
  asForm = false,
  wide = false,
  noAutoFocus = false,
  closeOnBack = true,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  icon?: React.ReactNode;
  title: string;
  description?: string;
  children?: React.ReactNode;
  /** Sin él no hay botón de confirmar (la ventana solo espera y se puede cancelar). */
  confirmLabel?: string;
  cancelLabel: string;
  destructive?: boolean;
  confirmDisabled?: boolean;
  /** `children` lleva campos que rellenar (el primero, con `autoFocus`). */
  asForm?: boolean;
  /** Más ancha, para formularios con varias columnas. */
  wide?: boolean;
  /** No enfoca ningún campo al abrir (en el móvil saldría el teclado). */
  noAutoFocus?: boolean;
  /** «Atrás» la cierra (false si quien la abre gestiona el historial). */
  closeOnBack?: boolean;
  onConfirm?: () => void;
  onCancel: () => void;
}) {
  const Body = asForm ? 'form' : 'div';
  return (
    <Dialog open={open} closeOnBack={closeOnBack} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent
        className={`flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 ${wide ? 'max-w-2xl' : 'max-w-md'}`}
        onOpenAutoFocus={noAutoFocus ? (e) => e.preventDefault() : undefined}
        {...(description ? {} : { 'aria-describedby': undefined })}
      >
        <Body
          className="contents"
          onSubmit={
            asForm
              ? (e: React.FormEvent) => {
                  e.preventDefault();
                  if (!confirmDisabled) onConfirm?.();
                }
              : undefined
          }
        >
        <DialogHeader className={`flex-row gap-4 p-6 pb-4 pr-12 text-left space-y-0 ${description ? 'items-start' : 'items-center'}`}>
          {icon && (
            <span
              aria-hidden
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-muted/30 ${
                destructive ? 'text-danger' : 'text-foreground'
              }`}
            >
              {icon}
            </span>
          )}
          <div className="min-w-0 space-y-1.5">
            <DialogTitle className="text-lg leading-snug">{title}</DialogTitle>
            {description && <DialogDescription className="leading-relaxed">{description}</DialogDescription>}
          </div>
        </DialogHeader>
        {/* El contenido y, al final, los botones (a la derecha): si no cabe, se desplaza todo junto. */}
        <div className="min-h-0 overflow-y-auto overscroll-contain px-6 pb-6 pt-1">
          {children && <div className="space-y-4">{children}</div>}
          <DialogFooter className={children ? 'pt-6' : undefined}>
            <Button type="button" variant="outline" autoFocus={!asForm} onClick={onCancel}>
              {cancelLabel}
            </Button>
            {confirmLabel && (
              <Button
                type={asForm ? 'submit' : 'button'}
                variant={destructive ? 'destructive' : 'default'}
                disabled={confirmDisabled}
                onClick={asForm ? undefined : onConfirm}
              >
                {confirmLabel}
              </Button>
            )}
          </DialogFooter>
        </div>
        </Body>
      </DialogContent>
    </Dialog>
  );
}
```

**`src/components/ui/dialog.tsx`**

```tsx
// En components/ui/dialog.tsx, sustituir `const Dialog = DialogPrimitive.Root` por esto.
// Importar useCloseOnBack de '@/lib/close-on-back'.
function Dialog({
  closeOnBack = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root> & { closeOnBack?: boolean }) {
  useCloseOnBack(props.open === true, () => props.onOpenChange?.(false), closeOnBack);
  return <DialogPrimitive.Root {...props} />;
}
```

La ventana tiene que seguir montada para cerrarse con animación: nada de `{dato && <Ventana />}`.

**`src/hooks/useModalTarget.ts`**

```ts
import { useState } from 'react';

/**
 * Sobre qué actúa una ventana. Al cerrarla se conserva el dato: así la ventana sigue montada
 * mientras hace su animación de salida, en lugar de desaparecer de golpe.
 */
export function useModalTarget<T>() {
  const [state, setState] = useState<{ target: T | null; isOpen: boolean }>({ target: null, isOpen: false });
  return {
    ...state,
    show: (target: T) => setState({ target, isOpen: true }),
    close: () => setState((current) => ({ ...current, isOpen: false })),
  };
}
```

## 7. «Atrás» cierra lo que está abierto

**`src/lib/close-on-back.ts`**

```ts
import { useEffect, useRef } from 'react';

/**
 * «Atrás» (el botón del navegador o el gesto del móvil) cierra primero lo que está abierto
 * encima —el menú, una ventana— y no cambia la pantalla de debajo.
 *
 * Al abrirse, cada capa añade una entrada al historial con la misma dirección y una marca;
 * «atrás» la quita y cierra la capa de más arriba. Si se cierra de otra forma (la X, tocar
 * fuera, un botón), esa entrada se quita para que no se acumulen.
 */
export const LAYER_KEY = 'appLayer';

interface Layer {
  id: number;
  close: () => void;
}
const stack: Layer[] = [];
let nextId = 1;
// Cuántos «popstate» provocamos nosotros al quitar la entrada de una capa ya cerrada.
let ignorePops = 0;
let listening = false;

function onPop() {
  if (ignorePops > 0) {
    ignorePops -= 1;
    return;
  }
  stack.pop()?.close();
}

export function useCloseOnBack(open: boolean, onClose: () => void, enabled = true) {
  // Siempre la última función de cierre, sin volver a montar la capa al cambiar.
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!open || !enabled) return;
    const id = nextId++;
    if (!listening) {
      window.addEventListener('popstate', onPop);
      listening = true;
    }
    window.history.pushState({ ...window.history.state, [LAYER_KEY]: id }, '');
    stack.push({ id, close: () => close.current() });

    return () => {
      const at = stack.findIndex((layer) => layer.id === id);
      // Ya no está en la pila: se cerró con «atrás» y la entrada ya se quitó.
      if (at < 0) return;
      stack.splice(at, 1);
      // Cerrada de otra forma: se quita su entrada, si sigue siendo la actual. Si la pantalla
      // ya cambió (se eligió algo del menú), la entrada pasó a ser la de esa pantalla.
      if (window.history.state?.[LAYER_KEY] === id) {
        ignorePops += 1;
        window.history.back();
      }
    };
  }, [open, enabled]);
}
```

## 8. Preferencias del dispositivo

Uso: `export const useView = createPreference('vista', 'lista', (v): v is string => v === 'lista' || v === 'tarjetas');`

**`src/lib/preference.ts`**

```ts
import { useSyncExternalStore } from 'react';
import { APP } from '@/config/app';

/** Una preferencia que se recuerda en este dispositivo, sin errores de hidratación. */
export function createPreference<T>(name: string, initial: T, isValid: (value: unknown) => value is T) {
  const key = `${APP.storage}:${name}`;
  const listeners = new Set<() => void>();
  let current: T | undefined;

  function read(): T {
    if (current !== undefined) return current;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
      current = isValid(saved) ? saved : initial;
    } catch {
      current = initial;
    }
    return current;
  }

  function write(next: T) {
    current = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Sin sitio o en modo privado: vale hasta cerrar la página.
    }
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  return () => [useSyncExternalStore(subscribe, read, () => initial), write] as const;
}
```

## 9. Reglas de capas

`depcruise src --config .dependency-cruiser.cjs`, en la CI. Los repositorios se llaman `algo.repository.ts`.

**`.dependency-cruiser.cjs`**

```js
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'solo-los-repositorios-usan-prisma',
      severity: 'error',
      from: { pathNot: ['\\.repository\\.ts$', '^src/server/db\\.ts$', '^src/generated'] },
      to: { path: '(@prisma|^src/generated/prisma)' },
    },
    {
      name: 'las-pantallas-no-tocan-los-repositorios',
      severity: 'error',
      from: { path: '^src/(app|components)' },
      to: { path: '\\.repository\\.ts$' },
    },
    {
      name: 'el-servidor-no-conoce-las-pantallas',
      severity: 'error',
      from: { path: '^src/server' },
      to: { path: '^src/(app|components)' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: './tsconfig.json' },
  },
};
```

## 10. Cabeceras de seguridad

**`next.config.ts`**

```ts
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/config/i18n.ts");

const isDev = process.env.NODE_ENV !== "production";

// Todo se sirve desde el propio dominio: lo de fuera (vídeos, mapas, analítica) hay que permitirlo aquí.
// 'unsafe-inline' en scripts: Next.js inserta scripts en línea para hidratar la página.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  reactCompiler: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default withNextIntl(nextConfig);
```
