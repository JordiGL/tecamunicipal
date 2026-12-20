import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const ROUTES = [
  "/ca",
  "/ca/documents",
  "/ca/login",
  "/ca/seguiment",
  "/ca/avisos",
  "/ca/opcions",
  "/ca/opcions?tab=retirada",
  "/ca/opcions?tab=aparenca",
  "/ca/sobre",
  "/ca/retirada",
  "/ca/privacitat",
];

async function assertAccessiblePage(page: import("@playwright/test").Page) {
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.getByText("Alguna cosa no ha anat bé")).toHaveCount(0);

  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasOverflow).toBe(false);

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`Accesibilidad y navegación (${theme})`, () => {
    test.beforeEach(async ({ context }) => {
      await context.addCookies([
        {
          name: "tecamunicipal_theme",
          value: theme,
          domain: "localhost",
          path: "/",
        },
      ]);
    });

    for (const route of ROUTES) {
      test(`${route} cumple WCAG 2.1 AA y sin desbordamiento`, async ({ page }) => {
        const response = await page.goto(route);
        expect(response?.status()).toBe(200);
        if (theme === "dark") {
          await expect(page.locator("html")).toHaveClass(/dark/);
        }
        await assertAccessiblePage(page);
      });
    }
  });
}

test("muestra página 404 limpia en rutas desconocidas", async ({ page }) => {
  const response = await page.goto("/ca/ruta-que-no-existeix");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("No hem trobat");
});

test("en móvil abre el menú lateral con grupos plegables y cambia de pantalla", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Solo aplica al proyecto móvil (360 px)");
  await page.goto("/ca");
  await page.getByRole("button", { name: "Obrir el menú" }).click();
  await page.getByRole("link", { name: "Temes seguits" }).click();
  await expect(page).toHaveURL(/\/ca\/seguiment$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Seguiment de temes");
});

test("en ordenador navega a Opcions y cambia de pestaña manteniendo la URL", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Solo aplica al proyecto escritorio");
  await page.goto("/ca");
  await page.getByRole("link", { name: "Opcions" }).click();
  await expect(page).toHaveURL(/\/ca\/opcions$/);
  await page.getByRole("tab", { name: "Privacitat" }).click();
  await expect(page).toHaveURL(/\/ca\/opcions\?tab=privacitat$/);
  await expect(page.getByRole("heading", { name: "Navegació pública sense rastreig" })).toBeVisible();
});

test("el botón de tema claro/oscuro alterna repetidamente, persiste y se sincroniza con Opcions", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Solo aplica al proyecto escritorio");
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/ca");

  const html = page.locator("html");
  await expect(html).not.toHaveClass(/dark/);

  // 1er clic: pasa a oscuro
  await page.getByRole("button", { name: "Canviar a tema fosc" }).click();
  await expect(html).toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: "Canviar a tema clar" })).toBeVisible();

  // 2o clic: vuelve a claro
  await page.getByRole("button", { name: "Canviar a tema clar" }).click();
  await expect(html).not.toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: "Canviar a tema fosc" })).toBeVisible();

  // 3er clic: oscuro y recarga para comprobar persistencia en cookie
  await page.getByRole("button", { name: "Canviar a tema fosc" }).click();
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveClass(/dark/);

  // Sincronización con Opcions -> Aparença
  await page.goto("/ca/opcions?tab=aparenca");
  await expect(page.getByRole("button", { name: "Fosc", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Clar", exact: true }).click();
  await expect(html).not.toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: "Canviar a tema fosc" })).toBeVisible();
});

