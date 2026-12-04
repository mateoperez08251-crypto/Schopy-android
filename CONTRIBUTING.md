# Contributing to Schopy

Thank you for your interest in contributing to **Schopy**!

## Development Setup

1. Ensure Node.js `20+` (or `24`) is installed.
2. Fork and clone the repository:
   ```bash
   git clone https://github.com/mateoperez08251-crypto/Schopy-android.git
   cd Schopy-android
   npm install
   npm --prefix functions install
   ```
3. Copy `.env.example` to `.env` for local configuration (never commit `.env` or any secret keys).

## Pull Request Checklist

Before submitting a Pull Request, please verify all automated checks pass:

```bash
npm run test:all
npm run scan:memory
```

Please also keep these project standards in mind:
- **Server-authoritative business logic:** Never move pricing, discount, or authorization checks exclusively to client code.
- **Accessibility (WCAG 2.2 AA):** Use theme tokens from `src/theme/colors.js` / `src/theme/DetailTheme.js` (`>= 4.5:1` contrast) and include `alt` + `accessibilityLabel` on `<Image>` components.
- **Privacy by default:** Keep analytics/tracking gated behind explicit consent (`src/utils/consentManager.js`).
- **Clean diffs:** Only modify files relevant to your change and ensure no local debug logs or credentials are staged.

