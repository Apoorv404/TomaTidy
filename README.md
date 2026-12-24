<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/TomaTidy-dark.svg">
    <img src="public/TomaTidy-light.svg" width="270" alt="TomaTidy">
  </picture>
</h1>

<p align="center">
  <strong>Plan your day. Find your focus.</strong><br>
  A personal Kanban board with a Pomodoro timer, notes, reminders and bookmarks.
</p>

<p align="center">
  <strong><a href="https://apoorv404.github.io/TomaTidy/">Open the live demo</a></strong>
  &nbsp;·&nbsp; <a href="#features">Features</a>
  &nbsp;·&nbsp; <a href="#settings">Settings</a>
  &nbsp;·&nbsp; <a href="#screenshots">Screenshots</a>
  &nbsp;·&nbsp; <a href="#run-locally">Run locally</a>
  &nbsp;·&nbsp; <a href="#support-tomatidy">Support TomaTidy</a>
</p>

Sign in with Google on the live site to open your own private workspace. To try TomaTidy without an account, [run it locally](#run-locally).

The footer links to the [Terms of Service](public/terms.html) and [Privacy Policy](public/privacy.html). Both pages work without signing in or enabling JavaScript.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/board-dark.png">
  <img src="docs/screenshots/board-light.png" alt="A Pomodoro timer with 18 minutes left above a three-column Kanban board for a Saturday photo walk">
</picture>

## Features

| Feature | What you can do |
| --- | --- |
| Quick tour | Try the timer, edit and filter sample tasks, then clear and restore the practice board. Explore all five tabs, keyboard shortcuts and Settings. Skip at any time or choose **Settings → Replay quick tour**. |
| Keyboard shortcuts | Press **?** or select the keyboard icon to see the full list or turn shortcuts off on this device. Use **1–5** to switch tabs, **N** to create an item, **/** to search where available and **Space** to control the timer. Shortcuts pause while you type or use a dialog. |
| Kanban board | Drag cards between **To Do**, **In Progress**, and **Done** on desktop. On mobile, tap the arrows on a card to choose its column and position. Keyboard users can open the same menu from the six-dot handle. |
| Priorities and due dates | Change a card’s priority with its flag, search titles and descriptions, or filter by **Due today**. Open cards show **Overdue** beside past due dates. Archive tasks and restore them later. |
| Task labels | In [Task details](docs/screenshots/task-labels.png), choose **New label** or select up to five existing labels. Choose **Save task** to keep the selection. Use the pencil to rename, recolour or delete a label everywhere, including archives and board history. |
| Board filters | Combine search with [Filters](docs/screenshots/task-filters.png) for labels, priority, due dates, checklist progress, linked notes and pending reminders. A task can match any selected label and any selected priority. Remove individual filters or choose **Clear filters**. [Board preview](docs/screenshots/filtered-board.png) |
| Task checklists | Open a card and add up to 15 steps in the [checklist](docs/screenshots/checklist.png) with **Enter** or **Add**. Tick, rename or remove steps. Choose **Save task** to update the [progress bar and count](docs/screenshots/checklist-card.png). Move the card to **Done** when you’re ready. |
| Clear board | Select [Clear board](docs/screenshots/clear-board.png) to review all three columns, including cards hidden by filters. **Save and clear** saves a dated snapshot and archives the cards together. If saving fails, the board stays intact. Linked notes and reminders stay in place and reminders still fire. |
| Board history | Open [History](docs/screenshots/board-history.png) to inspect a snapshot or restore unchanged archived cards alongside newer work. Restore skips active, changed and permanently deleted cards. Snapshots keep their own copies until you delete them. Deleting a snapshot leaves your cards alone. |
| Pomodoro timer | Start a 25-minute focus session and track completed sessions below the tomato. By default, breaks last 5 minutes, with a 15-minute break suggested after every fourth session. Click the tomato to customize the timer. |
| Local clock | Check the date and time in the header on every workspace tab. The clock follows your device’s time zone and regional format, even when the Pomodoro is paused. |
| Planner & Journal | Select a day to see time blocks, reminders and tasks due. Use **Add block** to schedule a task or reserve time for anything else. Write one autosaved journal entry per day. **Insert agenda** copies the current plan into the entry. On narrow screens, choose **Planner** and tap the calendar icon to browse dates. |
| Notes | Pin notes, search their contents, and filter by active or archived task. Your accent colour highlights the selected note. Notes autosave, and you can save a copy if edits conflict. |
| Reminders | Schedule an alert independently of a task’s due date. Snooze for 10 minutes, an hour, or until a custom time. Open **Dismissed** to reschedule or delete a reminder without changing its task. If another device changes a reminder, copy your draft before closing and reopening it. |
| Bookmarks | Paste a web address in **Add link**, optionally give it a title, then press **Enter** or **Save link**. Search by title or URL, open a link in a new tab, or edit and delete saved links. [Desktop preview](docs/screenshots/bookmarks.png) · [Mobile preview](docs/screenshots/mobile-bookmarks.png) |
| Mobile layout | Switch columns using their names and counts. The timer shrinks while you work in Planner, Notes, Reminders and Bookmarks. |

**What syncs?** With Firebase enabled, your board, time blocks, journal entries, notes, reminders and bookmarks sync in real time across devices. A block scheduled for 9 AM stays at 9 AM local time when you travel. Bookmarks include the full URL, so avoid saving links containing private access tokens. The timer runs independently of tasks and stays in the current tab, even through a refresh. Each interval starts when you choose. Theme, duration, and sound preferences stay on the device.

**When do alerts appear?** Reminders appear inside TomaTidy while it’s open. A suspended tab can delay an alert, and browser or device settings can silence it. Check **Reminders → Missed** when you return.

## Settings

Select the tomato or your profile initial to open **Settings**. Choose **Sign out** beside your account details, then **Confirm sign out**. **Cancel** or **Esc** returns to Settings without signing you out.

**Delete account** is available to signed-in users at the bottom of Settings. Finish pending saves and close TomaTidy in other tabs and on other devices. Verify the displayed account with Google, type **DELETE**, then choose **Delete permanently**. Keep the tab open until the landing page confirms deletion. Your Google account, device preferences and separate Local mode workspace stay intact. [Desktop confirmation](docs/screenshots/delete-account.png) · [Mobile confirmation](docs/screenshots/mobile-delete-account.png)

Deletion runs in batches from the browser. It removes the cloud workspace, including archives and board snapshots, before deleting the Firebase sign-in record. An interruption can leave a partially deleted workspace. Reopen Settings and verify again to retry. Completed batches cannot be undone. A retry also deletes any new work. If you can’t sign in or finish deletion, use the contact in the [Privacy Policy](public/privacy.html).

| Control | How it works |
| --- | --- |
| Appearance | Choose **System** to follow the device theme, or select **Light** or **Dark**. The header theme button also switches between light and dark immediately. |
| Accent | Preview **Tomato** (default), **Amber**, **Forest**, **Ocean**, or **Violet**. Select the eyedropper to pick a custom colour. TomaTidy adjusts the shade for readability in light and dark themes. |
| Pomodoro timer | Set **Focus**, **Short break**, and **Long break** independently from 1 to 99 minutes. A running or paused interval keeps its original duration. |
| Focus sessions before a long break | Choose 1–99 sessions per cycle (default 4). A change takes effect when the next cycle starts. Only completed focus sessions count. |
| Sounds | Turn **Timer chime** and **Reminder sound** on or off separately. |

Choose **Save settings** to keep your preferences in this browser. **Cancel**, **Close**, and **Esc** discard changes made in the panel.

## Screenshots

In this sample workspace, open **Map the photo walk** to find Saturday’s route and a reminder to check the bridge opening hours. The header shows the local time (10:10 AM), while the tomato shows the time left in the focus session (18:25).

### Desktop

[Planner & Journal](docs/screenshots/planner.png) · [Planner & Journal on mobile](docs/screenshots/mobile-planner.png)

[Light board](docs/screenshots/board-light.png) · [Dark board](docs/screenshots/board-dark.png) · [Notes](docs/screenshots/notes.png) · [Today’s reminders](docs/screenshots/reminders.png) · [Dismissed reminders](docs/screenshots/dismissed.png)

| Settings in light mode | Settings in dark mode |
| :---: | :---: |
| ![Light Settings panel with a sample profile and interval lengths in minutes](docs/screenshots/settings-light.png) | ![Dark Settings panel with separate timer and reminder sound switches](docs/screenshots/settings-dark.png) |

### Mobile

| Board | Notes | Reminders | Settings |
| :---: | :---: | :---: | :---: |
| ![In Progress column with a note and reminder on Map the photo walk](docs/screenshots/mobile-board.png) | ![Saturday photo walk route linked to the task](docs/screenshots/mobile-notes.png) | ![Today’s reminders with linked tasks and snooze controls](docs/screenshots/mobile-reminders.png) | ![Full-screen settings with Cancel and Save settings at the bottom](docs/screenshots/mobile-settings.png) |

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
2. Review the [Firestore rules](firestore.rules) and deploy them to your dedicated project with the Firebase CLI. This replaces the project’s current Firestore rules. For existing deployments, update the rules before publishing the app so Firestore accepts labels, checklists, board snapshots, bookmarks, time blocks and journal entries.

   ```sh
   firebase login
   firebase deploy --only firestore:rules --project YOUR_PROJECT_ID
   ```

3. In **Authentication → Settings → Authorized domains**, add your deployment hostname and the local hostname you use (`127.0.0.1` or `localhost`). If you restrict the Firebase browser key by [website](https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys), include the matching development origin and port, the deployed site, and the Firebase sign-in domain.
4. Copy [`.env.example`](.env.example) to `.env.local` and fill in the matching fields from your Firebase web app configuration.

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
users/{uid}/notes/{noteId}
users/{uid}/reminders/{reminderId}
users/{uid}/bookmarks/{bookmarkId}
```

In cloud mode, wait for writes to finish before closing the tab. The app keeps active Firestore data in memory and has no durable offline queue. If a note fails to save, keep the editor open and select **Retry**.

### Local App Check setup

The hosted TomaTidy project enforces App Check for Authentication and Cloud Firestore. Skip this section for browser-only local mode.

1. Set `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` in `.env.local` to your registered public site key ID and restart `npm run dev`.
2. Open the app at your chosen development address. The development build uses Firebase’s [debug provider](https://firebase.google.com/docs/app-check/web/debug-provider) on `localhost` and `127.0.0.1`. Copy the private debug token from the browser console directly into **Firebase → App Check → Apps → ⋮ → Manage debug tokens** for your web app.
3. Reload and sign in. If you switch browser profiles or change between `http://localhost:5174` and `http://127.0.0.1:5174`, check the new origin’s browser key restrictions and debug token. A 403 from App Check can interrupt sign-in before the account chooser opens.

Keep debug tokens out of Git, Vite variables, screenshots, and deployment settings. Keep the production reCAPTCHA key restricted to your deployed hostname.

## Checks

See the [product plan](docs/PRODUCT_PLAN.md) for architecture and data storage, and the [feature specification](docs/FEATURE_SPEC.md) for workflows and acceptance checks.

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

### Refresh the screenshots

With Chromium installed, run `node scripts/screenshots.mjs` from the repository root. Set `CHROME_CHANNEL=chrome` to use installed Chrome. The script starts a temporary server on `127.0.0.1:5189`, renders a fictional profile and photo walk in isolated browser sessions, and replaces the PNGs in [docs/screenshots](docs/screenshots). It does not connect to Firebase. To rebuild the social preview separately, run `node scripts/og-image.mjs`.

## Deploying to GitHub Pages

Set **Settings → Pages → Source** to **GitHub Actions**. Add the four Firebase variables above and `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` as Actions repository variables. Deploy the Firestore rules separately.

Before deploying, review the operator, contact details and data practices in both public documents. After deployment, verify `terms.html` and `privacy.html` under the site URL and use those public URLs in the [Google OAuth branding settings](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification).

For [Firebase App Check](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider), register a score-based reCAPTCHA Enterprise web key for your Pages hostname in Firebase. Use its public key ID for `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY`. Verify traffic in App Check metrics before enabling enforcement.

If you deploy at another URL, update the absolute social preview URLs in [index.html](index.html) to point to your site and its [preview image](public/og-image.png).

Every push to `main` triggers the [Pages workflow](.github/workflows/pages.yml). It runs the unit tests, checks the Firebase configuration, builds the app, and publishes `dist/` after a successful build. TomaTidy uses relative assets and hash routes under `/TomaTidy/`.

To redeploy after changing a repository variable, open [Publish TomaTidy to Pages](https://github.com/Apoorv404/TomaTidy/actions/workflows/pages.yml), select **Run workflow**, and choose `main`.

## License

Copyright © 2026 Apoorv Jadhav. All rights reserved. See [LICENSE](LICENSE) for reuse terms.
