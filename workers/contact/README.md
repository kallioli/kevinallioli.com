# Contact form Worker

Receives the contact form POST from `/contact/` and `/en/contact/`, checks
it, and e-mails it to `kevin@etik.com`. It runs on its own host,
`contact.kevinallioli.com`, so the static site keeps having no Worker in
front of it (see the root `wrangler.toml`).

```
browser ──POST──▶ contact.kevinallioli.com (this Worker)
                     1. Origin == https://kevinallioli.com, else 403
                     2. honeypot field `website` filled → fake success
                     3. rate limit: 5 / minute / IP
                     4. field checks (lengths, e-mail, topic)
                     5. Turnstile siteverify: success, action "contact",
                        hostname in TURNSTILE_HOSTNAMES
                     6. env.EMAIL.send() to kevin@etik.com, Reply-To = sender
          ◀──303── /contact/merci/ or /contact/erreur/ (FR and EN)
```

Nothing is stored. The only JavaScript on the contact page is Cloudflare's
Turnstile widget, allowed by that page's own CSP in `layouts/home.headers`.

## One-time setup

Done on 2026-12-07 through the Cloudflare API (account StackOps): sending
subdomain enabled, Turnstile widget "kevinallioli.com contact" created
(sitekey in `hugo.toml`), Worker deployed with its secret, custom domain
`contact.kevinallioli.com` attached, `workers.dev` and preview URLs off.
The steps below are what to redo by hand if it ever has to be rebuilt.

1. **Email Service.** Mail is sent from the subdomain
   `notify.kevinallioli.com` (sender `contact@notify.kevinallioli.com`), so
   the apex keeps its "no mail" records (null MX, `v=spf1 -all`, strict
   DMARC). Onboard it with
   `wrangler email sending enable notify.kevinallioli.com`; Cloudflare adds
   the `cf-bounce` MX/SPF, DKIM and `_dmarc` records under that subdomain.
   The binding allows one sender and the single destination `kevin@etik.com`.
2. **Turnstile widget.** Dashboard › Turnstile › Add widget, mode *Managed*,
   hostname `kevinallioli.com` (add `localhost` only for a local test
   widget). Put the **sitekey** in `hugo.toml` › `params.turnstileSitekey`.
3. **Secret.** Store the widget secret without pasting it anywhere else:
   `wrangler secret put TURNSTILE_SECRET` (from this folder).
4. **Deploy.** `wrangler deploy` from this folder. Wrangler creates the
   `contact.kevinallioli.com` DNS record and certificate.

## Test after deploy

- Send the real form once: the mail arrives, the browser lands on
  `/contact/merci/`.
- Use the browser back button and resubmit the same page: the Turnstile
  token is single-use, so you must land on `/contact/erreur/`.
- `curl -X POST https://contact.kevinallioli.com/` answers 403 (no Origin).
