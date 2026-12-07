// Contact form handler for kevinallioli.com.
//
// The site itself is static assets with no Worker script (see the root
// wrangler.toml for why). This Worker runs on its own host,
// contact.kevinallioli.com, so it never sits in front of the site and never
// strips the `_headers` security set.
//
// Flow: the contact page posts a plain HTML form here (no JavaScript of ours,
// only the Turnstile widget). The Worker checks the origin, the honeypot, the
// rate limit and the Turnstile token, sends one e-mail through the Email
// Service binding, then answers with a 303 redirect back to a static page.

const MAX = { name: 120, email: 254, company: 120, topic: 40, message: 5000 };
const TOPICS = new Set(['projet', 'openstack', 'oic', 'formation', 'autre']);
const TURNSTILE_ACTION = 'contact';
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
    }

    const site = env.SITE_ORIGIN; // https://kevinallioli.com
    const origin = request.headers.get('Origin');
    if (origin !== site) {
      return new Response('Forbidden', { status: 403 });
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return new Response('Bad request', { status: 400 });
    }

    const lang = form.get('lang') === 'en' ? 'en' : 'fr';
    const pages = lang === 'en'
      ? { ok: '/en/contact/thanks/', ko: '/en/contact/error/' }
      : { ok: '/contact/merci/', ko: '/contact/erreur/' };
    const back = (path) => Response.redirect(site + path, 303);

    // Honeypot: hidden from people, filled by naive bots. Pretend success.
    if (str(form.get('website'))) {
      return back(pages.ok);
    }

    const ip = request.headers.get('CF-Connecting-IP') ?? '';
    if (env.LIMITER) {
      const { success } = await env.LIMITER.limit({ key: ip || 'unknown' });
      if (!success) return back(pages.ko);
    }

    const data = {
      name: str(form.get('name')),
      email: str(form.get('email')),
      company: str(form.get('company')),
      topic: str(form.get('topic')) || 'autre',
      message: str(form.get('message')),
    };
    if (
      !data.name || data.name.length > MAX.name ||
      !EMAIL_RE.test(data.email) || data.email.length > MAX.email ||
      data.company.length > MAX.company ||
      !TOPICS.has(data.topic) ||
      data.message.length < 10 || data.message.length > MAX.message
    ) {
      return back(pages.ko);
    }

    if (!(await turnstileOk(form.get('cf-turnstile-response'), ip, env))) {
      return back(pages.ko);
    }

    try {
      await env.EMAIL.send({
        from: { email: env.FROM_ADDRESS, name: 'kevinallioli.com' },
        to: env.TO_ADDRESS,
        replyTo: { email: data.email, name: data.name },
        subject: `[kevinallioli.com] ${data.topic} · ${data.name}`,
        text: [
          `Nom : ${data.name}`,
          `E-mail : ${data.email}`,
          `Entreprise : ${data.company || '-'}`,
          `Sujet : ${data.topic}`,
          `Langue : ${lang}`,
          '',
          data.message,
        ].join('\n'),
      });
    } catch (err) {
      console.error('send failed', err?.code ?? err?.name ?? 'unknown');
      return back(pages.ko);
    }

    return back(pages.ok);
  },
};

function str(value) {
  return typeof value === 'string' ? value.trim() : '';
}

async function turnstileOk(token, ip, env) {
  const hostnames = new Set(
    (env.TURNSTILE_HOSTNAMES ?? '').split(',').map((h) => h.trim()).filter(Boolean),
  );
  if (typeof token !== 'string' || !token || token.length > 2048 || hostnames.size === 0) {
    return false;
  }
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip }),
    });
    if (!r.ok) return false;
    const result = await r.json();
    return result.success === true &&
      result.action === TURNSTILE_ACTION &&
      hostnames.has(result.hostname);
  } catch {
    return false; // network error or bad JSON: fail closed
  }
}
