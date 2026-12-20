# Daily Planner: setup guide

Follow these steps in order.

## What's in the app

- Today: salah clock, week strip, quick-add bar, top three priorities, tasks, research pipeline (applications, articles, grants, abstracts), time-block ribbon, salah log, focus timer, habits and evening review.
- Deen: next-prayer countdown, verse and hadith of the day, a name of Allah each day, lecture series, prayer times with a 7-day chart, tasbih, qibla and Islamic dates.
- Explore: NASA picture of the day, Wikipedia, spaceflight news, Hacker News, a daily action anime and a daily book.
- Settings: day and night look, sync, Google Calendar, prayer location, reciter, book topics and backup.
- Day and night: on Auto, the whole app turns dark at Maghrib and light at sunrise. The button at the right end of the menu bar switches between Auto, Night and Day.

## Step 1. Upload the files to GitHub

If you already have the `planner` repository, skip to "Updating" at the end.

1. Unzip `Daily-Planner.zip` on your computer.
2. Sign in at github.com. Open the "+" menu at the top right and choose "New repository".
3. Name it `planner` and choose Public. Leave README, .gitignore and license off, and keep the default hash algorithm (SHA-1). Click "Create repository".
4. Click "uploading an existing file".
5. Open the unzipped `daily-planner` folder, select everything inside it (Ctrl+A on Windows, Cmd+A on Mac) and drag it onto the page. Every file goes at the top level. There are no folders.
6. Click "Commit changes".

## Step 2. Turn on GitHub Pages

1. In the repository, open Settings, then Pages in the sidebar.
2. Under "Build and deployment", set Source to "Deploy from a branch".
3. Choose the `main` branch and the `/(root)` folder, then click Save.
4. After a minute or two, your app is at `https://abdulghaniyu.github.io/planner/`.

## Step 3. Install it on your phone and computer

- iPhone: open the link in Safari, tap Share, then "Add to Home Screen".
- Android: open the link in Chrome, tap the three-dot menu, then "Add to Home screen".
- Computer: open the link in Chrome or Edge and click the install icon at the right end of the address bar.

## Step 4. Check your prayer location

In the app, open Settings, then Prayer times. The default is Ann Arbor, MI with the ISNA method. Change it if needed and tap "Save prayer settings".

## Step 5. Move your data from the Claude planner

1. Open the Claude planner and tap "Copy my data" (the last card on its Today page).
2. In your new app, open Settings, paste into "Move data from the Claude planner" and tap "Import pasted data".

## Step 6. Turn on sync (optional, free)

Without sync, each device keeps its own data. Sync uses a free Firebase project. These steps match the Firebase console as of December 2026.

### 6a. Create the project and register the app

1. Go to https://console.firebase.google.com and create a project (for example "my-planner"). You can turn off Google Analytics.
2. On the project overview page, click the Web icon (`</>`). If you already added an app, click "Add app" instead.
3. On "Add Firebase to your web app":
   - Ignore the purple "register a web app with an AI coding agent" box.
   - App nickname: `planner`.
   - Leave "Also set up Firebase Hosting" unticked. Your app is hosted on GitHub Pages.
   - Click "Register app".
4. Section 2, "Add Firebase SDK", shows a code box with `const firebaseConfig = { ... }`. You don't need to install anything. Copy only the lines between the braces (apiKey through appId), then click the button at the bottom to go back to the console.

### 6b. Paste the settings into config.js on GitHub

1. In your `planner` repository, click `config.js`, then the pencil icon to edit it.
2. Replace the commented-out lines with the lines you copied, so the file looks like this:

   ```js
   window.FIREBASE_CONFIG = {
     apiKey: "AIza...",
     authDomain: "my-planner.firebaseapp.com",
     projectId: "my-planner",
     storageBucket: "my-planner.firebasestorage.app",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abc123"
   };
   ```

3. Click "Commit changes". These values are meant to be public. The database rules in 6e protect your data.

### 6c. Turn on sign-in

1. In the Firebase console's left panel, go to Security, then Authentication, and click "Get started" if you see it.
2. Open the "Sign-in method" tab. Click Google, turn it on, pick your email as the support email if asked, and click Save.
3. Click "Add new provider", choose Email/Password, turn it on and click Save.

### 6d. Allow your GitHub site

1. Still in Authentication, open the Settings tab, then "Authorized domains".
2. Click "Add domain", type `abdulghaniyu.github.io` and click Add.

### 6e. Create the database

