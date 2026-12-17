export interface EmailJsConfig {
  serviceId: string;
  templateId: string;
  publicKey: string;
}

const EMAILJS_STORAGE_KEY = 'folioai_emailjs_config_v1';

export function loadEmailJsConfig(): EmailJsConfig {
  const envService = (import.meta as { env?: Record<string, string> }).env?.VITE_EMAILJS_SERVICE_ID ?? '';
  const envTemplate = (import.meta as { env?: Record<string, string> }).env?.VITE_EMAILJS_TEMPLATE_ID ?? '';
  const envKey = (import.meta as { env?: Record<string, string> }).env?.VITE_EMAILJS_PUBLIC_KEY ?? '';

  try {
    const raw = localStorage.getItem(EMAILJS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<EmailJsConfig>;
      return {
        serviceId: parsed.serviceId || envService,
        templateId: parsed.templateId || envTemplate,
        publicKey: parsed.publicKey || envKey,
      };
    }
  } catch {
    // ignore
  }
  return { serviceId: envService, templateId: envTemplate, publicKey: envKey };
}

export function saveEmailJsConfig(cfg: EmailJsConfig): void {
  try {
    localStorage.setItem(EMAILJS_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function generateSixDigitCode(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return String(100000 + (buf[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export interface SendVerificationResult {
  ok: boolean;
  code: string;
  sentVia: 'emailjs' | 'local-fallback';
  message: string;
}

export async function sendEmailVerificationCode(params: {
  toEmail: string;
  toName: string;
  config: EmailJsConfig;
}): Promise<SendVerificationResult> {
  const code = generateSixDigitCode();
  const { toEmail, toName, config } = params;
  const hasEmailJs = Boolean(config.serviceId.trim() && config.templateId.trim() && config.publicKey.trim());

  if (!hasEmailJs) {
    return {
      ok: true,
      code,
      sentVia: 'local-fallback',
      message: `No EmailJS keys configured yet — local verification code generated for ${toEmail}.`,
    };
  }

  try {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: config.serviceId.trim(),
        template_id: config.templateId.trim(),
        user_id: config.publicKey.trim(),
        template_params: {
          to_email: toEmail,
          to_name: toName,
          verification_code: code,
          app_name: 'folioAI',
        },
      }),
    });

    if (!res.ok) {
      const txt = await res.text();
      return {
        ok: false,
        code,
        sentVia: 'local-fallback',
        message: `EmailJS delivery failed (${res.status}): ${txt.slice(0, 120)}`,
      };
    }

    return {
      ok: true,
      code,
      sentVia: 'emailjs',
      message: `Verification code sent to ${toEmail}. Check your inbox (and spam folder).`,
    };
  } catch (err) {
    return {
      ok: false,
      code,
      sentVia: 'local-fallback',
      message: `EmailJS network error: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
