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
| `app.js` | Firebase auth, tab navigation/scroll spy, theme toggle |
| `firebase.json` | Hosting target `nexora` |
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

## Sign-in notes

- Uses the Firebase JS SDK 12.1.0 from gstatic with `signInWithPopup` and a `signInWithRedirect` fallback (mobile goes straight to redirect).
- `nexora-nexhigh.web.app` must be listed under Authentication -> Settings -> Authorized domains in the Firebase console. That list is console-only and cannot be set from the CLI; until the domain is added, sign-in reports `auth/unauthorized-domain`.
- No password is stored: Google is the identity provider, and the site only receives a session.

## Copyright

© 2026 NexHigh. All rights reserved.
