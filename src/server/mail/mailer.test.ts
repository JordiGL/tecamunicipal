import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isMailerConfigured,
  sendAuthCodeEmail,
  sendNewDocumentAlertEmail,
} from "./mailer";

const originalKey = process.env.RESEND_API_KEY;
const originalFrom = process.env.EMAIL_FROM;

afterEach(() => {
  process.env.RESEND_API_KEY = originalKey;
  process.env.EMAIL_FROM = originalFrom;
});

describe("mailer (Resend)", () => {
  it("envía correo de código OTP en catalán/castellano vía Resend API", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.EMAIL_FROM = "Teca Municipal <avisos@tecamunicipal.cat>";
    expect(isMailerConfigured()).toBe(true);

    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ id: "email_1" }), { status: 200 }));

    await sendAuthCodeEmail(
      {
        to: "veina@exemple.cat",
        code: "482910",
        verifyUrl: "https://tecamunicipal.cat/api/auth/verify?token=abc&locale=es",
        locale: "es",
      },
      mockFetch,
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0]!;
    expect(url).toBe("https://api.resend.com/emails");
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      "Bearer re_test_key",
    );
    const body = JSON.parse(String(init?.body)) as {
      from: string;
      to: string[];
      subject: string;
      html: string;
      text: string;
    };
    expect(body.from).toBe("Teca Municipal <avisos@tecamunicipal.cat>");
    expect(body.to).toEqual(["veina@exemple.cat"]);
    expect(body.subject).toContain("482910");
    expect(body.html).toContain("482910");
    expect(body.text).toContain("https://tecamunicipal.cat/api/auth/verify?token=abc&locale=es");
  });

  it("escapa HTML en correos de aviso de nuevo documento y permite modo local sin clave", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ id: "email_2" }), { status: 200 }));

    await sendNewDocumentAlertEmail(
      {
        to: "veina@exemple.cat",
        locale: "ca",
        document: {
          id: "doc_1",
          title: 'Ple <extra> & "pressupost"',
          summary: "Resum públic",
          expedientCode: "PLE-2026/0012",
          officialUrl: "https://seu.municipi-exemple.cat/plens/1",
        },
      },
      mockFetch,
    );

    const body = JSON.parse(String(mockFetch.mock.calls[0]![1]?.body)) as {
      html: string;
    };
    expect(body.html).toContain("Ple &lt;extra&gt; &amp; &quot;pressupost&quot;");

    delete process.env.RESEND_API_KEY;
    expect(isMailerConfigured()).toBe(false);
    const consoleSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    await sendAuthCodeEmail({
      to: "local@exemple.cat",
      code: "123456",
      verifyUrl: "http://localhost:3000/api/auth/verify?token=t",
      locale: "ca",
    });
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
