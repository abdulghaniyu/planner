# Daily Planner: setup guide

Follow these steps in order.

## What's in the app

- Today: salah clock, week strip, quick-add bar, top three priorities, tasks, research pipeline (applications, articles, grants, abstracts), time-block ribbon, salah log, focus timer, habits and evening review.
- Deen: next-prayer countdown, verse and hadith of the day, a name of Allah each day, lecture series, prayer times with a 7-day chart, tasbih, qibla and Islamic dates.
- Explore: newest PubMed papers and preprints on digital health in cancer, oncology care, cancer disparities, global oncology and global health; calls for abstracts and papers and funding links you can track; free books from Open Library with U-M Library links for books that are not free.
- Deen: in-app YouTube player with Afa Muktada and Tamale scholars (Dagbani), Mufti Menk, the Yasir Qadhi Seerah, and any video, playlist or channel you add.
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

The planner shows your Google Calendar events on the Today timeline. It's read-only: it never changes your calendar.

### 7a. Turn on the Google Calendar API (once)

1. Open https://console.cloud.google.com/apis/library/calendar-json.googleapis.com?project=my-planner-de60e
2. Check that the account at the top right owns your Firebase project and that the project is "My planner".
3. Click Enable.

### 7b. Connect

- If you're not signed in yet: in the app, go to Settings, then Sync between devices, and tap "Sign in with Google". Google asks to sync your planner and to see your calendar in the same step, and your calendar connects automatically.
- If you're already signed in: go to Settings, then Google Calendar, and tap "Connect calendar". Pick the same Google account you sync with.

Google may show "Google hasn't verified this app". That's expected for your own app. Click Advanced, then the link to continue, and allow calendar access.

Good to know:

- Google's calendar access lasts about an hour. After that, the Today page shows "Refresh calendar", and one tap reconnects.
- If you sync with email and password instead of Google, "Connect calendar" links a Google account to your sign-in and connects its calendar.
- If your Google Auth platform Audience page says "Testing", add your account under Test users first. If it says "In production", nothing is needed.

### 7c. A calendar from a different account (optional)

The automatic connection uses the account you sync with. To show a different account's calendar, such as your U-M account while you sync with Gmail, you need your own client ID:

1. In Google Cloud, open the menu, then "Google Auth platform", then "Clients", and click "Create client".
2. Choose "Web application", name it "Planner", and under "Authorised JavaScript origins" add `https://abdulghaniyu.github.io`. Click Create and copy the Client ID.
3. In the app, open Settings, then Google Calendar, then "Use a different Google account", paste the Client ID, and tap "Use another account".

If your U-M account shows "Access blocked" or a 403 error, the university is blocking outside apps. Use the export buttons below for your U-M calendar instead.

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
- Research and preprints: PubMed, through NCBI E-utilities.
- News: GDELT DOC 2.0 API (US immigration and student news, Ghana news) and the Federal Register API (USCIS and ICE notices).
- Assistant: Groq API (openai/gpt-oss-120b, falls back to gpt-oss-20b).
- Books: Open Library. Library search: U-M Library Catalog.
- Videos: YouTube (privacy-enhanced embeds).
- Lecture series: the YouTube buttons open a YouTube search for that episode.

If one of these services goes offline, only that card stops loading. Your planner data is unaffected.

## Daily updates and reminders

- Explore searches PubMed once a day (and again every few hours while the app is open) for new papers, preprints, calls for papers and abstracts, and meeting reports. New items go to the top with a New badge. Items stay until you remove them with the x button; removed items do not come back. Starred items move to Saved.
- Settings > Reminders and notifications: turn on, then tap Allow notifications. Choose time blocks (with an early warning), prayer-tagged tasks, prayer times and research deadlines. Tap Test to check.
- Reminders show while the planner is open. On iPhone, notifications need the app opened from the Home Screen (iOS 16.4 or later). A web app cannot schedule alerts for when it is closed, so use "Add next 7 days and deadlines to my calendar"; the calendar file carries alarms that ring even when the planner is closed.

## Federal funding search removed

The daily Grants.gov search was removed because most US federal fellowships need citizenship or a green card. If you already added the workflow, delete it: open .github/workflows/funding.yml in the repo, open the file's menu, choose Delete file, and commit. You can also delete funding.json.

## Review

The Review tab (bar chart icon) summarizes any week, month or year: tasks and top priorities done, prayers on time and in jamaah, focused and planned time by category, habits kept with best streaks, a mood calendar or year in pixels, research added, submitted, accepted and due, and the good things from your evening reviews. Numbers are compared with the same days of the previous period. Each period has three reflection questions that save and sync, and Copy summary gives a text version to share. A reminder can prompt you on Sunday evenings, the last day of each month and December 31.

## Ask (AI assistant)

Tap the sparkle button at the bottom right, or Ask in the menu. It answers questions about your planner (tasks, time blocks, prayers, habits, moods, notes, research, reviews, Explore saves) and evidence questions using PubMed, your Explore feeds and, if you allow it, Groq's web search. Answers cite their sources, and it is told to say when nothing supports an answer. Tell it to add tasks, time blocks, research deadlines or habits, or to mark a task done, and it does it in the planner; each change has an Undo button.

Setup: create a free key at https://console.groq.com/keys, then paste it in Settings > AI assistant. The key and chat history are encrypted on each device and are never synced or exported, so add the key on each device you use. It never sees your sign-in, email, calendar token or the key. When you ask, the needed planner details are sent over an encrypted connection to Groq (free tier: about 100 questions a day).
