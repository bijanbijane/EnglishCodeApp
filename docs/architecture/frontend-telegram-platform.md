# Frontend and Telegram Mini App integration baseline

**Reviewed:** 2026-11-29  
**Baseline:** `main` at `d66817a7a1890ce4b1adf875c86b26c18eee73d8`  
**Status:** Current-state audit and implementation guidance; not a claim that all recommendations are implemented.

This document preserves the useful architecture and Telegram-host findings from the closed draft frontend-audit work, reconciled against the current `main` implementation. It intentionally does not copy the old draft ADR numbers: `ADR-0003` and `ADR-0004` already have different meanings on current main.

## 1. Current implementation

The frontend is one React 19 + TypeScript + Vite application. It remains a modular client, not a micro-frontend system.

Implemented on current main:

- `App.tsx` composes the application shell and delegates course catalog, attempt lifecycle, progress and learning-history behavior to dedicated hooks.
- The learning-content module is lazy-loaded.
- `main.tsx` retains React StrictMode.
- The HTML document loads the official Telegram WebApp bridge before the React entry point and opts into `viewport-fit=cover`.
- The Telegram platform adapter isolates access to `window.Telegram.WebApp`.
- The app calls `ready()` and `expand()` when the Telegram bridge is available.
- Telegram authentication sends raw `Telegram.WebApp.initData` to the backend. The client does not use `initDataUnsafe` as an identity source.
- The client requires Telegram SecureStorage and a supported Telegram version (9.0+) for persisted bearer-session storage. It does not fall back to localStorage or sessionStorage.
- Session restoration validates an existing bearer token through the backend profile endpoint; invalid sessions are cleared before attempting a fresh Telegram login.
- Learning attempts, answer acceptance, grading, completion and progress are server-owned.

Relevant implementation files:

- `apps/frontend/index.html`
- `apps/frontend/src/main.tsx`
- `apps/frontend/src/App.tsx`
- `apps/frontend/src/platform/telegram.ts`
- `apps/frontend/src/auth.ts`
- `apps/frontend/src/api.ts`
- `apps/frontend/src/hooks/`

## 2. Confirmed gaps and constraints

The following are not currently implemented as a complete Telegram host integration:

1. The platform adapter exposes only a narrow subset of the WebApp bridge. It does not yet provide a typed, centralized interface for theme, viewport, safe-area, BackButton, MainButton, activation/deactivation or capability events.
2. The app does not subscribe to Telegram theme-change or viewport-change events. Styling is primarily app-defined rather than dynamically synchronized with Telegram theme parameters.
3. The app calls `expand()` during bootstrap. Revisit this only if actual device testing shows that the launch surface should preserve the initial viewport; do not add fullscreen behavior by default.
4. The shared API client currently trusts TypeScript casts for JSON response shapes. TypeScript types do not validate untrusted runtime payloads.
5. The shared API helper does not expose a common `AbortSignal`/timeout contract. Add cancellation only where request lifecycle tests demonstrate a need; preserve existing hook-level stale-response protections.
6. The application uses screen state rather than a route system. Do not add a routing dependency unless deep links, browser history or independently addressable screens justify it.
7. The CSS includes a safe-area inset for the fixed bottom navigation, but this alone does not establish complete safe-area and keyboard behavior across Telegram iOS/Android/Web/Desktop.
8. The repository tests cover Telegram authentication/session behavior and UI contracts, but they do not replace physical-device validation of microphone, viewport, theme and navigation behavior.

These are scoped gaps, not evidence that the existing authentication or learning flow should be replaced.

## 3. Trust and authentication invariants

- Telegram is a launch and identity-proof adapter, not the owner of application identity or learning state.
- Only raw `initData` is sent to the backend for server-side HMAC validation, freshness checks and replay protection.
- Never trust `initDataUnsafe`, `start_param`, query parameters or client-supplied role/ownership claims as authentication or authorization.
- The backend issues and validates the opaque bearer session. The frontend sends it only in the Authorization header.
- Keep bearer tokens out of URLs, logs, analytics, frontend build-time configuration and browser local/session storage.
- Do not introduce an authentication bypass for browser preview. A browser-only development mode must be clearly separated from production authentication.
- Server-side authorization, answer keys, grading, scores and progress remain authoritative.

Telegram reference: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app

## 4. Launch-mode policy

The current backend login contract requires signed Telegram `initData`. Telegram documents that `initData` is unavailable in some launch modes, including keyboard-button and inline-mode launches.

Therefore:

- Prefer the bot's Main Mini App and menu-button entry points for authenticated learning.
- Do not advertise keyboard-button or inline-mode launches as supported authenticated entry points unless a separate secure authentication contract is designed.
- Treat direct-link `start_param` values only as untrusted navigation hints.
- When the bridge is absent or signed initData is unavailable, show a clear unsupported-authentication state; never infer a user from client-only Telegram fields.

Reference: https://core.telegram.org/bots/webapps

## 5. Safe evolution plan

Prioritize changes by evidence from real client behavior:

1. **Platform adapter:** centralize feature detection and typed wrappers for supported Telegram methods; keep feature modules independent of Telegram SDK types.
2. **Theme and viewport:** subscribe to supported theme/viewport events, clean up listeners, and apply theme/safe-area values without making the learning UI depend on Telegram-specific CSS.
3. **Native navigation:** add BackButton/MainButton integration only where it improves an existing user journey; keep ordinary accessible HTML controls as a reliable fallback.
4. **API boundary:** add runtime validation for high-value response DTOs and a shared cancellation/timeout contract with deterministic tests.
5. **Device validation:** test sign-in, session restoration, logout, keyboard behavior, safe areas, theme changes, app background/resume and network interruption on Telegram Android, iOS, Desktop and Web.

Keep the single React/Vite deployment and existing feature hooks. Do not add micro-frontends, a global state framework, a UI framework or a paid service without a demonstrated requirement and a separate architecture/cost review.

## 6. Validation status

This is a documentation-only audit of the repository source at the baseline SHA above. It does not claim physical-device testing, production deployment, remote migration, BotFather configuration changes or secret changes.

For code changes arising from this plan, run the relevant frontend typecheck, tests and production build from `apps/frontend`, and add device-level checks for the Telegram-specific behavior being changed.
