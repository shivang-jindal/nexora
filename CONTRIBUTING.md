# Contributing

Thanks for improving Nexora, the brand site.

## Setup

There is no build step and no package manager manifest - it is plain HTML, CSS and ES modules.

Serve the folder over HTTP (`file://` will not load ES modules):

```powershell
npx http-server . -p 4173
```

Then open http://localhost:4173/.

## Tests

There is no automated test suite. Before opening a pull request, check by hand:

- The page loads with no console errors and the tabs/scroll spy work.
- Google sign-in and sign-out work, and the feedback/inquiry forms still write.
- The theme toggle works and the saved theme applies on reload.
- No inline `<script>`, inline `style` attributes or inline event handlers - the deployed CSP forbids them.

Deploy preview (maintainers):

```powershell
firebase deploy --only hosting:nexora -P nexhub-github
```

## Style

- Vanilla HTML/CSS/JS with ES module imports. No bundler, no framework.
- Scripts stay in external files (`app.js`, `nex-data.js`, `theme-init.js`).
- Keep styles in `styles.css` using the existing design tokens; light theme first, dark override.
- Never widen the CSP in `firebase.json` without a review.

## Proposing changes

1. Open an issue describing the problem first.
2. Fork, branch from `main`, one topic per pull request.
3. Manually verify the checklist above.
4. Fill in the pull request template.

## Sign-off

Sign off your commits (Developer Certificate of Origin):

```powershell
git commit -s -m "your message"
```
