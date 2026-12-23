# TomaTidy

[Live application](https://apoorv404.github.io/TomaTidy/) · [Local application](http://127.0.0.1:5174/) · [Source and setup](../README.md)

The hosted app uses Google sign-in, Cloud Firestore, and Firebase App Check. The local development build also supports browser-only storage. Enabling cloud mode leaves local records in their original browser profile.

[Light logo](../public/TomaTidy-light.svg) · [Dark logo](../public/TomaTidy-dark.svg)

## Agreed direction

Each person has one private workspace with one board and three fixed columns, To Do, In Progress and Done. Shared boards and collaboration are deferred. Open on a Kanban board with a tomato-shaped Pomodoro timer centered above the columns. Sign in to use the same board data, notes, reminders and bookmarks on multiple devices. The standalone timer has no task link and runs independently in each browser. Reminders appear in the app, with a list of missed items on return. The backend never receives timer state, session history, or focus statistics.

Combine a modern, professional layout with a calm, focused feel. Support both light and dark modes.

See the [feature plan](FEATURE_SPEC.md) for current workflows, outstanding refinements, and acceptance checks.

## Deployment

| Component | Technology | Responsibility |
| --- | --- | --- |
| Frontend | React, TypeScript, Vite and GitHub Pages | Build a static site, including the board, timer, Notes, Reminders and settings. |
| Sign-in | Firebase Authentication with Google sign-in | Let the provider handle credentials. Register the GitHub Pages hostname as an authorized domain. |
| Data | Cloud Firestore | Store the private board, notes, reminders and bookmarks. Synchronize changes through the web SDK. |
| Access | Firestore Security Rules | Deny by default. Match the signed-in user's ID to the workspace path and validate permitted fields. |
| App verification | Firebase App Check with reCAPTCHA Enterprise | Enforce verified requests for Authentication and Cloud Firestore. Use the [debug provider for local testing](../README.md#local-app-check-setup). |

The [Pages workflow](../.github/workflows/pages.yml) tests, builds, and publishes the static site on pushes to main or manual runs. Vite uses relative assets and the app uses hash routes so refreshing Notes or Reminders works on GitHub Pages. The [deployment guide](../README.md#deploying-to-github-pages) covers the five public build variables.

**Where backend logic runs.** Keep the Firestore rules in version control alongside the React source. Deploy the rules to Firebase separately from the static site. Firebase Authentication handles sign-in and Firestore evaluates the rules on each browser request. No custom API server is required for the initial features. Future trusted jobs such as sending scheduled reminders could run on Cloud Functions for Firebase.

**Availability and usage.** The browser connects to Firestore directly. Monitor reads, writes, storage, and App Check metrics as usage grows. Keep the tab open while cloud writes are pending. Failed notes can be retried while their editor is open.

## Private workspaces

Each Google account gets its own workspace. Sharing the site URL opens the recipient’s workspace. Shared boards and collaboration would require a separate permissions design.

Use the Firebase user ID in each data path. Store cards under the single board. Its three column names and order are fixed in the app. Apply explicit rules to every collection and subcollection.

- `users/{uid}/boards/main/tasks/{taskId}`
- `users/{uid}/labels/{labelId}`
- `users/{uid}/boards/main/history/{snapshotId}` and its `tasks/{taskId}` copies
- `users/{uid}/notes/{noteId}`
- `users/{uid}/journal/{YYYY-MM-DD}`
- `users/{uid}/blocks/{blockId}`
- `users/{uid}/reminders/{reminderId}`
- `users/{uid}/bookmarks/{bookmarkId}`

On sign-out or account switch, stop listeners and clear workspace data, drafts and local timer state from the page and session storage. Test that two users can each create and edit their own records, and that direct attempts to read or change another user's records fail.

Account deletion uses the current owner’s permissions and recent Google verification. The browser removes up to 50 documents at a time, deleting each snapshot’s cards before the snapshot. It checks all workspace collections again before removing the Firebase Authentication user. There is no cross-device lock or atomic transaction spanning Firestore and Authentication. Close other sessions first. Add every new synced collection to the deletion flow and emulator checks.

## Data boundaries

| Data | Where it lives |
| --- | --- |
| Column names and order | Fixed in the app |
| Cards, checklists, order, priorities, descriptions, deadlines and status | Cloud Firestore in cloud mode |
| Dated board snapshots and their card copies | Private to the account in Firestore or saved with the board in local mode |
| Notes and optional links to cards | Server database, shared across devices |
| Dated journal entries and time blocks | Private to the account in Firestore or saved with the workspace in local mode |
| Reminders, due times, snoozes and dismissals | Server database, shared across devices |
| Bookmark URLs, titles and creation dates | Private to the account in Firestore or saved with the workspace in local mode |
| Countdown, paused duration and break cycle | Current browser tab only |
| Theme, accent colour, timer durations, focus sessions before a long break, and sound switches | Local browser preferences |
| Current time and date | Device clock and regional settings |
| Focus history and Pomodoro totals | Omitted from the first version |

The optional checklist lives on the task document. Each item has an ID, text and a completion flag. The card derives progress from these items. Existing tasks without a checklist need no migration.

The workspace stores each label’s name and colour once. A task can reference up to five unique IDs in its optional `labelIds` field. Archived cards and snapshots resolve those IDs against the current labels. Deleting a label hides it everywhere without rewriting tasks or saved history. Saving edits to a task drops obsolete IDs. Labels sync across devices and are included in account deletion. Search and filter choices last only for the current visit.

Clear board saves a snapshot and archives the active cards in one Firestore transaction or one local storage write. History loads snapshots on demand. Restoring a snapshot brings back only unchanged archived cards, keeping their original IDs and links. Notes and reminders stay independent of snapshots.

The timer recovers its interval and break count from the current tab’s session storage on refresh. It uses a target end time so it can catch up after a background tab resumes. An already loaded timer continues without a network connection.

## Starting layout

The header groups Board, Notes, Reminders and Bookmarks beside the TomaTidy logo. The local clock shows the time and date beside the theme and profile controls. Narrow screens keep the digital display and omit the analog dial.

The landing page and workspace footers link to the public Terms of Service and Privacy Policy. Both pages are static and load independently of Firebase.

The tomato and profile initial both open [Settings](../README.md#settings). The account section contains Sign out for signed-in users. The remaining sections group theme choices, interval lengths, and sound switches. [Desktop settings](screenshots/settings-dark.png) · [Mobile settings](screenshots/mobile-settings.png)

Use one rounded board container for the toolbar and the three Kanban columns. Keep the tomato centered above the container.

Each card has a labeled priority flag at the bottom right. On desktop, drag the card or its six-dot handle to reorder it or change columns. On mobile, tap the arrows at the top right to choose a column and position. Priority stays with the card.

Center the tomato between the navigation and the board. Keep the time inside the fruit, with the mode above it and the controls at its lower sides. Show completed focus sessions below the tomato. Each cycle defaults to four sessions and can be adjusted in Settings. Show the same layout in both themes.

![Board in light mode](screenshots/board-light.png)

![Board in dark mode](screenshots/board-dark.png)

Use clear typography, comfortable spacing, subtle borders and one strong accent for the main action. Pair color with text or icons for priority and status. Start with the device theme and offer Light, Dark and System. Let users preview an accent colour in Settings and adapt it for readability in both themes. On phones, show one column at a time with quick switches and a Move menu.

The [feature plan](FEATURE_SPEC.md) describes the daily workflow, reminders, timer behavior and checks for each feature.

## Future roadmap

These additions are planned for future releases. See the [feature backlog](FEATURE_SPEC.md#future-features) for details and open questions.

- **Quick tour update for new features** — Update the tour last, after all planned features are complete.

Before adding new types of synced data, decide what stays on the device and update the storage plan and access rules for anything that syncs.

## Release checks

| Milestone | How to check it |
| --- | --- |
| 1. Configure sign-in and access rules, then publish the static app | Verify refresh on each tab and both themes. Test signed-out denial, account switching, and data isolation between two accounts. |
| 2. Build the board | Add, edit, move, reorder and archive cards. Verify saved changes on a second device. |
| 3. Add local focus sessions | Start a timer on a laptop and a different one on a phone. Verify controls work independently, including offline, and no timer action triggers a backend write. |
| 4. Add searchable notes | Autosave a note while focusing. Open it from its linked task on another device. |
| 5. Add one-time reminders | Snooze on one device and dismiss on another. Verify the saved state and missed reminders after reopening. |

## Hosting references

- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- [Vite deployment guide](https://vite.dev/guide/static-deploy.html#github-pages)
- [Firestore service model](https://firebase.google.com/docs/firestore/standard-edition) and [free quotas](https://firebase.google.com/docs/firestore/quotas)
- [Firebase Google sign-in](https://firebase.google.com/docs/auth/web/google-signin) and [security rules](https://firebase.google.com/docs/firestore/security/rules-conditions)
- [Deploying Firestore rules](https://firebase.google.com/docs/firestore/security/get-started) and [Cloud Functions for Firebase](https://firebase.google.com/docs/functions)
- [Firebase App Check for web](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider)
