# JARVIS the Helper

Keep everyday household jobs in one place. JARVIS the Helper is a mobile-friendly app for groceries,
appointments, tasks and medicines, with a Home screen that brings the important things together.

**[Open the live app](https://jarvis-the-helper.hashim-hilal-0eb.workers.dev/)**

<img src="public/home-helper-QR_code.svg" alt="QR code for JARVIS the Helper" width="180">

## Features

### Your day at a glance

Home shows groceries still needed today or overdue, today's appointments, due and overdue tasks, and
medicines that have expired or are expiring soon. Tap a summary to open its feature.

<img src="docs/app-images/home.png" alt="Home screen showing the daily household summary" width="270">

### Grocery list

Add items, quantities and dates needed. Tick off purchases and clear bought items when you are done.

<img src="docs/app-images/grocery.png" alt="Grocery list with items to buy and a bought item" width="270">

### Calendar and appointments

See appointments on a monthly calendar, tap a day to view its plans, and save times, locations and notes.

<img src="docs/app-images/calendar.png" alt="Monthly calendar showing appointments for the selected day" width="270">

### Tasks

Keep track of jobs with optional due dates, and mark them complete as you go.

<img src="docs/app-images/tasks.png" alt="Task list with due dates" width="270">

### Medicine cabinet

Record quantities, expiry dates and notes. Medicines are ordered by expiry date and labelled expired,
expiring within 30 days, or OK.

<img src="docs/app-images/medicine.png" alt="Medicine cabinet with expiry status labels" width="270">

## A greeting for the time of day

The Home greeting changes based on your device's time, with morning, afternoon and evening icons.
It shows your username in larger type on a second line in a transparent header, matching the Grocery, Calendar, Tasks and Medicine
screens. White titles and dark translucent top buttons remain readable over the video.
Today's date is centered below the greeting in white text over the video, without scrolling.
The background video remains visible behind the Home summary cards.

## Use it on your phone

Open the [live app](https://jarvis-the-helper.hashim-hilal-0eb.workers.dev/) and create an account with a
username and four-digit PIN. A forgotten PIN cannot be recovered, so keep it somewhere safe.
New usernames must be 3 to 10 letters, numbers or underscores. Existing longer usernames still work
when logging in.

A small pop-up above the bottom buttons offers to install the app:

- **Android:** Tap **Install** in the pop-up. You can also open the Chrome menu and choose
  **Install app** or **Add to Home screen**.
- **iPhone:** In Safari, tap **Share**, then **Add to Home Screen**, as the pop-up explains.

The pop-up never appears in the installed app, and tapping **×** stops it appearing again in that
browser (unless its site data is cleared). An iPhone does not tell Safari that the app was
installed, so tap **×** there if it is still showing.

The screenshots show fictional example data. A four-digit PIN provides limited protection, so do not
store information that would be harmful if someone guessed it.

## Developer notes

The background uses [Background_Video.mp4](public/Background_Video.mp4), fitted to the phone-width
screen without stretching (the edges may be cropped). It loops silently until the sound button is
tapped, and has a pause button. Reduced-motion preferences disable autoplay. The original background
image remains the loading, unavailable-video and offline fallback; the MP4 is not stored in the
offline cache, avoiding a large download during installation.

Before this change, Git checkpoint `checkpoint-before-video-2026-12-30` was created at `612ed56`.
To restore the previous application files without deleting the original MP4, run:

```sh
git restore --source checkpoint-before-video-2026-12-30 -- public/index.html public/styles.css public/app.js tests/ui.spec.js README.md
```

See [Developer Notes](Developer_Notes.md) for setup, deployment, testing, architecture and feature
development, including how to add, disable or remove a feature.