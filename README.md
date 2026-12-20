# Daily Planner: setup guide

Follow these steps in order. The same checklist is in the app under Settings, where you can tick each step off.

## What's in the app

- Today: salah clock, week strip, quick-add bar, top three priorities, tasks, research pipeline (applications, articles, grants, abstracts), time-block ribbon, salah log, focus timer, habits and evening review.
- Deen: next-prayer countdown, verse and hadith of the day, a name of Allah each day, lecture series, prayer times with a 7-day chart, tasbih, qibla and Islamic dates.
- Explore: NASA picture of the day, Wikipedia, spaceflight news, Hacker News, a daily action anime and a daily book.
- Settings: setup guide, day and night look, sync, prayer location, reciter, book topics and backup.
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

Without sync, each device keeps its own data. To sync your phone and computer, use a free Firebase project. Menu names can shift a little over time.

1. Go to https://console.firebase.google.com and create a project (for example "my-planner"). You can turn off Google Analytics.
2. On the project home page, click the web icon (`</>`) to add a web app. Give it a name and click Register. Copy the values in the `firebaseConfig` block.
3. In GitHub, open `config.js`, click the pencil icon, paste the values between the braces like this, and commit:

   ```js
   window.FIREBASE_CONFIG = {
     apiKey: "AIza...",
     authDomain: "my-planner.firebaseapp.com",
     projectId: "my-planner",
     storageBucket: "my-planner.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abc123"
   };
   ```

   These values are meant to be public. The rules in step 6 protect your data.
4. In Firebase, open Build, then Authentication, and click "Get started". Under "Sign-in method", turn on Google and Email/Password.
5. In Authentication, open Settings, then "Authorized domains", and add `abdulghaniyu.github.io`.
6. Open Build, then Firestore Database, and click "Create database". Pick a location near you and start in production mode. Open the Rules tab, replace everything with this, and click Publish:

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

7. Open the app, go to Settings and sign in. Do the same on your other devices with the same account.

On an iPhone home-screen app, Google sign-in sometimes fails to open. If that happens, use the email and password option.

## Step 7. Connect Google Calendar

This comes next. We'll set it up together.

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
