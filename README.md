# Ads+ User App

React + Vite user account dashboard for https://user.adsplusprof.me.

## Authentication
- Shared Better Auth session with Ads+ Studio.
- Email/password sign-in and account creation with email verification.
- Google sign-in through the Ads+ API OAuth callback.
- TOTP verification for accounts with two-factor authentication.
- HttpOnly session cookies; no access token or API secret is stored in localStorage.
- Sign out ends the server session.

## Live account data
The dashboard reads authenticated earnings, reward/payout history and payout requests from the Ads+ API. It does not create sample wallet balances or pretend that a payout was completed. Payout requests remain disabled in the UI until Ads+ enables the capability.

## API configuration
public/adsplus-config.json contains only the public HTTPS API origin:

```json
{
  "apiBaseUrl": "https://api.adsplusprof.me"
}
```

Never put Google client secrets, email provider credentials, database passwords or signing keys in this file.

## Development
```sh
npm ci
npm run build
npm run dev -- --host 0.0.0.0
```
