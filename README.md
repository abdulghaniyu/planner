# Daily Planner

Your own planner app, built around the five daily prayers. It has four sections:

- Today: a salah clock that shows your prayer windows on a 24-hour dial, a smart quick-add bar, top three priorities, "Day by salah" (tasks grouped between the prayers), time blocks with prayer times drawn in, salah logging (on time, jamaah, late, missed), focus timer, habits with streaks, and an evening review.
- Deen: live countdown to the next prayer, verse of the day (Arabic, Sahih International, audio), hadith of the day, a name of Allah each day, two lecture series (Mufti Menk's Stories of the Prophets and Dr. Yasir Qadhi's Seerah), prayer times with a 7-day salah chart, a tasbih counter, a qibla compass, and days until Ramadan, the Eids and other Islamic dates.
- Explore: NASA's astronomy picture of the day, Wikipedia's featured article, "On this day" and most-read pages, spaceflight news, top Hacker News stories, a daily action anime, a daily book, and your saved list.
- Settings: sync, prayer location and method, reciter, book topics, an optional NASA key, and backup.

Quick add understands plain sentences:

- `read paper after Asr` adds a task to the Asr window.
- `call mom before Maghrib` adds it to the window before Maghrib.
- `Stata analysis 2pm-4pm` adds a time block.
- `submit abstract tomorrow !` adds a priority for tomorrow.
- Press `/` on a computer to jump to the quick-add bar.

The app is plain HTML, CSS and JavaScript. No build step and no server of your own.

## Updating from an earlier version

Your data is stored in your browser (and in Firebase if you set up sync), not in these files, so updating doesn't touch it.

1. Open your `planner` repository on GitHub, click "Add file", then "Upload files".
2. Drag in `index.html`, `app.js`, `sw.js`, `manifest.webmanifest` and `README.md`. GitHub replaces the old files with the same names.
3. Don't upload `config.js` again if you already added your Firebase settings to it.
4. Click "Commit changes". After a minute or two, reload the app. If you still see the old version, close the app fully and open it again.

## 1. Put it online with GitHub Pages (about 5 minutes)

1. Sign in to GitHub and create a new repository named `planner`. Make it Public (GitHub Pages is free for public repositories).
2. In the new repository, choose "Add file", then "Upload files".
3. Drag in everything from this folder: `index.html`, `app.js`, `config.js`, `sw.js`, `manifest.webmanifest`, `.nojekyll`, `README.md`, and the four .png icon files. Then click "Commit changes".
4. Open the repository's Settings, then Pages. Under "Build and deployment", set Source to "Deploy from a branch", choose the `main` branch and the `/ (root)` folder, and click Save.
5. After a minute or two, your app is at `https://abdulghaniyu.github.io/planner/`.

Your data is never in the repository. The repository holds only the app's code.

## 2. Install it on your devices

- iPhone: open the link in Safari, tap Share, then "Add to Home Screen".
- Android: open the link in Chrome, tap the three-dot menu, then "Add to Home screen" or "Install app".
- Windows or Mac: open the link in Chrome or Edge and click the install icon at the right end of the address bar.

Once it's installed, it opens in its own window and keeps working offline. The daily content needs internet, but anything you've already loaded that day stays available.

## 3. Turn on sync (optional, free)

Without sync, each device saves its own data. To sync your phone and computer, use a free Firebase project (Google). Menu names can shift a little over time.

1. Go to https://console.firebase.google.com and create a project (for example "my-planner"). You can turn off Google Analytics.
2. On the project home page, click the web icon (`</>`) to add a web app. Give it a name and click Register. Firebase shows a `firebaseConfig` block. Copy the values.
3. In GitHub, open `config.js`, click the pencil icon to edit it, and paste the values between the braces, like this:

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

   Commit the change. These values are designed to be public. The security rules in step 6 are what protect your data.
4. In Firebase, open Build, then Authentication, and click "Get started". Under "Sign-in method", enable Google and Email/Password.
5. Still in Authentication, open Settings, then "Authorized domains", and add `abdulghaniyu.github.io`.
6. Open Build, then Firestore Database, and click "Create database". Pick a location near you and start in production mode. Then open the Rules tab, replace everything with the rules below, and click Publish:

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

7. Open your app, go to Settings, and sign in with Google or with an email and password. Do the same on your other devices with the same account. Your data then syncs between them.

On an iPhone home-screen app, Google sign-in can fail to open. If that happens, use the email and password option instead.

## 4. Move your data from the Claude version

1. Open the Claude planner and tap "Copy my data" (the last card on the Today page).
2. Open your new app, go to Settings, paste into "Move data from the Claude planner", and tap "Import pasted data".

## Backups

Settings has "Download backup" (saves a .json file) and "Restore from file". Keep a copy now and then, especially if you don't turn on sync.

## Where the content comes from

- Prayer times and Hijri date: AlAdhan API (api.aladhan.com). The default is Ann Arbor, MI with the ISNA method. Change both in Settings.
- Quran text, Sahih International translation and recitations: Al-Quran Cloud (api.alquran.cloud).
- Hadith: fawazahmed0 Hadith API (cdn.jsdelivr.net/gh/fawazahmed0/hadith-api). It covers Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasa'i, Ibn Majah, Malik, Nawawi's 40 and 40 Qudsi. Hadith graded weak or fabricated are skipped.
- Qibla, names of Allah and Islamic dates: AlAdhan API.
- Astronomy picture: NASA APOD (api.nasa.gov) with the shared DEMO_KEY, or your own free key from Settings.
- Featured article, most read and on this day: Wikipedia's feed API.
- Spaceflight news: Spaceflight News API (api.spaceflightnewsapi.net).
- Tech: Hacker News API (hacker-news.firebaseio.com).
- Lecture series: the YouTube buttons open a YouTube search for that episode. The other buttons go to the series page or the podcast.
- Anime: Jikan (api.jikan.moe), an unofficial MyAnimeList API.
- Books: Open Library (openlibrary.org).

All of these are free services that need no account or key. If one changes or goes offline, only that card stops loading. Your planner data is unaffected.

## Changing things

- Habits: Today page, "Edit habits".
- Time-block kinds and colors: the `CATS` list near the top of `app.js`.
- Lecture series: the `SERIES` list in `app.js`.
- Book topics: the `SUBJECTS` list in `app.js` uses Open Library subject names.
