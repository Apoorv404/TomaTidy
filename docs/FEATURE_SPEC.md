# TomaTidy · Feature specification

This specification covers TomaTidy’s current workflows and remaining release checks. The [product plan](PRODUCT_PLAN.md) covers hosting and data storage. The [screenshot gallery](../README.md#screenshots) uses a fictional workspace.

## Confirmed requirements

- Choose **Continue as guest** on the [landing page](screenshots/landing.png) to use the [guest board and timer](screenshots/guest-board.png) only. Lock Planner & Journal, Notes, Reminders and Bookmarks. Omit history, task links and account settings. Refreshing or leaving resets all guest work.
- Each signed-in person has one private board with three fixed columns, To Do, In Progress and Done. Sharing, assignment to other people and collaboration are future possibilities.
- The root page opens the Kanban board. A standalone Pomodoro timer stays visible across all five tabs. Tasks and timer sessions run independently.
- Reminders appear in the app, with a missed reminders list on return.
- Signed-in workspaces sync cards, labels, archives, time blocks, journal entries, notes, reminders and bookmarks across devices. Board snapshots load on demand. The timer runs locally. No timer state, session logs or focus statistics go to the backend.
- The interface should feel calm and professional in both light and dark modes.

## A day in the app

Capture “Prepare Friday’s demo” with just a title. Give it a Friday deadline and a Thursday rehearsal reminder. In Planner, reserve an hour for the rehearsal. Start a focus session, open Notes to jot down questions and save the slide deck link in Bookmarks. When the timer ends, decide whether the demo needs more work. Mark the card Done when the work is finished.

The distinction between a deadline and a reminder matters here. Friday is when the work is due. Thursday is when the user wants to be interrupted.

## 1. Workspace and navigation

| Moment | Workspace behavior |
| --- | --- |
| Before sign-in | Read the Terms of Service and Privacy Policy from the footer. Each document opens in a new tab and also works without JavaScript. The workspace footer keeps the same links. |
| Support | Choose **Support TomaTidy** in either footer. Buy Me a Coffee and Buy Me a Chai open in separate tabs. Close the chooser with **Esc**, the close button or a click outside it. |
| First visit | Offer a skippable quick tour when a new, empty workspace loads. Keep the actual board empty until the user adds a task. |
| Return visit | The root URL opens Board. Refreshing a Planner, Notes, Reminders or Bookmarks link reopens that tab. Filters and scroll positions are preserved when switching tabs during a visit. |
| Check the time | The header shows the device’s local date and time on every workspace tab. The analog dial drops away on smaller screens. The clock keeps running when the Pomodoro is paused. |
| During focus | Keep the tomato centered below the navigation. Reduce its size on scroll and in Planner, Notes, Reminders and Bookmarks to leave room for work. Open timer details without leaving the current screen. |
| On a phone | Keep the countdown visible and open editors full-screen. Give every card a Move button for choosing its column and position. |
| Unsaved drafts | Ask before discarding a new task title, task edits or a reminder draft, including a custom snooze time. Request a browser warning on refresh or close while changes are unsaved. Keep a modified editor open during browser history navigation. |
| Sign out | Ask for confirmation every time and warn if changes are unsaved. Cancel returns to Settings. Confirming signs out and clears the previous account’s visible data, drafts and local timer. |
| Delete account | In signed-in Settings, show the account and data affected. Block deletion during unsaved changes. Verify with Google, then require typing DELETE and choosing Delete permanently. Keep the Google account and any Local mode workspace intact. Retry interrupted deletion only after fresh verification and confirmation. |

### Quick tour

The [12-step tour](screenshots/quick-tour.png) starts with a practice Pomodoro cycle. [Move a sample card](screenshots/mobile-quick-tour.png) or add one, open it to try labels and checklists, then filter the board. Try **Clear board → Save and clear** and restore cards from **History**. The practice timer, tasks, labels and snapshots are temporary.

The remaining steps introduce Planner & Journal, Notes, Reminders, Bookmarks, keyboard shortcuts and Settings, including custom accent colours and Pomodoro cycles.

Choose **Back** or **Next**, use the left and right arrow keys, or leave with **Skip tour** or **Esc**. At the end, choose **Explore workspace** or open a real To Do entry with **Create your first task**.

The browser remembers the welcome per account. Existing workspaces can start the tour from **Settings → Replay quick tour**. Replaying leaves the current focus session and workspace data intact.

### Settings and accessibility

Select the tomato or profile initial to open [Settings](screenshots/settings-light.png). Signed-in accounts show **Sign out** next to the profile. Local mode shows where data is stored.

- **Appearance** defaults to System. Select Light or Dark to override it. The header theme button switches immediately.
- **Accent** previews five presets and a custom colour picker. Save the choice in this browser. Every accent, including the default Tomato, applies to primary buttons, enabled switches, active tabs, workspace links, and selection indicators in both themes. Keep the Pomodoro **Start** button white with dark text. Preserve footer, priority, overdue, and completion colours.
- **Pomodoro timer** accepts 1–99 minutes each for Focus, Short break, and Long break. New durations apply to the next interval. **Focus sessions before a long break** accepts 1–99 sessions, defaults to 4, and applies to the next cycle.
- **Sounds** has separate switches for Timer chime and Reminder sound.
- **Save settings** stores preferences in this browser. Cancel, Close, and Escape discard panel edits. On [phones](screenshots/mobile-settings.png), the actions stay visible while the settings scroll.

Accessibility goals include keyboard access, visible focus, and non-color cues for priority and late tasks. The countdown should stay silent to screen readers between interval changes.

## 2. Kanban

### Board structure

Group the board title, History, Clear board, search, Due today, Filters, the task archive and all three columns inside one rounded container below the tomato. Give each column an equal width, a softly shaded background and its own rounded corners. Align the column headings and first cards. Let the board grow with the longest column.

Keep the three columns fixed in name and order. Show a card count in each column. On phones, switch between columns using the column names and counts. Omit board selection, board creation and column settings.

When a filter hides all tasks, show Clear filters. If the board is genuinely empty, show Add your first task. If loading fails, show Retry and keep the last visible board until the user signs out.

### Cards

| Field | What the user sees |
| --- | --- |
| Title | Required. Quick add accepts a title and Enter. Ignore blank titles. |
| Description | Optional. Open a card to edit longer context. |
| Labels | Choose up to five reusable labels per task. Each has a name of up to 32 characters and a preset or custom colour. Show the name alongside its colour on cards. |
| Checklist | Optional. Add up to 15 items of 200 characters each. Show a progress bar and a count such as “2 of 5 completed” on the card only when it has items. |
| Priority | Choose a labeled flag in the bottom-right corner of the card. Red for High, amber for Medium, blue for Low, or a gray outline for None (default). Changing priority preserves the card’s position. |
| Due date | Optional calendar date. Show Today, Tomorrow or the date. After that day ends locally, show **Overdue** and the date in red on open cards. |
| Links | Open related notes and reminders from the card. Show a small indicator only when links exist. |

### Daily actions

- **Capture.** Add a card directly in a column. Open details later for optional fields.
- **Touch controls.** Disable dragging for touch input and in the single-column layout. Swiping over a card or its Move button scrolls the page. Tapping the arrows opens the Move menu.
- **Track steps.** In [Task details](screenshots/checklist.png), enter a checklist item and press Enter or Add. Tick or untick items, edit text in place, or remove an item with ×. Save task includes a final typed item. Discarding edits restores the saved list. Checking every item leaves the card in its current column. Moving or archiving a card preserves the checklist.
- **Organize.** On desktop, drag a card by its body or six-dot grip to reorder it or change columns. Highlight the destination and show an insertion line, including for empty columns. Escape or a drop outside the board cancels the move. Update counts on drop and preserve priority. The grip also opens a keyboard-accessible Move menu. Save board order and priority across devices.
- **Label tasks.** Create a label in Task details or use the pencil to rename, recolour or delete one. Label changes apply immediately across the workspace, including archives and history. Save task keeps the selection on that card.
- **Find.** Combine title and description search with labels, priority, due date, checklist progress, active notes and pending reminders across columns. Match any selected label, any selected priority and all other selected conditions. Show removable filters, the hidden count and Clear filters.
- **Filter dates.** Due today uses the same date choice as Filters. Offer Overdue (open tasks only), Today, Tomorrow, This week (local Monday through Sunday) and No due date. A completed or incomplete checklist must have at least one item.
- **Finish.** Move to Done to complete a card. Moving it out reopens it. Offer to dismiss outstanding linked reminders when completing a card. Keep linked notes.
- **Clean up.** Archive a card with Undo. An Archive view supports restore. Archived cards disappear from normal search. Keep permanent removal behind a separate confirmation.
- [**Clear board.**](screenshots/clear-board.png) Show counts by column, the number hidden by filters and any pending linked reminders. After confirmation, save a dated copy of every active card and archive the originals in one operation. If saving fails, leave the board intact. Keep existing archives, linked notes and reminders. Pending reminders still fire.
- [**Board history.**](screenshots/board-history.png) List snapshots newest first. Preview the saved cards by column, including descriptions and checklists. Restore unchanged archived cards in their original columns alongside current work. Skip active, edited and permanently deleted cards. Deleting an original leaves its saved copies in History. Ask for confirmation before deleting a snapshot and keep the originals intact.

## 3. Pomodoro

Place the timer in its own centered area between navigation and the board. Use a round red tomato with a green stem, gentle shading and a white countdown in equally spaced digits. Show Timer when idle, Work during focus and Break for rest intervals. Keep the label above the fruit. Use green for work and pink for breaks in either theme. Place Start, Pause or Resume at the lower left and Reset at the lower right. On narrow screens, bring the controls together beneath the tomato. Keep the timer centered as it shrinks on scroll. Cards have no timer buttons, focus indicators or session totals. Moving or completing a card leaves the timer untouched. Timer actions never change a card.

| Action | Timer behavior |
| --- | --- |
| Start | Begin a focus session of the configured length (25 minutes by default). |
| Pause or resume | Freeze the remaining time, then continue from that point. |
| End early | Ask before discarding an active interval. Do not count a partial interval toward a long break. |
| Finish focus | Show a quiet banner and optional chime. Offer Start break or Focus again. Never mark a task Done automatically. |
| Take a break | Suggest a short break (default 5 minutes) or a long break (default 15 minutes) at the end of a cycle. Allow skipping. Wait for the user before starting another focus block. |
| Edit settings | Let users change all three durations and sound. Apply changes to the next interval. |
| Reload | Recover the interval in the same tab using session storage. If the end time passed, show the completion prompt once. |
| Lose connection | Keep counting locally. Recalculate from the end time when the tab becomes active again. |

Show progress below the tomato, for example “2 of 4 sessions completed”. Count only completed focus sessions. Keep the completed count visible through the long break or a skipped break. Reset it when the next focus cycle starts.

Each tab runs independently. The break count lasts for the current tab session. Closing the tab ends the local experience. No background service delivers Pomodoro alerts. A suspended device may show the completion prompt only when it wakes.

## 4. Notes

- **Capture.** Create a standalone note from Notes or a linked note from a task. Start typing immediately. Use the first nonempty line as the list title when the title field is blank.
- **Edit.** Start with plain text. Autosave after a short typing pause. Show Saving, Saved or Retry. Preserve unsaved text on a failed save while the editor remains open.
- **Find.** Pin frequently used notes. Sort the rest by last edit. Search titles and contents. Filter by active or archived task. Mark archived tasks with “(archived)” and keep them out of new link choices. The [selected note](screenshots/notes.png) follows the active accent in both themes, including Tomato.
- **Link.** A note can link to one card, and a card can have many notes. Open the card from the note or remove the link without losing either item.
- **Recover.** Offer Undo after archiving. Keep archived notes searchable from the archive. Deleting a card preserves its notes as standalone notes.
- **Concurrent edits.** If the same note changes on another device while a draft has unsaved edits, preserve the draft and offer to save a copy before loading the other version.

## 5. Reminders

Show an in-app alert when a reminder is due. Offer Snooze and Dismiss without taking the user away from the current screen. On return, show a single summary of missed reminders with a link to review them. Closed-app alerts are outside the first release. Pomodoro completion and reminder alerts have independent sound toggles.

### Set and manage

Create a standalone reminder with a title, date and time, or use Remind me from a card to prefill the title and link. Offer shortcuts for In 1 hour, Tomorrow at 9 AM and a custom time. Show the exact scheduled time before saving. Give reminders their own schedule so editing a task deadline leaves the alert untouched.

| View | Contents | Actions |
| --- | --- | --- |
| Missed | Undismissed items whose time has passed | Edit, snooze, dismiss or open the linked task |
| Today | Upcoming items due before the end of today | Edit, snooze, dismiss or open the linked task |
| Upcoming | Later reminders sorted by time | Edit, snooze, dismiss or open the linked task |
| [Dismissed](screenshots/dismissed.png) | Previously acknowledged items | Reschedule or confirm deletion directly from the row. Linked tasks stay intact. |

Select a reminder title to edit it or delete it. Snooze offers 10 minutes, 1 hour or a custom future time. Dismissal acknowledges the reminder and leaves a linked task unchanged. Show times in the device’s current time zone. A one-time reminder follows the same instant when the user travels.

### Links and changes

| Event | Result |
| --- | --- |
| A card is renamed | Linked items show the current card name. Keep any custom reminder title. |
| A card is archived | Keep linked notes and reminders accessible. Warn if reminders are still pending. |
| A card is permanently removed | Show how many items are linked. Preserve notes and ask whether to keep or remove upcoming reminders. |
| A reminder changes or is deleted on a second device | Update the list and alerts. Preserve any open draft for copying and block outdated saves, snoozes and deletions. Check the stored version again at save time. |
| The connection drops during an edit | Mark the edit as pending until the server confirms it. Offer retry on failure. |

## 6. Bookmarks

- **Save.** Paste an HTTP or HTTPS address into **Add link**. A bare domain defaults to HTTPS. Accept an optional title of up to 200 characters. Reject duplicate URLs, embedded credentials and addresses longer than 4,096 characters after normalization.
- **Find and reopen.** Show the newest links first. Use the hostname when the title is blank. Search titles and addresses. Open links in a separate tab and keep the timer running. Saving and listing bookmarks never fetches the destination.
- **Manage.** Edit the title or address in place. Warn if another tab has changed the saved version. Ask for confirmation before deletion. Clearing the board leaves bookmarks intact.

## 7. Planner & Journal

Select a date to view its [agenda and journal](screenshots/planner.png) together. On [mobile](screenshots/mobile-planner.png), tap the calendar icon to pick a date or choose **Journal** to jump to the entry. Calendar dots mark days with agenda items or a journal entry. Opening Planner starts on the current local date. The open journal stays on the selected date across midnight.

- **Agenda.** Show time blocks and undismissed reminders in chronological order, with unarchived tasks due that day listed below. Checking a task moves it to Done. Unchecking it returns it to To Do. Scheduling time never changes a deadline or triggers an alert.
- **Time blocks.** Choose a board task or enter a standalone title. Store start and end in local minutes on a single date. Midnight is the end of the day. Warn about overlaps. Show the current task title or a deleted-task placeholder if the card is removed.
- **Journal.** Autosave one plain-text entry per calendar day. Insert a copy of the agenda at any time. Subsequent edits to tasks and blocks leave the copied text intact. Keep drafts on save failure and let the writer compare conflicting versions before choosing one.

## 8. Keyboard shortcuts

Press **?** or select the keyboard icon in the header to see the [shortcut guide](screenshots/shortcuts.png). They start enabled and can be switched off on this device. The header button remains available when shortcuts are off.

| Where | Keys |
| --- | --- |
| Workspace | **1** Board, **2** Planner & Journal, **3** Notes, **4** Reminders, **5** Bookmarks. **Space** activates the primary timer action unless a button or disclosure has focus. **,** opens Settings. |
| Current tab | **N** starts a task, time block, note, reminder or bookmark. **/** focuses the visible search field on Board, Notes or Bookmarks. |
| Board | **F** opens Filters, **D** toggles Due today and **H** opens Board history. |
| Planner & Journal | **←** and **→** change the day, **D** returns to today and **J** focuses the journal. |

Shortcuts pause in text fields, selection controls, dialogs and the quick tour, and while dragging cards. **Esc** leaves a text field, clears a search first or cancels quick task entry. Existing save and conflict checks still apply when switching days or creating a note.

## 9. Scope

| Status | Scope |
| --- | --- |
| Available | Guest board and timer, private sign-in, local mode, Kanban, Pomodoro cycles, Planner & Journal, Notes, Reminders, Bookmarks and verified account deletion |
| Available refinements | Task labels and filters, checklists, Clear board and History, archive search, note pinning, draft warnings, custom accents, keyboard shortcuts and a replayable tour |
| Future consideration | Shared boards, roles, assignments, comments, attachments, formatted notes and calendar integrations |

## 10. Acceptance checks

These are verification scenarios. The [automated checks](DEVELOPMENT.md#checks) cover part of each workflow.

1. **Privacy.** Create a private note and a reminder as one user. Switch accounts in the same browser. Confirm the previous content, pending alerts and timer context are gone. Verify the second account cannot read or modify the first account’s records directly.
2. **Board.** Add a title-only task, reorder it, then move it with the keyboard. Verify the saved order on another device. Archive and restore the card without losing its description.
3. **Focus.** Run different intervals on a laptop and phone. Move a card to Done and verify both timers continue. Pause one, switch tabs within the app, refresh and resume. Confirm the other timer is unaffected, no card changes with timer controls and server records contain no timer information.
4. **Notes.** Write a note during focus, relaunch the app, then find it by searching for a word in its body. Simulate a failed save and verify that the text is still available to retry.
5. **Reminders.** Set a Thursday alert for a Friday deadline. Move the deadline to Monday. Verify the alert still belongs to Thursday. Close the app before the alert and reopen it afterward. Verify it appears once in Missed. Snooze on one device and dismiss on the other.
6. **Accessibility.** Complete the main flow in both themes using only a keyboard. On a narrow phone screen, confirm that a long task name leaves the timer and pause button visible.
7. **Clock and settings.** Pause a Pomodoro across midnight. Confirm the date changes while the countdown stays paused. Change theme and sounds, cancel, and reopen Settings. Save changes and verify they persist after a refresh.
8. **Bookmarks.** Save a link with a query and fragment. Reopen it after a refresh, search by title and domain, then edit and delete it on a second device. Verify another account cannot read the link.
9. **Keyboard shortcuts.** Press **2**, then **J**. Type shortcut keys in the journal and confirm the text stays in the entry. Press **Esc**, then **?**. Disable shortcuts, reload and verify the keyboard button still opens the guide.
10. **Quick tour.** Start a focus session, switch to another tab and replay the tour from Settings. Change a practice checklist, filter the cards, clear the board and restore the snapshot. Finish the tour and confirm the original tab, timer and workspace are intact.
