# TomaTidy development and deployment

## Run locally

TomaTidy uses React, TypeScript, and Vite. With Node.js 22.20 or newer and npm installed, run the following commands.

```sh
git clone https://github.com/Apoorv404/TomaTidy.git
cd TomaTidy
npm ci
npm run dev
```

Open [http://127.0.0.1:5174/](http://127.0.0.1:5174/). If PowerShell blocks the npm script, use `npm.cmd` in place of `npm`.

The hosted **guest mode** runs a temporary board and timer in memory. Run `npm run test:e2e -- guest.spec.ts` to test the signed-out landing page without contacting Firebase.

Leave all four Firebase variables empty for **local mode**. TomaTidy saves your workspace in this browser profile at this address. Anyone using the same profile can access it. Clearing site data removes it. Other profiles, devices, and ports have separate storage.

## Optional Firebase setup

Enable Google sign-in and Cloud Firestore for a private workspace per account. Switching modes leaves local records in the browser and does not upload them.

1. Create a Firebase project, register a web app, enable [Google sign-in](https://firebase.google.com/docs/auth/web/google-signin), and create the default Cloud Firestore database.
2. Review the [Firestore rules](../firestore.rules) and deploy them to your dedicated project with the Firebase CLI. This replaces the project’s current Firestore rules. For existing deployments, compare the deployed rules with this version before publishing the app. The workspace needs rules for labels, checklists, board snapshots, bookmarks, time blocks and journal entries.

   ```sh
   firebase login
   firebase deploy --only firestore:rules --project YOUR_PROJECT_ID
   ```

3. In **Authentication → Settings → Authorized domains**, add your deployment hostname and the local hostname you use (`127.0.0.1` or `localhost`). If you restrict the Firebase browser key by [website](https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys), include the matching development origin and port, the deployed site, and the Firebase sign-in domain.
4. Copy [`.env.example`](../.env.example) to `.env.local` and fill in the matching fields from your Firebase web app configuration.

   | Variable | Firebase field |
   | --- | --- |
   | `VITE_FIREBASE_API_KEY` | `apiKey` |
   | `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
   | `VITE_FIREBASE_PROJECT_ID` | `projectId` |
   | `VITE_FIREBASE_APP_ID` | `appId` |

5. If your project enforces App Check, complete [local App Check setup](#local-app-check-setup) before signing in. Restart Vite after editing `.env.local`. A partial set of the four Firebase variables blocks startup.
6. Sign in with two test accounts in separate browser profiles and verify that each account sees only its own data after a refresh and a new sign-in.

Only public web configuration belongs in Vite variables. Never include admin credentials or service account keys. The [security rules](https://firebase.google.com/docs/firestore/security/get-started) check the signed-in user’s ID for each workspace path.

```text
users/{uid}/boards/main/tasks/{taskId}
users/{uid}/labels/{labelId}
users/{uid}/boards/main/history/{snapshotId}
users/{uid}/boards/main/history/{snapshotId}/tasks/{taskId}
users/{uid}/blocks/{blockId}
users/{uid}/journal/{YYYY-MM-DD}
users/{uid}/notes/{noteId}
users/{uid}/reminders/{reminderId}
users/{uid}/bookmarks/{bookmarkId}
```

In cloud mode, wait for writes to finish before closing the tab. The app keeps active Firestore data in memory and has no durable offline queue. If a save fails, keep the tab open and select **Retry**. Copy any conflicting reminder draft before reopening it.

### Local App Check setup

The hosted TomaTidy project enforces App Check for Authentication and Cloud Firestore. Skip this section for browser-only local mode.

1. Set `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` in `.env.local` to your registered public site key ID and restart `npm run dev`.
2. Open the app at your chosen development address. The development build uses Firebase’s [debug provider](https://firebase.google.com/docs/app-check/web/debug-provider) on `localhost` and `127.0.0.1`. Copy the private debug token from the browser console directly into **Firebase → App Check → Apps → ⋮ → Manage debug tokens** for your web app.
3. Reload and sign in. If you switch browser profiles or change between `http://localhost:5174` and `http://127.0.0.1:5174`, check the new origin’s browser key restrictions and debug token. A 403 from App Check can interrupt sign-in before the account chooser opens.

Keep debug tokens out of Git, Vite variables, screenshots, and deployment settings. Keep the production reCAPTCHA key restricted to your deployed hostname.

## Checks

See the [product plan](PRODUCT_PLAN.md) for architecture and data storage, and the [feature specification](FEATURE_SPEC.md) for workflows and acceptance checks.

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser tests start an isolated local server with Firebase disabled. Set `CHROME_CHANNEL=chrome` to use an installed Google Chrome or `TEST_URL` to target an existing local build in local mode.

With Java 25 and the Firebase CLI installed, run the Firestore emulator tests. They use a demo project to check two-way sync, conflicting edits, and account isolation. Permission denials are expected for unauthorized requests.

```sh
firebase emulators:exec --only firestore --project demo-tomatidy "npm run test:rules"
```

### Refresh the screenshots

Run these commands from the repository root after installing Chromium.

```sh
npm run screenshots
node scripts/og-image.mjs
```

The first command regenerates the [desktop and mobile gallery](screenshots) with a fixed clock and fictional data. Run `npm run screenshots -- --guest-only` to refresh only the landing page and guest board. These captures use the signed-out fixture and create temporary tasks through the board controls. It uses a temporary Vite server at `127.0.0.1:5189` with environment files disabled. Google verification is simulated and the preview stops at the confirmation screen. The second command rebuilds the [social preview](../public/og-image.png). Both commands accept `CHROME_CHANNEL=chrome` to use installed Chrome.

## Deploying to GitHub Pages

Set **Settings → Pages → Source** to **GitHub Actions**. Add the four Firebase variables above and `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` as Actions repository variables. Deploy the Firestore rules separately.

Before deploying, review the operator, contact details and data practices in both public documents. After deployment, verify `terms.html` and `privacy.html` under the site URL and use those public URLs in the [Google OAuth branding settings](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification).

For [Firebase App Check](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider), register a score-based reCAPTCHA Enterprise web key for your Pages hostname in Firebase. Use its public key ID for `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY`. Verify traffic in App Check metrics before enabling enforcement.

When changing domains, update Firebase Authentication authorized domains, the reCAPTCHA Enterprise website list, Firebase browser key website restrictions and Google OAuth branding. Verify sign-in from the new origin. If you deploy at another URL, update the absolute social preview URLs in [index.html](../index.html) to point to your site and its [preview image](../public/og-image.png).

### Search and sharing

The [sitemap](../public/sitemap.xml) lists only the homepage and public policies. Keep its absolute URLs aligned with the canonical links in those three HTML files and the WebApplication data in [index.html](../index.html). Guest sessions and account views use the same public URL. Do not add workspace data or hash routes to the sitemap.

Keep the public Google Search Console verification tag in the HTML head for this deployment. If you publish a fork, replace it with your own tag or remove it. After a domain change, verify the new URL prefix and submit its sitemap in [Search Console](https://search.google.com/search-console).

### Publishing

Every push to `main` triggers the [Pages workflow](../.github/workflows/pages.yml). It runs the unit tests, checks the Firebase configuration, builds the app, and publishes `dist/` after a successful build. TomaTidy uses relative assets and hash routes under `/TomaTidy/`.

To redeploy after changing a repository variable, open [Publish TomaTidy to Pages](https://github.com/Apoorv404/TomaTidy/actions/workflows/pages.yml), select **Run workflow**, and choose `main`.
