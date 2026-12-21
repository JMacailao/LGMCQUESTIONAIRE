# LGMCQUESTIONAIRE


Patients fill in the intake form on their phones. Answers are saved in your Firebase (Firestore) database.
The admin signs in, sees new intakes live, completes the staff part (E, F, control no.) and prints on the original sheet.

```
index.html          patient form              →  https://YOUR-PROJECT-ID.web.app
admin.html          admin: list, edit, print  →  https://YOUR-PROJECT-ID.web.app/admin.html
firebase-config.js  your project's keys (step 3)
firestore.rules          who may read/write (step 5)
```

## 1. Create the Firebase project
1. Go to https://console.firebase.google.com and sign in with the clinic's Google account.
2. **Create a project**, e.g. `mss-intake`. Google Analytics is not needed. The free **Spark** plan is enough.

## 2. Create the database
**Build → Firestore Database → Create database** → choose **Production mode** → location **asia-southeast1 (Singapore)** → Create.

## 3. Connect the pages to your project
1. **Project settings** (gear icon) → **General** → *Your apps* → click the **Web `</>`** icon → nickname `MSS Intake` → Register (no hosting checkbox needed).
2. Copy the `firebaseConfig` values it shows into **`firebase-config.js`** (replace every `PASTE_...`).
3. Open **`.firebaserc`** and replace `PASTE_PROJECT_ID` with your Project ID (shown in Project settings).

## 4. Turn on Google sign-in for the admin
**Build → Authentication → Get started → Sign-in method → Google → Enable** → choose a support email → **Save**.
No passwords to create: the admin signs in with their own Google account (Gmail or the hospital's Google Workspace).

## 5. Allow only the admin to see answers
Open **`firestore.rules`** and change `'admin@example.com'` to the admin's **Google account email**, in lowercase.
Anyone can tap "Sign in with Google", but only the emails in this list can see or print patient records.
More than one admin: `['mss.admin@gmail.com', 'mss.staff@gmail.com']`.

## 6. Put it online (one time, about 10 minutes)
1. Install **Node.js LTS** from https://nodejs.org.
2. Open a terminal / Command Prompt **inside this folder** and run:
   ```
   npm install -g firebase-tools
   firebase login
   firebase deploy
   ```
3. It prints your **Hosting URL**, e.g. `https://mss-intake.web.app`.
   - Patient link: `https://mss-intake.web.app` — print it as a QR code for the MSS window.
   - Admin link: `https://mss-intake.web.app/admin.html`

After any later change (new admin email, edited form), run `firebase deploy` again.

**Using GitHub Pages instead of Firebase Hosting:** repo **Settings → Pages → Deploy from a branch → `main` / root**.
The patient link becomes `https://jmacailao.github.io/LGMCQUESTIONAIRE/` and the admin link `…/admin.html`.
Then add `jmacailao.github.io` under Firebase **Authentication → Settings → Authorized domains** so the admin can sign in,
and publish the rules in the Firebase console (**Firestore → Rules** → paste `firestore.rules` → Publish).

## 7. Test before using with patients
1. Open the patient link on a phone, fill in a test patient, tap **Submit** → you get a reference no.
2. Open the admin link, tap **Sign in with Google** with the admin account → the test patient shows under **New**.
3. Open it, fill in **For MSS staff only**, **Save**, then **Print**.
4. Delete the test record.

## Printing tips
- Paper: **Letter / short bond (8.5 × 11 in)**, margins **None** or **Default**, scale **100%**.
- Turn off **Headers and footers** so the browser doesn't add the date and web address.
- **Preview** shows the filled sheet before printing. Printing marks the record **Printed**.

## Security and privacy
- Patients can only *send* a new form. They cannot see, change or delete any answers, including their own.
- Only the emails listed in `firestore.rules` can read, edit, print or delete records, after signing in.
- Records hold health and income details. Turn on 2-Step Verification for the admin Google account, sign out on shared computers, and remove old records according to your office's records policy (Data Privacy Act).
- Optional: add **App Check** (Build → App Check) to block automated spam submissions.
