# Ads+ User App — API contract

The User App and Ads+ Studio share the same Better Auth account and server-managed session at https://api.adsplusprof.me/api/auth. All browser requests use credentials: include and HTTPS. The app does not put bearer/session tokens in localStorage.

## Authentication routes
- GET /api/auth/get-session — restore the current session.
- POST /api/auth/sign-in/email — email/password sign-in.
- POST /api/auth/sign-up/email — create account; email verification is required before account APIs can be used.
- POST /api/auth/sign-in/social — Google OAuth (provider: google); callback returns to the app origin.
- POST /api/auth/two-factor/verify-totp — verify TOTP for accounts with two-factor authentication.
- POST /api/auth/sign-out — revoke the current session.

## Read endpoints
- GET /v1/me/earnings
- GET /v1/me/earnings/history?limit=50&offset=0
- GET /v1/payouts?limit=50&offset=0

All require a valid Ads+ user session. Milli-paise values remain strings and are converted to paise using integer division for display.

## Payout request
POST /v1/payouts requires an Idempotency-Key header and body:

```json
{ "amount_paise": "2000", "upi_id": "name@upi" }
```

Minimum is ₹20. The server validates account status, UPI format, available wallet balance, pending requests and idempotency, and debits the wallet atomically. An accepted request is not a completed payment. The User App keeps payout submission disabled until the server capability is enabled.

## Security
- CORS and Better Auth trusted-origin allowlists must include https://user.adsplusprof.me and https://studio.adsplusprof.me.
- Google OAuth client secrets, session secrets, email credentials and database credentials stay server-side.
- The browser uses HttpOnly cookies and never trusts client-supplied roles, wallet balances or reward amounts.
