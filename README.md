<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/TomaTidy-dark.svg">
    <img src="public/TomaTidy-light.svg" width="270" alt="TomaTidy">
  </picture>
</h1>

<p align="center">
  <strong>Plan your day. Find your focus.</strong><br>
  A personal Kanban board, Pomodoro timer and daily planner with a journal, notes, reminders and bookmarks.
</p>

<p align="center">
  <strong><a href="https://apoorvjadhav.is-a.dev/TomaTidy/">Open TomaTidy</a></strong>
  &nbsp;·&nbsp; <a href="#features">Features</a>
  &nbsp;·&nbsp; <a href="#settings">Settings</a>
  &nbsp;·&nbsp; <a href="#screenshots">Screenshots</a>
  &nbsp;·&nbsp; <a href="#support-tomatidy">Support TomaTidy</a>
</p>

Choose **Continue as guest** to try the board and Pomodoro timer. Guest work stays in memory and disappears on refresh, tab close or exit. Sign in with Google for a private workspace, saving, sync and all five tabs. Guest tasks do not transfer to your account.

Read the [Terms of Service](https://apoorvjadhav.is-a.dev/TomaTidy/terms.html) and [Privacy Policy](https://apoorvjadhav.is-a.dev/TomaTidy/privacy.html) from the footer. Both pages work without signing in or enabling JavaScript.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/board-dark.png">
  <img src="docs/screenshots/board-light.png" alt="A Pomodoro timer with 18 minutes left above a three-column Kanban board for a Saturday photo walk">
</picture>

## Features

**New here?** Open **Settings → Replay quick tour** to try a focus session, edit a sample checklist and restore a practice board. All practice changes disappear when you exit. New, empty workspaces get the same [12-step tour](docs/screenshots/quick-tour.png) on first use.

| Tab | What you can do |
| --- | --- |
| **1 · Board** | Add tasks to **To Do**, **In Progress** or **Done**. Drag to move and reorder on desktop. Tap the arrows on mobile or open the six-dot menu with the keyboard. Set a priority and deadline, see overdue work and archive finished cards. |
| **2 · Planner & Journal** | Pick a date to see reminders and tasks due. Use **Add block** to reserve time for a task or a standalone activity. **Insert agenda** copies the plan into the day’s autosaved journal. On mobile, tap the calendar icon to change dates. |
| **3 · Notes** | Pin notes, search their contents and filter by an active or archived task. Notes autosave. If another device changes a note while you write, you can save a copy. |
| **4 · Reminders** | Schedule an alert independently of a task’s due date. Snooze for 10 minutes, an hour or until a custom time. Open **Dismissed** to reschedule or delete an alert. If another device changes a reminder, copy your draft before reopening it. |
| **5 · Bookmarks** | Paste a web address into **Add link**, optionally add a title and press **Enter**. Search by title or URL, edit saved links or open them in a new tab. |

### Working with tasks

- **Checklists and labels.** Open [Task details](docs/screenshots/checklist.png) to add up to 15 checklist items. Use **New label** to create a label and select up to five per task. **Save task** updates [progress on the card](docs/screenshots/checklist-card.png). Completing the checklist leaves the card in its current column. [Label edits](docs/screenshots/task-labels.png) apply across the workspace, including archives and history.
- **Search and filters.** Search titles and descriptions, toggle **Due today** or combine [Filters](docs/screenshots/task-filters.png) for labels, priorities, dates, checklist progress, linked notes and pending reminders. [Remove individual filters](docs/screenshots/filtered-board.png) or choose **Clear filters**.
- **Clear board and History.** Choose [Clear board](docs/screenshots/clear-board.png) to review all active cards, including hidden ones. **Save and clear** saves a snapshot and archives the cards together. If saving fails, the board stays intact. Linked notes and alerts stay active. [History](docs/screenshots/board-history.png) restores unchanged archived cards alongside newer work. It skips active, edited or deleted cards. Deleting a snapshot leaves your tasks alone.

### Focus and navigation

The Pomodoro timer runs independently of your tasks. Start a 25-minute session, then choose when to take a break. By default, short breaks last 5 minutes and the timer suggests a 15-minute break after every fourth session. The counter below the tomato tracks completed sessions. The header clock always shows your local date and time.

Press **?** or choose the keyboard icon to [view or disable shortcuts](docs/screenshots/shortcuts.png). Use **1–5** to switch tabs, **N** to create an item, **/** to search and **Space** to control the timer. On the board, **F** opens Filters and **H** opens History. Shortcuts pause while you type or use a dialog.

### What syncs?

When you sign in, tasks, labels, archives, board snapshots, time blocks, journal entries, notes, reminders and bookmarks belong to your account. A block scheduled for 9 AM stays at 9 AM local time when you travel. A reminder follows the same instant across time zones. Bookmarks store the full URL, so avoid links containing private access tokens.

The timer stays in the current tab, even through a refresh. Theme, accent, interval lengths, cycle length, sounds and shortcut preferences stay in this browser. Reminders appear inside TomaTidy while it’s open. A suspended tab can delay alerts. Check **Reminders → Missed** when you return.

## Settings

Select the tomato or your profile initial to open **Settings**. Choose **Sign out** beside your account details, then **Confirm sign out**. **Cancel** or **Esc** returns to Settings without signing you out.

**Delete account** is available to signed-in users at the bottom of Settings. Finish pending saves and close TomaTidy in other tabs and on other devices. Verify the displayed account with Google, type **DELETE**, then choose **Delete permanently**. Keep the tab open until the landing page confirms deletion. Your Google account, device preferences and separate Local mode workspace stay intact. [Desktop confirmation](docs/screenshots/delete-account.png) · [Mobile confirmation](docs/screenshots/mobile-delete-account.png)

Deletion runs in batches from the browser. It removes the cloud workspace, including archives and board snapshots, before deleting your TomaTidy sign-in record. An interruption can leave a partially deleted workspace. Reopen Settings and verify again to retry. Completed batches cannot be undone. A retry also deletes any new work. If you can’t sign in or finish deletion, use the contact in the [Privacy Policy](https://apoorvjadhav.is-a.dev/TomaTidy/privacy.html).

| Control | How it works |
| --- | --- |
| Appearance | Choose **System** to follow the device theme, or select **Light** or **Dark**. The header theme button also switches between light and dark immediately. |
| Accent | Preview **Tomato** (default), **Amber**, **Forest**, **Ocean**, or **Violet**. Select the eyedropper to pick a custom colour. TomaTidy adjusts the shade for readability in light and dark themes. |
| Pomodoro timer | Set **Focus**, **Short break**, and **Long break** independently from 1 to 99 minutes. A running or paused interval keeps its original duration. |
| Focus sessions before a long break | Choose 1–99 sessions per cycle (default 4). A change takes effect when the next cycle starts. Only completed focus sessions count. |
| Sounds | Turn **Timer chime** and **Reminder sound** on or off separately. |

Choose **Save settings** to keep your preferences in this browser. **Cancel**, **Close**, and **Esc** discard changes made in the panel.

## Screenshots

The guest board shows a fresh 25-minute session and locked tabs. The signed-in examples follow a fictional Saturday photo walk from a task to a time block, a route note and a reminder. The workspace clock shows 10:10 AM, with 18:25 left on the timer and two sessions completed.

| Workspace | Desktop | Mobile |
| --- | --- | --- |
| Welcome | [Sign-in options](docs/screenshots/landing.png) | [Sign-in options](docs/screenshots/mobile-landing.png) |
| Guest mode | [Temporary board and timer](docs/screenshots/guest-board.png) | [Temporary board and timer](docs/screenshots/mobile-guest-board.png) |
| Quick tour | [Practice checklist](docs/screenshots/quick-tour.png) | [Move a card](docs/screenshots/mobile-quick-tour.png) |
| Board | [Light](docs/screenshots/board-light.png) · [Dark](docs/screenshots/board-dark.png) · [Filtered](docs/screenshots/filtered-board.png) | [In Progress](docs/screenshots/mobile-board.png) |
| Planner & Journal | [Calendar and daily agenda](docs/screenshots/planner.png) | [Agenda and journal](docs/screenshots/mobile-planner.png) |
| Notes | [Pinned route note](docs/screenshots/notes.png) | [Note editor](docs/screenshots/mobile-notes.png) |
| Reminders | [Today](docs/screenshots/reminders.png) · [Dismissed](docs/screenshots/dismissed.png) | [Snooze and dismiss](docs/screenshots/mobile-reminders.png) |
| Bookmarks | [Saved links](docs/screenshots/bookmarks.png) | [Saved links](docs/screenshots/mobile-bookmarks.png) |
| Settings | [Tomato in light mode](docs/screenshots/settings-light.png) · [Violet in dark mode](docs/screenshots/settings-dark.png) | [Preferences](docs/screenshots/mobile-settings.png) |
| Support | [Platform chooser](docs/screenshots/support.png) | [Platform chooser](docs/screenshots/mobile-support.png) |

### Desktop

| Planner & Journal | Practice board |
| :---: | :---: |
| ![Time blocks, reminders and tasks beside the daily journal](docs/screenshots/planner.png) | ![Quick tour highlighting a sample task with checklist progress](docs/screenshots/quick-tour.png) |

### Mobile

| Board | Notes | Reminders | Bookmarks |
| :---: | :---: | :---: | :---: |
| ![In Progress with checklist progress and a linked reminder](docs/screenshots/mobile-board.png) | ![Saturday photo walk route linked to a task](docs/screenshots/mobile-notes.png) | ![Today’s alerts with snooze controls](docs/screenshots/mobile-reminders.png) | ![Saved route, photography and weather links](docs/screenshots/mobile-bookmarks.png) |

## Support TomaTidy

Built by [Apoorv Jadhav](https://github.com/Apoorv404). To leave a tip, select **Support TomaTidy** in the footer and choose **Buy Me a Coffee** or **Buy Me a Chai**. The platform opens in a new tab.

## License

Copyright © 2026 Apoorv Jadhav. All rights reserved. See [LICENSE](LICENSE) for reuse terms.