test("catálogo público: vista general busca rápido, filtra por URL, pagina con Mostrar més, abre ficha accesible y envía retirada real", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Recorrido completo en escritorio");

  // Desde la vista general (/ca), la búsqueda rápida lleva a /ca/documents?q=...
  await page.goto("/ca");
  await expect(page.getByRole("article")).toHaveCount(5);
  await page.getByLabel("Cerca ràpida de documents municipals").fill("Ple");
  await page.getByRole("button", { name: "Cercar" }).click();
  await expect(page).toHaveURL(/\/ca\/documents\?q=Ple$/);

  await page.goto("/ca/documents");
  // Con 14 documentos en el seed y tandas de 8, aparece Mostrar més
  await expect(page.getByRole("article")).toHaveCount(8);
  await page.getByRole("button", { name: "Mostrar més" }).click();
  await expect(page.getByRole("article")).toHaveCount(14);

  // Filtrar por categoría desde el menú lateral
  await page.getByRole("link", { name: "Plens i ordres del dia" }).first().click();
  await expect(page).toHaveURL(/\/ca\/documents\?categoria=plens$/);
  await expect(page.getByRole("article")).toHaveCount(3);

  // Abrir ficha de documento y comprobar accesibilidad WCAG 2.1 AA
  await page.getByRole("link", { name: "Veure fitxa" }).first().click();
  await expect(page).toHaveURL(/\/ca\/documents\//);
  await assertAccessiblePage(page);

  // Saltar a retirada con datos pre-rellenados y enviar a PostgreSQL
  await page.getByRole("link", { name: "Sol·licitar retirada o correcció" }).click();
  await expect(page).toHaveURL(/\/ca\/opcions\?tab=retirada/);
  await expect(page.getByLabel("Enllaç o referència afectada")).not.toHaveValue("");
  await page
    .getByLabel("Motiu de la sol·licitud")
    .fill("Prova automàtica de sol·licitud de revisió d’enllaç.");
  await page.getByRole("button", { name: "Enviar sol·licitud" }).click();
  await expect(
    page.getByText("Sol·licitud registrada correctament. La revisarem aviat."),
  ).toBeVisible();
});

