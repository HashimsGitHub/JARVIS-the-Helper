# JARVIS the Helper

JARVIS the Helper is a mobile-first household organizer and installable Progressive Web App (PWA).
Use it to keep groceries, appointments, tasks and medicines together, with a Home screen that
summarizes what needs attention today.

**[Open the live demo](https://jarvis-the-helper.hashim-hilal-0eb.workers.dev/)**

> This repository is also a learning template. To deploy your own copy, follow
> [Developer Notes](Developer_Notes.md). The live demo belongs to this project; do not use it to
> store sensitive information.

<img src="public/home-helper-QR_code.svg" alt="QR code for the JARVIS the Helper live demo" width="180">

## What it can do

### Home

See today's groceries that are still to buy (including overdue items), appointments in time order,
tasks due today or overdue, and medicines that are expired or expiring within 30 days. Each summary
opens its feature. Empty summaries show a helpful message, and "today" is based on the device's local
date.

<img src="docs/app-images/home.png" alt="Home screen showing the daily household summary" width="270">

### Grocery list

Save an item, quantity and date needed. Mark items as bought and clear bought items when you are
finished.

<img src="docs/app-images/grocery.png" alt="Grocery list with items to buy and a bought item" width="270">

### Calendar and appointments

Browse a monthly calendar, see which days have appointments, and select a day to view or add plans.
Appointments can include a title, date, time, location and notes.

<img src="docs/app-images/calendar.png" alt="Monthly calendar showing appointments for the selected day" width="270">

### Tasks

Keep a list of jobs, optionally add due dates and mark tasks as done.

<img src="docs/app-images/tasks.png" alt="Task list with due dates" width="270">

### Medicine cabinet

Record a medicine's name, quantity, expiry date and notes. Items are ordered by expiry date and have
both text and colour status labels: **Expired**, **Expires within 30 days** or **OK**.

<img src="docs/app-images/medicine.png" alt="Medicine cabinet with expiry status labels" width="270">

## Live video wallpaper

The app has a looping video wallpaper behind its screens, with controls to pause or play it and
turn the sound on or off. It starts muted and respects your device's reduced-motion preference.
If the video cannot load, the app shows a still background image instead. The video is not cached
for offline use.

<a href="public/Background_Video.mp4"><img src="docs/app-images/background-video.png" alt="A frame from the video wallpaper showing a person and cat overlooking the sea" width="270"></a>

[Open or download the wallpaper video](public/Background_Video.mp4), or
[try it in the live app](https://jarvis-the-helper.hashim-hilal-0eb.workers.dev/).

## Accounts and privacy

Create an account with a username and four-digit PIN; no email address or phone number is needed.
New usernames must be 3–10 letters, numbers or underscores and are unique regardless of letter case.
Existing accounts with longer usernames can still log in. A forgotten PIN cannot be recovered.

PINs are not stored as text. The server stores an HMAC-SHA-256 hash with a per-user salt and the
`PIN_PEPPER` secret. Five wrong PINs lock an account for 15 minutes. Repeated login and registration
attempts from one network are also rate-limited. Each account's household data is scoped to its
signed-in user. A four-digit PIN offers limited protection: do not store information that would be
harmful if someone guessed it.

## Install on a phone

- **Android:** Open the app in Chrome, then choose **Install app** or **Add to Home screen** from the
  browser menu.
- **iPhone:** Open the app in Safari, tap **Share**, then **Add to Home Screen**.

The app shell and background image are available offline, and the app explains when the network is
unavailable. Household data and changes still require a network connection; API responses are never
cached.

The screenshots were captured from the live app using a demo account and fictional example data.

## Build your own

Start with [Developer Notes](Developer_Notes.md) for the student setup guide, local development,
deployment, testing, security details and instructions for adding, disabling or removing features.
The [Copilot instructions](.github/copilot-instructions.md) summarize the architecture and project
conventions.
