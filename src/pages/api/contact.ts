import type { NextApiRequest, NextApiResponse } from 'next';
import {
  isHoneypotTripped,
  validateContactPayload,
  type ContactPayload,
  type ContactValidationErrors,
} from '../../lib/contact';

type ContactApiResponse =
  | { ok: true; referenceId: string; mode: 'webhook' | 'recorded' | 'accepted' }
  | { ok: false; error: string; fields?: ContactValidationErrors };

const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 10;
const rateBucket = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: NextApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateBucket.get(ip);
  if (!entry || now > entry.resetAt) {
    rateBucket.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return true;
  }
  entry.count += 1;
  return false;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ContactApiResponse>,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'طريقة الطلب غير مدعومة.' });
  }

  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    return res.status(429).json({
      ok: false,
      error: 'تم استلام عدة طلبات متتالية. يرجى المحاولة مجدداً بعد بضع دقائق.',
    });
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Partial<ContactPayload>;

  // Silent bot trap: pretend success without triggering external webhooks
  if (isHoneypotTripped(body.website)) {
    return res.status(200).json({ ok: true, referenceId: 'accepted', mode: 'accepted' });
  }

  const payload: ContactPayload = {
    name: typeof body.name === 'string' ? body.name.trim() : '',
    email: typeof body.email === 'string' ? body.email.trim() : '',
    dialCode: typeof body.dialCode === 'string' ? body.dialCode.trim() : '',
    phone: typeof body.phone === 'string' ? body.phone.trim() : '',
    category: typeof body.category === 'string' ? body.category.trim() : '',
    message: typeof body.message === 'string' ? body.message.trim() : '',
  };

  const fields = validateContactPayload(payload);
  if (Object.keys(fields).length > 0) {
    return res.status(400).json({
      ok: false,
      error: 'يرجى التحقق من الحقول المطلوبة ثم إعادة المحاولة.',
      fields,
    });
  }

  const referenceId = `SB-${Date.now().toString(36).toUpperCase()}`;
  const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();

  if (webhookUrl) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          referenceId,
          submittedAt: new Date().toISOString(),
          name: payload.name,
          email: payload.email,
          phone: payload.phone ? `${payload.dialCode || ''} ${payload.phone}`.trim() : undefined,
          category: payload.category,
          message: payload.message,
        }),
      });
      if (!response.ok) {
        return res.status(502).json({
          ok: false,
          error: 'تعذّر إيصال الرسالة في هذه اللحظة. تم حفظ مدخلاتك، يرجى المحاولة مجدداً.',
        });
      }
      return res.status(200).json({ ok: true, referenceId, mode: 'webhook' });
    } catch {
      return res.status(502).json({
        ok: false,
        error: 'تعذّر الاتصال بخدمة البريد حالياً. تم حفظ مدخلاتك، يرجى المحاولة مجدداً.',
      });
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return res.status(200).json({ ok: true, referenceId, mode: 'recorded' });
}