test("cuentas sin contraseña, seguimiento en tiempo real, avisos y borrado RGPD", async ({
  page,
  request,
  isMobile,
}) => {
  test.skip(isMobile, "Recorrido completo en escritorio");

  // Sin sesión, el servidor deniega rutas privadas con 401
  const unauth = await request.get("/api/subscriptions");
  expect(unauth.status()).toBe(401);

  const testEmail = `veina-${Date.now()}@exemple.cat`;
  // Sin sesión, la pestaña Compte no aparece en Opcions y el botón de acceso lleva a /login
  await page.goto("/ca/opcions");
  await expect(page.getByRole("tab", { name: "Compte" })).toHaveCount(0);
  await page.getByRole("link", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/ca\/login$/);
  await assertAccessiblePage(page);

  // Solicitar código OTP de 6 dígitos y verificar error ante código erróneo y acceso con código válido
  await page.getByLabel("Correu electrònic").fill(testEmail);
  await page.getByRole("button", { name: "Enviar codi d’accés" }).click();
  await expect(page.getByLabel("Codi de 6 dígits")).toBeVisible();
  const devHint = await page.getByText(/Mode local.*codi \d{6}/).textContent();
  const otpMatch = devHint?.match(/\b(\d{6})\b/);
  expect(otpMatch).not.toBeNull();

  await page.getByLabel("Codi de 6 dígits").fill("000000");
  await page.getByRole("button", { name: "Entrar amb codi" }).click();
  await expect(page.getByText("El codi no és vàlid o ha caducat.")).toBeVisible();

  await page.getByLabel("Codi de 6 dígits").fill(otpMatch![1]!);
  await page.getByRole("button", { name: "Entrar amb codi" }).click();

  await expect(page).toHaveURL(/\/ca\/seguiment$/);
  await assertAccessiblePage(page);

  // Activar seguimiento de Plens con Switch (guardado al instante)
  const plensSwitch = page.getByRole("switch", { name: "Seguir Plens i ordres del dia" });
  await expect(plensSwitch).toHaveAttribute("aria-checked", "false");
  await plensSwitch.click();
  await expect(plensSwitch).toHaveAttribute("aria-checked", "true");

  // Ir a la bandeja de avisos, comprobar accesibilidad y marcar todos como leídos
  await page.getByRole("link", { name: "Obrir bústia d’avisos" }).click();
  await expect(page).toHaveURL(/\/ca\/avisos$/);
  await assertAccessiblePage(page);
  await expect(page.getByRole("button", { name: "Marcar tots com a llegits" })).toBeVisible();
  await page.getByRole("button", { name: "Marcar tots com a llegits" }).click();
  await expect(page.getByText("Tots els avisos marcats com a llegits.")).toBeVisible();

  // Borrado completo RGPD desde Opcions -> Compte con ConfirmDialog (pestaña visible al haber sesión)
  await page.goto("/ca/opcions?tab=compte");
  await expect(page.getByRole("tab", { name: "Compte" })).toBeVisible();
  await expect(page.getByText(testEmail)).toBeVisible();
  await page.getByRole("button", { name: "Esborrar compte" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Esborrar compte" }).click();
  await expect(page.getByText("Compte i dades eliminats completament.")).toBeVisible();
  await expect(page).toHaveURL(/\/ca\/login$/);
  await expect(page.getByLabel("Correu electrònic")).toBeVisible();
});

test("panel de administración: aislamiento de permisos (401/403/404) y moderación completa", async ({
  page,
  request,
  isMobile,
}) => {
  test.skip(isMobile, "Recorrido completo en escritorio");

  // 1. Visitante: API 401 y pantalla /admin 404
  expect((await request.get("/api/admin/documents")).status()).toBe(401);
  expect((await page.goto("/ca/admin"))?.status()).toBe(404);

  // 2. Usuario normal (member): no ve enlace, API 403 y /admin 404
  const memberEmail = `member-${Date.now()}@exemple.cat`;
  await page.goto("/ca/login");
  await page.getByLabel("Correu electrònic").fill(memberEmail);
  await page.getByRole("button", { name: "Enviar codi d’accés" }).click();
  await page.getByRole("link", { name: "Obrir enllaç d’accés" }).click();
  await expect(page).toHaveURL(/\/ca\/seguiment$/);
  await expect(page.getByRole("link", { name: "Administració" })).toHaveCount(0);
  expect((await page.request.get("/api/admin/documents")).status()).toBe(403);
  expect((await page.goto("/ca/admin"))?.status()).toBe(404);
  await page.request.delete("/api/account");

  // 3. Administrador (ADMIN_EMAILS): entra, crea documento, lo retira y revisa pestañas
  await page.goto("/ca/login");
  await page.getByLabel("Correu electrònic").fill("admin@tecamunicipal.cat");
  await page.getByRole("button", { name: "Enviar codi d’accés" }).click();
  await page.getByRole("link", { name: "Obrir enllaç d’accés" }).click();
  await expect(page).toHaveURL(/\/ca\/seguiment$/);

  await page.getByRole("link", { name: "Administració" }).click();
  await expect(page).toHaveURL(/\/ca\/admin$/);
  await assertAccessiblePage(page);

  // Crear documento nuevo
  const expCode = `ADM-${Date.now().toString().slice(-6)}`;
  const docTitle = `Document de prova admin ${expCode}`;
  await page.getByRole("button", { name: "Nou document" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Títol net").fill(docTitle);
  await dialog
    .getByLabel("Resum breu")
    .fill("Metadades de prova per verificar l’alta i moderació des del panell.");
  await dialog.getByLabel("Expedient").fill(expCode);
  await dialog.getByLabel("Tipus de document").fill("Anunci");
  await dialog
    .getByLabel("URL oficial")
    .fill(`https://seu.municipi-exemple.cat/anuncis/${expCode.toLowerCase()}`);
  await dialog.getByRole("button", { name: "Publicar document" }).click();

  await expect(page.getByRole("heading", { name: docTitle })).toBeVisible();

  // Retirar ese documento con confirmación destructiva
  const createdCard = page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name: docTitle }) });
  await createdCard.getByRole("button", { name: "Retirar" }).click();
  const confirmDialog = page.getByRole("dialog");
  await expect(confirmDialog).toBeVisible();
  await confirmDialog.getByRole("button", { name: "Retirar" }).click();
  await expect(createdCard.getByText("Retirat")).toBeVisible();

  // Comprobar pestañas Fonts oficials y Sol·licituds de retirada con axe-core
  await page.getByRole("tab", { name: "Fonts oficials" }).click();
  await expect(page).toHaveURL(/\/ca\/admin\?tab=fonts$/);
  await assertAccessiblePage(page);

  await page.getByRole("tab", { name: "Sol·licituds de retirada" }).click();
  await expect(page).toHaveURL(/\/ca\/admin\?tab=retirades$/);
  await assertAccessiblePage(page);

  await page.request.post("/api/auth/logout");
});

