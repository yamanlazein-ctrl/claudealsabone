import type { NextApiRequest, NextApiResponse } from 'next';
import { isHoneypotTripped, validateNewsletterEmail } from '../../lib/contact';

type NewsletterApiResponse =
  | { ok: true; referenceId: string; mode: 'webhook' | 'recorded' | 'accepted' }
  | { ok: false; error: string };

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
  res: NextApiResponse<NewsletterApiResponse>,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'طريقة الطلب غير مدعومة.' });
  }

  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    return res.status(429).json({
      ok: false,
      error: 'تم استلام عدة طلبات متتالية. يرجى المحاولة بعد قليل.',
    });
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
    email?: unknown;
    website?: unknown;
  };

  if (typeof body.website === 'string' && isHoneypotTripped(body.website)) {
    return res.status(200).json({ ok: true, referenceId: 'accepted', mode: 'accepted' });
  }

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const error = validateNewsletterEmail(email);
  if (error) {
    return res.status(400).json({ ok: false, error });
  }

  const referenceId = `NL-${Date.now().toString(36).toUpperCase()}`;
  const webhookUrl =
    process.env.NEWSLETTER_WEBHOOK_URL?.trim() || process.env.CONTACT_WEBHOOK_URL?.trim();

  if (webhookUrl) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          type: 'newsletter_subscription',
          referenceId,
          subscribedAt: new Date().toISOString(),
          email,
        }),
      });
      if (!response.ok) {
        return res.status(502).json({
          ok: false,
          error: 'تعذّر تسجيل الاشتراك حالياً. يرجى المحاولة لاحقاً.',
        });
      }
      return res.status(200).json({ ok: true, referenceId, mode: 'webhook' });
    } catch {
      return res.status(502).json({
        ok: false,
        error: 'تعذّر الاتصال بالخادم حالياً. يرجى المحاولة لاحقاً.',
      });
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return res.status(200).json({ ok: true, referenceId, mode: 'recorded' });
}
