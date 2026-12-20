import { APP } from "@/config/app";
import caMessages from "../../../messages/ca.json";
import esMessages from "../../../messages/es.json";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function interpolate(
  template: string,
  values: Record<string, string>,
): string {
  let result = template;
  for (const [key, val] of Object.entries(values)) {
    result = result.replaceAll(`{${key}}`, val);
  }
  return result;
}

function getEmailMessages(locale: string) {
  return locale === "es" ? esMessages.emails : caMessages.emails;
}

export function isMailerConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

function getFromAddress(): string {
  const configured = process.env.EMAIL_FROM?.trim();
  if (configured) return configured;
  return `${APP.name} <onboarding@resend.dev>`;
}

async function sendViaResend(
  payload: { to: string; subject: string; html: string; text: string },
  fetchFn: typeof fetch = fetch,
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    if (
      process.env.ALLOW_DEV_MAGIC_LINK === "true" ||
      process.env.NODE_ENV !== "production"
    ) {
      console.info(`[mail:local] Para ${payload.to} | ${payload.subject}\n${payload.text}`);
      return;
    }
    throw new Error("MAILER_NOT_CONFIGURED");
  }

  const response = await fetchFn(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: getFromAddress(),
      to: [payload.to],
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    }),
  });

  if (!response.ok) {
    throw new Error(`RESEND_HTTP_${response.status}`);
  }
}

export async function sendAuthCodeEmail(
  params: { to: string; code: string; verifyUrl: string; locale: string },
  fetchFn: typeof fetch = fetch,
): Promise<void> {
  const m = getEmailMessages(params.locale);
  const subject = interpolate(m.authSubject, {
    code: params.code,
    appName: APP.name,
  });
  const intro = interpolate(m.authIntro, { appName: APP.name });
  const linkCta = interpolate(m.authLinkCta, { appName: APP.name });

  const text = [
    intro,
    "",
    params.code,
    "",
    m.authOrLink,
    params.verifyUrl,
    "",
    m.authExpires,
    m.authIgnore,
  ].join("\n");

  const html = `
<!DOCTYPE html>
<html lang="${escapeHtml(params.locale)}">
  <body style="margin:0;padding:24px;background:#faf8f5;color:#1c1917;font-family:system-ui,-apple-system,sans-serif;line-height:1.5;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #d5cdc1;border-radius:12px;padding:24px;">
      <p style="margin:0 0 12px;font-weight:700;font-size:16px;">${escapeHtml(APP.name)}</p>
      <p style="margin:0 0 16px;font-size:14px;color:#5c544b;">${escapeHtml(intro)}</p>
      <div style="margin:0 0 20px;padding:14px 18px;background:#f2eee8;border:1px solid #d5cdc1;border-radius:8px;text-align:center;font-family:ui-monospace,monospace;font-size:28px;font-weight:700;letter-spacing:0.22em;">
        ${escapeHtml(params.code)}
      </div>
      <p style="margin:0 0 12px;font-size:14px;color:#5c544b;">${escapeHtml(m.authOrLink)}</p>
      <p style="margin:0 0 20px;text-align:right;">
        <a href="${escapeHtml(params.verifyUrl)}" style="display:inline-block;background:#b54524;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 16px;border-radius:6px;">
          ${escapeHtml(linkCta)}
        </a>
      </p>
      <p style="margin:0 0 6px;font-size:12px;color:#5c544b;">${escapeHtml(m.authExpires)}</p>
      <p style="margin:0;font-size:12px;color:#5c544b;">${escapeHtml(m.authIgnore)}</p>
    </div>
  </body>
</html>`.trim();

  await sendViaResend({ to: params.to, subject, html, text }, fetchFn);
}

export async function sendNewDocumentAlertEmail(
  params: {
    to: string;
    locale: string;
    document: {
      id: string;
      title: string;
      summary: string;
      expedientCode: string;
      officialUrl: string;
    };
  },
  fetchFn: typeof fetch = fetch,
): Promise<void> {
  const m = getEmailMessages(params.locale);
  const safeLocale = params.locale === "es" ? "es" : APP.defaultLocale;
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || APP.url;
  const detailUrl = `${baseUrl}/${safeLocale}/documents/${params.document.id}`;
  const manageUrl = `${baseUrl}/${safeLocale}/seguiment`;

  const subject = interpolate(m.alertSubject, {
    title: params.document.title,
    appName: APP.name,
  });
  const openDetail = interpolate(m.alertOpenDetail, { appName: APP.name });

  const text = [
    m.alertIntro,
    "",
    `${params.document.title} (${params.document.expedientCode})`,
    params.document.summary,
    "",
    `${openDetail}: ${detailUrl}`,
    `${m.alertOpenOfficial}: ${params.document.officialUrl}`,
    "",
    `${m.alertManage} ${manageUrl}`,
  ].join("\n");

  const html = `
<!DOCTYPE html>
<html lang="${escapeHtml(safeLocale)}">
  <body style="margin:0;padding:24px;background:#faf8f5;color:#1c1917;font-family:system-ui,-apple-system,sans-serif;line-height:1.5;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #d5cdc1;border-radius:12px;padding:24px;">
      <p style="margin:0 0 12px;font-weight:700;font-size:16px;">${escapeHtml(APP.name)}</p>
      <p style="margin:0 0 12px;font-size:14px;color:#5c544b;">${escapeHtml(m.alertIntro)}</p>
      <div style="margin:0 0 18px;padding:14px 16px;background:#f2eee8;border:1px solid #d5cdc1;border-radius:8px;">
        <p style="margin:0 0 6px;font-family:ui-monospace,monospace;font-size:12px;color:#5c544b;">${escapeHtml(params.document.expedientCode)}</p>
        <p style="margin:0 0 8px;font-weight:700;font-size:16px;">${escapeHtml(params.document.title)}</p>
        <p style="margin:0;font-size:14px;color:#5c544b;">${escapeHtml(params.document.summary)}</p>
      </div>
      <p style="margin:0 0 20px;text-align:right;">
        <a href="${escapeHtml(detailUrl)}" style="display:inline-block;border:1px solid #9d9284;color:#1c1917;text-decoration:none;font-size:13px;font-weight:600;padding:8px 14px;border-radius:6px;margin-right:8px;">
          ${escapeHtml(openDetail)}
        </a>
        <a href="${escapeHtml(params.document.officialUrl)}" style="display:inline-block;background:#b54524;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;padding:9px 14px;border-radius:6px;">
          ${escapeHtml(m.alertOpenOfficial)}
        </a>
      </p>
      <p style="margin:0;font-size:12px;color:#5c544b;">
        <a href="${escapeHtml(manageUrl)}" style="color:#5c544b;">${escapeHtml(m.alertManage)}</a>
      </p>
    </div>
  </body>
</html>`.trim();

  await sendViaResend({ to: params.to, subject, html, text }, fetchFn);
}
