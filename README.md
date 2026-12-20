# Nexora

The Nexora brand site - the parent brand behind Nex and DigiGuard.

Static site (HTML, CSS, ES modules) with Google sign-in via Firebase Authentication.

- Live site: https://nexora-nexhigh.web.app
- Firebase project: `nexhub-github`
- Hosting site: `nexora-nexhigh`
- Web app: `Nexora Web`

## Files

| File | Role |
|---|---|
| `index.html` | The whole page: hero, sign-in panel, tabbed sections |
| `styles.css` | Brand design system, light theme by default with a dark override |
| `theme-init.js` | Applies the saved theme before first paint (external, so no inline script) |
| `app.js` | Firebase auth, tab navigation/scroll spy, theme toggle |
| `nex-data.js` | Sign-in records, feedback and inquiry forms writing to Firestore |
| `firebase.json` | Hosting target `nexora` and the security headers |
| `.firebaserc` | Maps target `nexora` to site `nexora-nexhigh` |

## Deploy

```powershell
firebase deploy --only hosting:nexora -P nexhub-github
```

Always pass `--only hosting:nexora`: a bare deploy would publish every hosting target in the project.

## Local preview

Serve the folder over HTTP (ES modules do not load from `file://`):

```powershell
npx http-server . -p 4173
```

Then open http://localhost:4173/.

## Security

### Headers

Every response gets these headers, defined once in `firebase.json`:

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'self'`; scripts only from self, gstatic (Firebase SDK) and apis.google.com (auth popup); styles, fonts and images from self (images also `data:` for the favicon); connections to the Firebase auth/Firestore endpoints; frames only for the Firebase auth domain, Google accounts and the gapi helper; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `frame-ancestors 'none'` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` |
| `X-Frame-Options` | `DENY` |

The CSP has no `'unsafe-inline'` and no `'unsafe-eval'`. That is why the theme bootstrap lives in `theme-init.js` instead of an inline `<script>`, why icon visibility is pure CSS, and why no markup uses inline `style` attributes or event handlers. If you add an inline script later, it will be blocked - move it to a file.

Verify the live headers after a deploy:

```powershell
(Invoke-WebRequest https://nexora-nexhigh.web.app/ -UseBasicParsing).Headers
```

### The Firebase web config is public

The `firebaseConfig` in `app.js` (project id, API key and so on) ships to every browser. That is how Firebase web apps work: the API key identifies the project, it does not grant access. It is safe to keep in the repository. What actually protects data:

- Firestore security rules on the `nexhub-github` project.
- HTTP-referrer and API restrictions on the key in the Google Cloud console.

Never put a service-account JSON, a private key or an OAuth client secret in this repository.

### Data and encryption

- **In transit:** TLS, terminated by Firebase Hosting. HSTS is set, so browsers refuse plain HTTP to this host after the first visit.
- **At rest:** Cloud Firestore encrypts stored data at rest by default with Google-managed keys. This is provider-side encryption, not end-to-end encryption - the Firebase project operator can read the entries.
- **In the browser:** the only local storage is `nex-theme` (light/dark). No user, token or form data is stored locally, so there is nothing sensitive to encrypt client-side. Auth session state is managed by the Firebase SDK; sign out clears it.

Forms validate length on the client (2000 for feedback, 4000 for inquiry messages, 120 for a name, 254 for an email) and debounce submits, but the client is never the security boundary - Firestore rules are.

## Sign-in notes

- Uses the Firebase JS SDK 12.1.0 from gstatic with `signInWithPopup` and a `signInWithRedirect` fallback (mobile goes straight to redirect).
- `nexora-nexhigh.web.app` must be listed under Authentication -> Settings -> Authorized domains in the Firebase console. That list is console-only and cannot be set from the CLI; until the domain is added, sign-in reports `auth/unauthorized-domain`.
- No password is stored: Google is the identity provider, and the site only receives a session.

## Copyright

© 2026 NexHigh. All rights reserved.