test("cambio de idioma CA <-> ES mantiene la pantalla y query string y cumple WCAG 2.1 AA", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Recorrido completo en escritorio");

  await page.goto("/ca/opcions?tab=privacitat");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Opcions i informació");

  // Cambiar a castellano sin perder la pestaña ?tab=privacitat
  await page.getByRole("button", { name: "es", exact: true }).click();
  await expect(page).toHaveURL(/\/es\/opcions\?tab=privacitat$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Opciones e información");
  await expect(page).toHaveTitle(/Opciones e información/);
  await assertAccessiblePage(page);

  // Comprobar portada (vista general) y catálogo en castellano
  await page.goto("/es");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("¿Qué quieres consultar hoy?");
  await assertAccessiblePage(page);

  await page.goto("/es/documents");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Documentación municipal");
  await assertAccessiblePage(page);
});

test("Passkey WebAuthn (registro + logout + login con huella/dispositivo) y canal RSS por categoría", async ({
  page,
  context,
  request,
  isMobile,
}) => {
  test.skip(isMobile, "Recorrido completo en escritorio");

  // 1. Feed RSS público completo y filtrado por categoría
  const rssAll = await request.get("/api/rss?locale=ca");
  expect(rssAll.status()).toBe(200);
  expect(rssAll.headers()["content-type"]).toContain("application/rss+xml");
  const rssAllBody = await rssAll.text();
  expect(rssAllBody).toContain("<rss version=\"2.0\"");
  expect(rssAllBody).toContain("PLE-2026/0012");

  const rssPlens = await request.get("/api/rss?locale=es&categoria=plens");
  expect(rssPlens.status()).toBe(200);
  const rssPlensBody = await rssPlens.text();
  expect(rssPlensBody).toContain("<category>plens</category>");
  expect(rssPlensBody).not.toContain("<category>licitacions</category>");

  // 2. Autenticador virtual WebAuthn de Chromium (CDP)
  const cdp = await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });

  // Entrar con enlace local, registrar Passkey, salir y volver a entrar con Passkey
  const email = `passkey-${Date.now()}@exemple.cat`;
  await page.goto("/ca/login");
  await page.getByLabel("Correu electrònic").fill(email);
  await page.getByRole("button", { name: "Enviar codi d’accés" }).click();
  await page.getByRole("link", { name: "Obrir enllaç d’accés" }).click();
  await expect(page).toHaveURL(/\/ca\/seguiment$/);

  await page.goto("/ca/opcions?tab=compte");
  await assertAccessiblePage(page);
  await page.getByLabel("Nom del dispositiu (opcional)").fill("Portàtil de prova");
  await page.getByRole("button", { name: "Afegir aquest dispositiu" }).click();
  await expect(page.getByText("Portàtil de prova")).toBeVisible();

  // Cerrar sesión y volver a entrar únicamente con la Passkey desde /ca/login
  await page.request.post("/api/auth/logout");
  await page.goto("/ca/login");
  await page.getByRole("button", { name: "Entrar amb empremta o clau d’accés" }).click();
  await expect(page).toHaveURL(/\/ca\/seguiment$/);

  // Limpiar cuenta de prueba
  await page.request.delete("/api/account");
});
