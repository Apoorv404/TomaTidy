<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/TomaTidy-dark.svg">
    <img src="public/TomaTidy-light.svg" width="270" alt="TomaTidy">
  </picture>
</h1>

<p align="center">
  <strong>Plan your day. Find your focus.</strong><br>
  A personal Kanban board with a Pomodoro timer, notes, and reminders.
</p>

<p align="center">
  <strong><a href="https://apoorv404.github.io/TomaTidy/">Open the live demo</a></strong>
  &nbsp;·&nbsp; <a href="#features">Features</a>
  &nbsp;·&nbsp; <a href="#screenshots">Screenshots</a>
  &nbsp;·&nbsp; <a href="#run-locally">Run locally</a>
  &nbsp;·&nbsp; <a href="#support-tomatidy">Support TomaTidy</a>
</p>

Sign in with Google on the live site to open your own private workspace. To try TomaTidy without an account, [run it locally](#run-locally).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/board-dark.png">
  <img src="docs/screenshots/board-light.png" alt="A Pomodoro timer with 18 minutes left above a three-column Kanban board for a Saturday photo walk">
</picture>

## Features

| Feature | What you can do |
| --- | --- |
| Kanban board | Drag cards between **To Do**, **In Progress**, and **Done**. Use the six-dot handle to move a card with a keyboard or on a phone. |
| Priorities and due dates | Change a card’s priority with its flag, search titles and descriptions, or filter by **Due today**. Archive tasks and restore them later. |
| Pomodoro timer | Start a 25-minute focus session, take a 5-minute break, and get a 15-minute break suggestion after every fourth session. Click the tomato to change durations and sounds. |
| Notes | Pin a note or link it to a task. Notes save automatically, and you can keep both versions if edits conflict. |
| Reminders | Schedule an in-app alert, snooze it, or review missed reminders when you return. Link a reminder to a task or use it on its own. |
| Appearance | Choose light, dark, or system mode. On small screens, switch between board columns and keep the timer in view. |

**What syncs?** With Firebase enabled, your board, notes, and reminders sync in real time across devices. The timer runs independently of tasks and stays in the current tab, even through a refresh. Each interval starts when you choose. Theme, duration, and sound preferences stay on the device.

**When do alerts appear?** Reminders appear inside TomaTidy while it’s open. A suspended tab can delay an alert, and browser or device settings can silence it. Check **Reminders → Missed** when you return.

## Screenshots

In this sample workspace, the **Map the photo walk** card has two icons. The note holds the route for Saturday. The bell marks a reminder to check the bridge opening hours.

| Board | Notes | Reminders |
| :---: | :---: | :---: |
| ![In Progress column with a note and reminder on Map the photo walk](docs/screenshots/mobile-board.png) | ![Saturday photo walk route note linked to Map the photo walk](docs/screenshots/mobile-notes.png) | ![Today’s reminders with linked tasks and snooze controls](docs/screenshots/mobile-reminders.png) |

**Desktop views** · [Light board](docs/screenshots/board-light.png) · [Dark board](docs/screenshots/board-dark.png) · [Notes](docs/screenshots/notes.png) · [Reminders](docs/screenshots/reminders.png)

## Support TomaTidy

Built by [Apoorv Jadhav](https://github.com/Apoorv404). If TomaTidy helps you focus, you can support its development through [Buy Me a Coffee](https://buymeacoffee.com/apoorvjadhav) or [Buy Me a Chai](https://www.buymeachai.in/apoorv).

## Run locally

TomaTidy uses React, TypeScript, and Vite. With Node.js 22.20 or newer and npm installed, run the following commands.

```sh
git clone https://github.com/Apoorv404/TomaTidy.git
cd TomaTidy
npm ci
npm run dev
```

Open [http://127.0.0.1:5174/](http://127.0.0.1:5174/). If PowerShell blocks the npm script, use `npm.cmd` in place of `npm`.

Leave all four Firebase variables empty for **local mode**. TomaTidy saves your workspace in this browser profile at this address. Anyone using the same profile can access it. Clearing site data removes it. Other profiles, devices, and ports have separate storage.

## Optional Firebase setup

Enable Google sign-in and Cloud Firestore for a private workspace per account. Switching modes leaves local records in the browser and does not upload them.

1. Create a Firebase project, register a web app, enable [Google sign-in](https://firebase.google.com/docs/auth/web/google-signin), and create the default Cloud Firestore database.
2. Review the [Firestore rules](firestore.rules) and deploy them to your dedicated project with the Firebase CLI. This replaces the project’s current Firestore rules.

   ```sh
   firebase login
   firebase deploy --only firestore:rules --project YOUR_PROJECT_ID
   ```

3. In **Authentication → Settings → Authorized domains**, add `127.0.0.1` for local testing and your deployment hostname for production.
4. Copy [`.env.example`](.env.example) to `.env.local` and fill in the matching fields from your Firebase web app configuration.

   | Variable | Firebase field |
   | --- | --- |
   | `VITE_FIREBASE_API_KEY` | `apiKey` |
   | `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
   | `VITE_FIREBASE_PROJECT_ID` | `projectId` |
   | `VITE_FIREBASE_APP_ID` | `appId` |

5. Restart Vite. A partial configuration blocks startup. Sign in with two test accounts in separate browser profiles and verify that each account sees only its own data after a refresh and a new sign-in.

Only public web configuration belongs in Vite variables. Never include admin credentials or service account keys. The [security rules](https://firebase.google.com/docs/firestore/security/get-started) check the signed-in user’s ID for each workspace path.

```text
users/{uid}/boards/main/tasks/{taskId}
users/{uid}/notes/{noteId}
users/{uid}/reminders/{reminderId}
```

In cloud mode, wait for writes to finish before closing the tab. The app keeps active Firestore data in memory and has no durable offline queue. If a note fails to save, keep the editor open and select **Retry**.

## Checks

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser tests start an isolated local server with Firebase disabled. Set `CHROME_CHANNEL=chrome` to use an installed Google Chrome or `TEST_URL` to target an existing local build in local mode.

With Java 21 and the Firebase CLI installed, run the Firestore emulator tests. They use a demo project to check two-way sync, conflicting edits, and account isolation. Permission denials are expected for unauthorized requests.

```sh
firebase emulators:exec --only firestore --project demo-tomatidy "npm run test:rules"
```

## Deploying to GitHub Pages

Set **Settings → Pages → Source** to **GitHub Actions**. Add the four Firebase variables above and `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` as Actions repository variables. Deploy the Firestore rules separately.

For [Firebase App Check](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider), register a score-based reCAPTCHA Enterprise web key for your Pages hostname in Firebase. Use its public key ID for `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY`. Verify traffic in App Check metrics before enabling enforcement.

To test App Check locally, add the same site key to `.env.local` and restart Vite on `127.0.0.1:5174`. Register the browser console's [private debug token](https://firebase.google.com/docs/app-check/web/debug-provider) directly in Firebase under **App Check → Apps → Manage debug tokens**. Keep debug tokens out of Git, Vite variables and deployment settings.

Every push to `main` triggers the [Pages workflow](.github/workflows/pages.yml). It runs the unit tests, checks the Firebase configuration, builds the app, and publishes `dist/` after a successful build. TomaTidy uses relative assets and hash routes under `/TomaTidy/`.

To redeploy after changing a repository variable, open [Publish TomaTidy to Pages](https://github.com/Apoorv404/TomaTidy/actions/workflows/pages.yml), select **Run workflow**, and choose `main`.

## License

Copyright © 2026 Apoorv Jadhav. All rights reserved. See [LICENSE](LICENSE) for reuse terms.
