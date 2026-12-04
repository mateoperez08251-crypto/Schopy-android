# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **Schopy**, please report it responsibly **without** disclosing exploit details in a public GitHub issue:

1. Use **GitHub Security Advisories** (*Security → Report a vulnerability* in this repository) if enabled, or contact the maintainer privately via the repository owner's profile.
2. Include a clear description of the issue, affected files or endpoints, reproduction steps, and potential impact.

## Security Architecture Highlights

- **Server-Side Authorization:** Access control is enforced in `firestore.rules`, `storage.rules`, `supabase/security_rls.sql`, and Cloud Functions middleware (`functions/index.js`), never solely in the client UI.
- **No Hardcoded Secrets:** Server credentials (`GROQ_API_KEY`, `CSRF_HMAC_SECRET`, `UNSUBSCRIBE_HMAC_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `UPSTASH_REDIS_REST_TOKEN`) live strictly in Firebase Secret Manager. Public `EXPO_PUBLIC_*` keys should always be restricted by HTTP Referrer / Android package + SHA-1 in Google Cloud Console and protected with Firebase App Check.
- **Automated Verification:** Contributions must keep `npm run test:all` and `npm run scan:memory` passing with zero findings.