1. In the left panel, go to Databases & Storage, then Firestore, and click "Create database".
2. If asked for an edition, choose Standard. Pick a location in the United States.
3. Choose Production mode and click Create.
4. Open the Rules tab, replace everything with this, and click Publish:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{uid}/{document=**} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
     }
   }
   ```

### 6f. Sign in on each device

Open the app, go to Settings, and under "Sync between devices" sign in with Google or with an email and password. Do the same on your phone and computer with the same account. On an iPhone home-screen app, if Google sign-in doesn't open, use email and password.

## Step 7. Connect Google Calendar

The planner reads your Google Calendar (U-M or personal) and shows events on the Today timeline. It's read-only: it never changes your calendar. You do this setup once, in Google Cloud, inside the same project Firebase created.

### 7a. Open your project in Google Cloud

1. Go to https://console.cloud.google.com and sign in with the Google account that owns your Firebase project.
2. In the project picker at the top, choose "My planner" (project ID `my-planner-de60e`).

### 7b. Turn on the Google Calendar API

1. Open this link: https://console.cloud.google.com/apis/library/calendar-json.googleapis.com?project=my-planner-de60e
   (Or open the menu, then "APIs & Services", then "Library", and search "Google Calendar API" in the Library's own search box.)
2. Check that the account at the top right is the one that owns your Firebase project, and that the project shown is "My planner".
3. Click Enable.

### 7c. Check the Google sign-in screen

1. Open the menu, then "Google Auth platform". If you see "Google Auth platform not configured yet", click "Get Started", enter an app name and your email, choose External under Audience, agree to the policy, and click Create.
2. If Branding is already filled in (Firebase usually does this when you turn on Google sign-in), leave it as it is and don't click Save.
3. Open "Audience":
   - If it says "Publishing status: In production", change nothing. Any Google account can connect, and you'll click past an "unverified app" warning the first time.
   - If it says "Testing", click "Add users" under Test users, add your Gmail and `abdulg@umich.edu`, and click Save. In Testing, Google asks you to approve again every 7 days.

### 7d. Create the client ID

1. Open "Google Auth platform", then "Clients", and click "Create Client".
2. Set Application type to "Web application" and give it a name, such as "Planner".
3. Under "Authorized JavaScript origins", click "Add URI" and enter `https://abdulghaniyu.github.io` (no slash or path at the end).
4. Click Create, then copy the Client ID. It ends in `.apps.googleusercontent.com`.

### 7e. Connect in the app

1. Open the app, go to Settings, then the Google Calendar card, and paste the Client ID.
2. Tap "Connect calendar". Choose your account. You'll see a "Google hasn't verified this app" warning, because it's your own unverified app. Click Advanced, then the link to continue, and allow calendar access.
3. Your events now appear on the Today timeline with a "Calendar" tag. All-day events show as chips above the agenda.

Good to know:

- Google sign-in lasts about an hour. After that, the Today page shows "Refresh calendar". One tap reconnects.
- If your app is in Testing, Google asks you to approve again every 7 days.
- If your U-M account shows "Access blocked" or a 403 error, the university is blocking outside apps. Use your personal Gmail instead, or use the export buttons below.
- "Use another account" in Settings switches between your U-M and personal calendars.

### Export to any calendar

These work without any setup, including with your U-M calendar:

- Time blocks card: "Export day to calendar" saves that day's blocks as a .ics file.
- Research pipeline card: "Export deadlines to calendar" saves upcoming deadlines as all-day events.

On a phone, opening the file offers to add the events to your calendar. On a computer, in Google Calendar open Settings, then "Import & export", then Import, and choose the file.

## Updating to a new version

Your data lives in your browser (and in Firebase if you set up sync), not in these files, so updating doesn't touch it.

1. Open your `planner` repository, click "Add file", then "Upload files".
2. Drag in every file from the new zip except `config.js`, so your Firebase settings stay. GitHub replaces files with the same names.
3. Click "Commit changes". After a minute or two, close the app fully and open it again.

If you uploaded an earlier version with an `icons` folder, you can delete that folder. The icons now sit at the top level.

## Quick-add examples

- `read paper after Asr` adds a task tagged After Asr.
- `Stata analysis 2pm-4pm` adds a time block.
- `submit abstract tomorrow !` adds a priority for tomorrow.
- On a computer, press `/` to jump to the quick-add bar.

## Backups

Settings has "Download backup" (a .json file) and "Restore from file". Download one now and then, especially if you don't turn on sync.

## Where the content comes from

- Prayer times, Hijri dates, qibla and names of Allah: AlAdhan API.
- Quran text, Sahih International translation and recitations: Al-Quran Cloud.
- Hadith: fawazahmed0 Hadith API. Hadith graded weak or fabricated are skipped.
- Astronomy picture: NASA APOD (shared DEMO_KEY, or your own free key in Settings).
- Featured article, most read and on this day: Wikipedia.
- Spaceflight news: Spaceflight News API. Tech: Hacker News API.
- Anime: Jikan (MyAnimeList data). Books: Open Library.
- Lecture series: the YouTube buttons open a YouTube search for that episode.

If one of these services goes offline, only that card stops loading. Your planner data is unaffected.
