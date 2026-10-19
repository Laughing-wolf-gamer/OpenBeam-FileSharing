Signup protections
==================

New accounts start with zero free credits. Email/password, Google and GitHub
signups receive a random 48-character verification code by email. The signed-in
header accepts the code and offers resend. Codes expire after 30 minutes; only
their SHA-256 digest is stored. Verification and the one-time 500-token grant
are applied in one atomic database update. Existing accounts retain balances
and are not eligible for a second grant.

Required deployment configuration:

Turnstile validation follows the [Cloudflare server validation API](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).

- `TURNSTILE_SECRET_KEY`: Cloudflare secret matching the frontend's existing
  `REACT_APP_TURNSTILE_PUBLIC_KEY`. Missing secrets fail closed. Use Cloudflare
  test credentials for local development; never use test credentials in production.
- `TURNSTILE_HOSTNAMES`: optional comma-separated hostname allowlist.
- Existing Redis configuration and the email queue worker must be running.
- Existing SMTP configuration must deliver mail. The existing email helper
  suppresses delivery outside production; local end-to-end email testing requires
  a development mail transport change. Codes are never returned by the API or logged.
- `DISPOSABLE_EMAIL_DOMAINS`: optional comma-separated additions to the built-in
  known disposable domain list. Subdomains are checked too. This is a maintained
  denylist, not a guarantee that every temporary email provider is detected.

Registration allows five attempts per IP per hour across server instances.
New OAuth accounts share that registration budget. Verification allows ten
attempts per IP per 15 minutes; resend allows three per hour. Redis outages fail
closed. Configure trusted proxies accurately so `req.ip` identifies the client.

Structured `signup_abuse` events use the existing Winston sinks and include the
event, IP, hashed normalized email and truncated user agent. They omit passwords,
CAPTCHA tokens and verification codes. Apply your normal log retention policy.

Email address edits clear verification and expire the previous code before
sending a code to the new address. They never reset free-token grant eligibility.

Validation: `node --test backend/tests/signupProtection.test.js` from repo root.
Live Redis, MongoDB, SMTP and Cloudflare integration must also be checked in the
deployment environment.
