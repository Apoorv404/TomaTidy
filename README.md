# TomaTidy

TomaTidy opens on one personal Kanban board. The standalone Pomodoro timer stays above the board, notes and reminders. It never writes to a task or sends a session to the server.

## Run locally

Use Node 22.20 or newer and npm. From the repository directory run

```sh
npm ci
npm run dev
```

Open [TomaTidy on this computer](http://127.0.0.1:5174/). The port is fixed so relaunches use the same browser storage. In Windows PowerShell you can use `npm.cmd` if script execution is restricted.

With all four Firebase variables empty, the app starts in **Local mode**. Its single workspace is saved in this browser profile on this origin. Anyone using that profile can access it. Clearing site data removes it. Other devices and browser profiles have independent data. Changing to Firebase mode leaves local records in place and does not upload them.

- Click the tomato or the profile button for durations, sounds and the appearance setting. The active interval and four-block break cycle use session storage in this tab. The app waits for a click to start each interval.
- Add tasks with Enter. Drag to reorder, or activate the six-dot handle to move a card using the keyboard or on a phone. Click the flag to change priority.
- Notes save after a short pause. A note can link to one task. A conflict offers the choice to keep both versions.
- Reminders alert inside the open app. Review missed reminders on return. A suspended tab may delay alerts until it resumes. Device settings and browser autoplay rules can prevent sound.
- Choose the archive button next to search to restore archived records. Permanent deletion requires confirmation.

## Optional Firebase setup

1. Create a Firebase project, register a web app, enable the [Google sign-in provider](https://firebase.google.com/docs/auth/web/google-signin) and create a default Cloud Firestore database.
2. From this directory use the Firebase CLI to sign in and deploy the included [Firestore rules](firestore.rules) to a dedicated project. Review any existing rules first. Deploying replaces the project's current rules.

   ```sh
   firebase login
   firebase deploy --only firestore:rules --project YOUR_PROJECT_ID
   ```

3. Authorize the hostname for sign-in (for example `127.0.0.1` for local testing or `apoorv404.github.io` for Pages). Copy `.env.example` to `.env.local` and set the four matching Firebase web app values. Restart Vite. A partial configuration blocks startup to prevent accidental writes in the wrong mode.
4. Use two test accounts to verify sign-in, refresh and sign-out before using real data. Device preferences stay local. Google sign-in is enabled for all eligible accounts, with each user's data restricted by UID.

Only public web app configuration belongs in Vite variables. Never add admin credentials or service account keys. The [security rules](https://firebase.google.com/docs/firestore/security/get-started) restrict writes and reads to the user's own tasks, notes and reminders. The client uses real-time listeners on these collections.

```text
users/{uid}/boards/main/tasks/{taskId}
users/{uid}/notes/{noteId}
users/{uid}/reminders/{reminderId}
```

The app keeps active Firestore data in memory. Wait for writes to finish before closing the tab. The editor keeps a failed draft while open and offers Retry. There is no durable offline queue in cloud mode.

## Checks

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser tests run on an isolated local port with Firebase disabled. To use an installed Google Chrome instead of Playwright's Chromium, set the environment variable `CHROME_CHANNEL` to `chrome`. To test an existing local build, set `TEST_URL` to its base URL.

With Java 21 and the Firebase CLI available, run the database tests against the local emulator. They use a demo project and intentionally exercise denied reads and writes.

```sh
firebase emulators:exec --only firestore --project demo-tomatidy "npm run test:rules"
```

## Deploying to GitHub Pages

Every push to `main` triggers the [Pages workflow](.github/workflows/pages.yml). It runs the unit tests, checks the Firebase web configuration, and builds the app. Only a successful build is deployed to [TomaTidy](https://apoorv404.github.io/TomaTidy/).

To redeploy without a code change, open [Publish TomaTidy to Pages](https://github.com/Apoorv404/TomaTidy/actions/workflows/pages.yml), select **Run workflow**, and choose `main`. This is useful after changing a Firebase repository variable.

Set the Pages source to **GitHub Actions** and configure the four variables from `.env.example` as Actions repository variables. Vite uses relative assets and hash routes under `/TomaTidy/`. Deploy Firestore rules separately as described above.
