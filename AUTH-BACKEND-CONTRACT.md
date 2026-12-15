# Ads+ Login / Sign-up API contract

The User App and Studio both use the central Ads+ Better Auth service. Email/password and Google sign-in are server-backed; the UI never creates a local account or a fake authenticated session.

- API origin: https://api.adsplusprof.me
- Auth base: /api/auth
- Session cookies: Secure, HttpOnly and sent with credentials: include.
- Email/password account creation requires email verification.
- Google OAuth is started by POST /api/auth/sign-in/social and returns the browser redirect URL.
- Existing two-factor accounts complete TOTP verification before the app restores the session.

## Public app configuration

public/adsplus-config.json contains only the public API origin. Do not add API keys, Google client secrets, session secrets, email-provider passwords or database credentials to frontend files.

## Required backend setup

The API must keep BETTER_AUTH_ENABLED=true, the Better Auth provider active, Google OAuth client credentials configured on the server, and both https://user.adsplusprof.me and https://studio.adsplusprof.me in CORS and Better Auth trusted origins.

Google OAuth redirect URI is the API callback, not either frontend page:
https://api.adsplusprof.me/api/auth/callback/google

## Security rules
- Use only HTTPS origins and exact CORS allowlists.
- Never log passwords, one-time codes, OAuth tokens or session cookies.
- Do not store auth tokens in localStorage.
- Sign-out calls the server and ends the active session.
- Wallet, reward and payout values must come from authenticated API responses.
