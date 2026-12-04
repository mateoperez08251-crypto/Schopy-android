# Schopy

> **Mobile-first, security-hardened multi-vendor marketplace blueprint** for Latin America & the Caribbean (Android, iOS, and Web).

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![Platforms: Android | iOS | Web](https://img.shields.io/badge/Platforms-Android%20%7C%20iOS%20%7C%20Web-EA580C.svg)
![Accessibility: WCAG 2.2 AA](https://img.shields.io/badge/Accessibility-WCAG%202.2%20AA-15803D.svg)
![Runtime: Node.js 24](https://img.shields.io/badge/Cloud%20Functions-Node.js%2024-0284C7.svg)

---

## Overview & Ecosystem Gap

Most open-source e-commerce starters stop at UI mockups with client-side pricing or require heavy enterprise infrastructure out of reach for small regional merchants. Conversely, dominant fast-fashion apps often rely on cluttered UIs, artificial urgency dark patterns, and invasive default tracking.

**Schopy** bridges this gap with a clean, production-oriented open-source codebase built for independent vendors and SMBs (originating in the Dominican Republic), prioritizing **server-side security, transparent pricing, WCAG 2.2 AA accessibility, and privacy by default**.

---

## Key Architecture & Security Features

### Cross-Platform Client (`Expo SDK 56`)
- Built with **React Native 0.85**, **React 19**, **React Navigation v7**, and **Expo Web**.
- Modular state management using **Zustand** slices (`src/store/slices/`) with `SecureStore` / hardened local storage abstractions.
- Clean UI with explicit design tokens (`src/theme/colors.js`, `src/theme/DetailTheme.js`), skeleton loaders, and zero fake countdowns or scarcity dark patterns.

### Server-Authoritative Backend (`Firebase Cloud Functions v2` · Node.js 24)
- **Verified Checkout (`createVerifiedOrder`):** Authoritative server pricing lookup (Redis cache → Supabase → Firestore batch), regional tax calculation (ITBIS 18%), atomic coupon redemption transactions, and price-tamper detection (`PRICE_TAMPER_ATTEMPT`).
- **Protected AI Proxy (`groqProxy`):** Requires verified email (`email_verified === true`), sliding-window per-UID rate limits, daily request/token quota caps (`ai_usage_daily`), and token usage telemetry (`ai_usage_logs`).
- **Session, CSRF & App Check:** `__Host-session` (`HttpOnly; Secure; SameSite=Strict`) cookies, fail-closed HMAC CSRF tokens, request body size caps, and optional Firebase App Check (`ReCaptchaEnterpriseProvider`) enforcement.
- **Observability & Caching:** Upstash Redis cache-aside + rate limiting (`functions/cache/redisCache.js`, `functions/security/rateLimiter.js`) and W3C `traceparent` OpenTelemetry spans (`functions/observability/otelTracer.js`).

### Multi-Layer Zero-Trust Data Rules
- **Firestore & Storage (`firestore.rules`, `storage.rules`):** Default-deny rules, published-only catalog visibility (`status == 'approved'`), owner-scoped private data, verified-email enforcement on client writes, and PII-minimized public projections (`reviews_public`, `ads_public`) omitting `userId`, `vendorId`, and internal ad pricing.
- **Supabase PostgreSQL (`supabase/security_rls.sql`, `supabase/performance_and_compliance.sql`):** Forced Row-Level Security across catalog (`products`, `categories`), sanitized `public_vendors` view, ticket-participant RLS on `tickets` & `messages`, and owner-only `storage.objects` listing policies.

### Accessibility & Privacy Compliance
- **WCAG 2.2 AA Verified:** Automated contrast ratio verification (`>= 4.5:1`) in light/dark themes, keyboard navigation with `:focus-visible`, screen-reader `alt` / `accessibilityLabel` checks across `<Image>` tags, and static pre-rendered legal pages (`public/privacidad.html`, `public/terminos.html`, `public/reembolsos.html`).
- **Privacy by Default:** Analytics/marketing trackers disabled until explicit opt-in consent, RFC 8058 One-Click email unsubscribe with confirmation page (`unsubscribeEmail`), and full user data export/account deletion (`exportUserData`, `deleteUserAccount`).

---

## Repository Structure

```text
├── App.js / index.js          # App entry & React DevTools hardening
├── src/
│   ├── components/            # Accessible UI components & modals
│   ├── config/                # Env validators, Firebase & Supabase config
│   ├── middleware/            # API, AuthGuard, CSRF & session managers
│   ├── navigation/            # React Navigation stacks & tabs
│   ├── repositories/          # Banner & Chat data repositories
│   ├── screens/               # Storefront, checkout, support & profile screens
│   ├── store/                 # Modular Zustand slices & store
│   ├── theme/                 # WCAG-verified light/dark color palettes
│   └── utils/                 # Validators, sanitizers, consent, telemetry
├── functions/
│   ├── index.js               # Hardened Cloud Functions v2 (Node.js 24)
│   ├── cache/                 # Upstash Redis cache layer
│   ├── compliance/            # Unsubscribe HMAC & retention cleanup
│   ├── observability/         # OpenTelemetry tracing helpers
│   └── security/              # Auth, CSRF, rate limiter, pricing & audit logger
├── supabase/
│   ├── security_rls.sql       # Plain PostgreSQL RLS & Storage policies
│   └── performance_and_compliance.sql
├── scripts/
│   ├── prerender-legal.js     # Static legal HTML generator
│   └── scan-memory-dump.js    # Workspace & memory secret scanner
├── tests/
│   ├── security.test.js       # Security & infrastructure unit suite
│   └── compliance_performance.test.js # WCAG, GDPR/consent, cache & Red-Team suite
├── firestore.rules            # Zero-Trust Firestore security rules
├── storage.rules              # Firebase Storage rules
├── LICENSE                    # MIT License
├── CONTRIBUTING.md            # Contributor guidelines
└── SECURITY.md                # Security & vulnerability disclosure policy
```

---

## Getting Started

### Prerequisites
- Node.js `20+` (Node.js `24` recommended for Cloud Functions)
- Firebase CLI (`firebase-tools`) and a Firebase project (Blaze plan for Cloud Functions v2)
- A Supabase project (PostgreSQL catalog & support tables)

### Installation

```bash
git clone https://github.com/mateoperez08251-crypto/Schopy-android.git
cd Schopy-android
npm install
npm --prefix functions install
```

### Environment Configuration

1. Copy `.env.example` to `.env` and fill in your **public** client keys (`EXPO_PUBLIC_*`):
   ```bash
   cp .env.example .env
   ```
   > Never place server secrets (`GROQ_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CSRF_HMAC_SECRET`, `UPSTASH_REDIS_REST_TOKEN`) in `.env` or any `EXPO_PUBLIC_*` variable. Configure them exclusively in Firebase Secret Manager:
   ```bash
   firebase functions:secrets:set GROQ_API_KEY
   firebase functions:secrets:set CSRF_HMAC_SECRET
   firebase functions:secrets:set UNSUBSCRIBE_HMAC_SECRET
   firebase functions:secrets:set SUPABASE_URL
   firebase functions:secrets:set SUPABASE_ANON_KEY
   firebase functions:secrets:set UPSTASH_REDIS_REST_URL
   firebase functions:secrets:set UPSTASH_REDIS_REST_TOKEN
   ```

2. Apply Supabase PostgreSQL Row-Level Security:
   Open **Supabase Dashboard → SQL Editor** and run `supabase/security_rls.sql`.

3. Deploy Firebase Rules & Cloud Functions:
   ```bash
   firebase deploy --only firestore:rules,storage,functions
   ```

4. Run locally:
   ```bash
   npm start        # Expo Dev Server
   npm run web      # Web preview
   npm run android  # Android native run
   ```

---

## Automated Security & Compliance Suites

Run all security, Red-Team, accessibility, and secret hygiene checks locally:

```bash
npm run test:all      # Runs tests/security.test.js & tests/compliance_performance.test.js
npm run scan:memory   # Scans workspace files for accidentally exposed secrets/keys
```

---

## Resumen en Español

**Schopy** es una plataforma open-source *mobile-first* de comercio electrónico multi-tienda construida con **Expo / React Native 0.85**, **React 19**, **Firebase Cloud Functions v2 (Node.js 24)**, **Supabase PostgreSQL (RLS)** y **Upstash Redis**, enfocada en comercios independientes de Latinoamérica y el Caribe (República Dominicana).

- **Seguridad verificada en servidor:** validación de precios e ITBIS en `createVerifiedOrder`, proxy de IA protegido por verificación de correo y cuotas diarias (`groqProxy`), reglas Zero-Trust en Firestore/Storage/Supabase (`reviews_public` y `ads_public` sin PII) y cookies `__Host-session` + HMAC CSRF.
- **Accesibilidad y cumplimiento:** contraste **WCAG 2.2 AA** validado por pruebas automatizadas, páginas legales estáticas (`/privacidad`, `/terminos`, `/reembolsos`), baja de correos en 1 clic (RFC 8058) y portabilidad/eliminación de cuenta.
- **Pruebas locales:** ejecuta `npm run test:all` y `npm run scan:memory` antes de abrir un Pull Request.

---

## License

Released under the [MIT License](./LICENSE).
