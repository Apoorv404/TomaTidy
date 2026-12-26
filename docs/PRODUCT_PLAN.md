# TomaTidy

[Live application](https://apoorvjadhav.is-a.dev/TomaTidy/) · [Local application](http://127.0.0.1:5174/) · [Setup and deployment](DEVELOPMENT.md)

Guests can use a temporary board and timer without an account. No guest tasks or timer state are stored or synced. The full hosted workspace uses Google sign-in, Cloud Firestore, and Firebase App Check. The local development build also supports browser-only storage. Enabling cloud mode leaves local records in their original browser profile.

[Light logo](../public/TomaTidy-light.svg) · [Dark logo](../public/TomaTidy-dark.svg)

## Workspace overview

Each person has one private workspace with one board and three fixed columns, To Do, In Progress and Done. Shared boards and collaboration are deferred. Open on a Kanban board with a tomato-shaped Pomodoro timer centered above the columns. Sign in to use the same board, planner, daily journal, notes, reminders and bookmarks on multiple devices. The standalone timer has no task link and runs independently in each browser. Reminders appear in the app, with a list of missed items on return. The backend never receives timer state, session history, or focus statistics.

Combine a modern, professional layout with a calm, focused feel. Support both light and dark modes.

See the [feature specification](FEATURE_SPEC.md) for workflows, shortcuts and acceptance checks.

## Deployment

| Component | Technology | Responsibility |
| --- | --- | --- |
| Frontend | React, TypeScript, Vite and GitHub Pages | Serve the five workspace tabs, timer, tour, Settings and public legal pages. |
| Sign-in | Firebase Authentication with Google sign-in | Let the provider handle credentials. Register the GitHub Pages hostname as an authorized domain. |
| Data | Cloud Firestore | Sync workspace records through the web SDK. Load board snapshots on demand. |
| Access | Firestore Security Rules | Deny by default. Match the signed-in user's ID to the workspace path and validate permitted fields. |
| App verification | Firebase App Check with reCAPTCHA Enterprise | Enforce verified requests for Authentication and Cloud Firestore. Use the [debug provider for local testing](DEVELOPMENT.md#local-app-check-setup). |

The [Pages workflow](../.github/workflows/pages.yml) tests, builds, and publishes the static site on pushes to main or manual runs. Vite uses relative assets and the app uses hash routes so each workspace tab can be bookmarked and refreshed on GitHub Pages. The [deployment guide](DEVELOPMENT.md#deploying-to-github-pages) covers the five public build variables.

**Where backend logic runs.** Keep the Firestore rules in version control alongside the React source. Deploy the rules to Firebase separately from the static site. Firebase Authentication handles sign-in and Firestore evaluates the rules on each browser request. The browser handles timers, in-app reminders and verified account deletion. There is no separate application server or scheduled notification service.

**Availability and usage.** The browser connects to Firestore directly. Monitor reads, writes, storage, and App Check metrics as usage grows. Keep the tab open while cloud writes are pending. Keep the editor open while retrying failed note or journal saves.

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

In local mode, the browser stores the workspace and history together under `tomatidy.local.v1` for the current origin. In cloud mode, [workspace collections](../src/firestore.ts) use the account paths above. The browser keeps active cloud data in memory. The [quick tour](screenshots/quick-tour.png) uses separate in-memory tasks, labels and history in either mode.

| Stored in | Data |
| --- | --- |
| App code | Column names and order |
| Account workspace or local workspace | Cards, checklists, labels, notes, reminders, bookmarks, time blocks and journal entries |
| Board history | Dated snapshots and their card copies, stored with the workspace |
| Current tab | Timer state and progress through the current break cycle |
| Browser preferences | Theme, accent, timer durations, cycle length, sounds and shortcut preferences |
| Browser preferences per account | Whether the welcome tour has already been offered |
| Device clock | Current time, date and regional formatting |

The optional checklist lives on the task document. Each item has an ID, text and a completion flag. The card derives progress from these items. Existing tasks without a checklist need no migration.

The workspace stores each label’s name and colour once. A task can reference up to five unique IDs in its optional `labelIds` field. Archived cards and snapshots resolve those IDs against the current labels. Deleting a label hides it everywhere without rewriting tasks or saved history. Saving edits to a task drops obsolete IDs. Labels sync across devices and are included in account deletion. Search and filter choices last only for the current visit.

Clear board saves a snapshot and archives the active cards in one Firestore transaction or one local storage write. History loads snapshots on demand. Restoring a snapshot brings back only unchanged archived cards, keeping their original IDs and links. Notes and reminders stay independent of snapshots.

The timer recovers its interval and completed session count from the current tab’s session storage on refresh. It uses a target end time so it can catch up after a background tab resumes. An already loaded timer continues without a network connection.

## Starting layout

The header groups Board, Planner & Journal, Notes, Reminders and Bookmarks beside the TomaTidy logo. The local clock shows the time and date beside the [keyboard shortcut guide](screenshots/shortcuts.png), theme and profile controls. Narrow screens keep the digital display and omit the analog dial.

The landing page and workspace footers link to the public Terms of Service and Privacy Policy. Both pages are static and load independently of Firebase. A single **Support TomaTidy** button opens the [platform chooser](screenshots/support.png) on both the landing page and the workspace.

The tomato and profile initial both open [Settings](../README.md#settings). The account section contains Sign out for signed-in users. Settings also includes theme and accent choices, interval and cycle lengths, sounds, tour replay and signed-in account deletion. [Desktop settings](screenshots/settings-dark.png) · [Mobile settings](screenshots/mobile-settings.png)

Use one rounded board container for the toolbar and the three Kanban columns. Keep the tomato centered above the container.

Each card has a labeled priority flag at the bottom right. On desktop, drag the card or its six-dot handle to reorder it or change columns. On mobile, tap the arrows at the top right to choose a column and position. Priority stays with the card.

Center the tomato between the navigation and the board. Keep the time inside the fruit, with the mode above it and the controls at its lower sides. Show completed focus sessions below the tomato. Each cycle defaults to four sessions and can be adjusted in Settings. Show the same layout in both themes.

![Board in light mode](screenshots/board-light.png)

![Board in dark mode](screenshots/board-dark.png)

Use clear typography, comfortable spacing, subtle borders and one strong accent for the main action. Pair color with text or icons for priority and status. Start with the device theme and offer Light, Dark and System. Let users preview an accent colour in Settings and adapt it for readability in both themes. On phones, show one column at a time with quick switches and a Move menu.

Before adding new types of synced data, decide what stays on the device and update the storage plan and access rules for anything that syncs.

## Release checks

| Milestone | How to check it |
| --- | --- |
| 1. Configure sign-in and access rules, then publish the static app | Verify refresh on each tab and both themes. Test signed-out denial, account switching, and data isolation between two accounts. |
| 2. Check the board | Save a labelled card with a checklist. Filter the board, clear it and restore the snapshot. Verify the card and checklist on a second device. |
| 3. Add local focus sessions | Start a timer on a laptop and a different one on a phone. Verify controls work independently, including offline, and no timer action triggers a backend write. |
| 4. Add searchable notes | Autosave a note while focusing. Open it from its linked task on another device. |
| 5. Add one-time reminders | Snooze on one device and dismiss on another. Verify the saved state and missed reminders after reopening. |
| 6. Check the daily plan | Schedule a task, add a reminder, copy the agenda into the journal and edit the original task. Verify the journal copy stays unchanged. |
| 7. Check bookmarks and shortcuts | Save and edit a link. Find it by title or address after a refresh. Check the keyboard guide and disable shortcuts. |
| 8. Guide new users | Try the [quick tour](FEATURE_SPEC.md#quick-tour) on desktop and mobile. Confirm that practice changes stay separate from saved work and that Settings can replay the tour. |
| 9. Verify account removal | Use a disposable emulator workspace to check deletion of archived cards, snapshots and all other collections. Test retry after interruption and confirm the second account stays intact. |

## Hosting references

- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- [Vite deployment guide](https://vite.dev/guide/static-deploy.html#github-pages)
- [Firestore service model](https://firebase.google.com/docs/firestore/standard-edition) and [free quotas](https://firebase.google.com/docs/firestore/quotas)
- [Firebase Google sign-in](https://firebase.google.com/docs/auth/web/google-signin) and [security rules](https://firebase.google.com/docs/firestore/security/rules-conditions)
- [Deploying Firestore rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Firebase App Check for web](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider)
