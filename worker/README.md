# Everything Hub Control Center

Private owner-only admin workspace.

## Cloudflare resources
- Pages project: `everything-hub`
- Admin Worker: `everything-hub-admin-api`
- D1 database: `everything-hub-db` (EU jurisdiction)
- Worker binding: `DB`

## First-time setup
1. Visit `/#/admin` on the Pages site.
2. Enter the one-time bootstrap token delivered privately to the repository owner.
3. Create an owner email and a password of at least 12 characters.
4. Scan the displayed TOTP QR code with an authenticator app and confirm the six-digit code.
5. Sign in with email, password, and the current TOTP code.

The bootstrap token itself is not committed. The Worker contains only its SHA-256 digest; the token is high-entropy and intended for one-time owner initialization. After the owner account is configured, setup is permanently disabled.

## Security
- PBKDF2-SHA-256 password hashing (310,000 iterations, random salt).
- TOTP (HMAC-SHA1, 30-second period, six digits).
- HttpOnly, Secure, SameSite=Strict session cookie; 12-hour expiry.
- Session tokens are SHA-256 hashed in D1.
- Login throttling and audit records.
- Admin API rejects unknown browser origins and checks authentication server-side.

## Notes
Analytics intentionally stores only page paths, tool IDs and event timestamps; no raw IP, fingerprint or personal visitor identifier.
Deployment monitoring is shown as pending until a separate read-only Cloudflare API credential is configured. The admin panel does not trigger deployments.
Public feedback remains email-based in the existing website form and is not transmitted to D1.
