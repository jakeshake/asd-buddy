# Getting ASD Companion onto Google Play

## 0. Things to decide first
- A public contact email for the store listing and privacy policy (it is shown publicly — a dedicated address is nicer than a personal one).
- Where to host `privacy-policy.html` as a normal public web page (not a PDF, no login). Easiest: a small public GitHub repo with GitHub Pages, or a Google Sites page. Put your email in place of `[YOUR CONTACT EMAIL]` first.

## 1. Create the Play developer account (do this first — it can take days)
1. Go to play.google.com/console and sign up. One-time fee: US$25.
2. Choose **Personal** (no D-U-N-S number needed). Expect identity verification (government ID, phone, address).
3. Heads-up: a personal account created after 13 Nov 2023 must run a **closed test with at least 12 testers opted in for 14 continuous days** before it can publish to production. An Organization account (needs a D-U-N-S number) is exempt. Line up 12 people now — family, friends, other parents — who have Android phones and a Gmail address.

## 2. Add the signing secrets to GitHub (once)
Repository → Settings → Secrets and variables → Actions → New repository secret. Add four secrets with the names and values from `play-secrets.txt`:
`UPLOAD_KEYSTORE_BASE64`, `UPLOAD_STORE_PASSWORD`, `UPLOAD_KEY_ALIAS`, `UPLOAD_KEY_PASSWORD`.
Also save `upload.keystore` and the password in your password manager. (This is only the *upload* key. Google holds the real app-signing key. If you lose the upload key, Play support can reset it.)

## 3. Build the bundle
Actions tab → **Play Store bundle (ASD Companion)** → Run workflow (version 1.0.0). In about 20–30 minutes a release named `play-1.0.0-code<N>` appears with the `.aab` file. Download it.
Each run uses a higher version code automatically, so every upload is accepted.

## 4. Create the app in Play Console
Create app → name **ASD Companion**, default language English (US), **App**, **Free**, accept the declarations.

## 5. App content (left menu → Policy and programs → App content)
Use `data-safety-and-forms.md` for every answer: privacy policy URL, ads (no), app access (no login), content rating, target audience (18+), data safety (no data collected), Health apps declaration (not a medical device).

## 6. Main store listing
Paste text from `listing.md`; upload `app-icon-512.png`, `feature-graphic-1024x500.png`, and the phone screenshots. Pick category Parenting, add the contact email.

## 7. Closed test (required for new personal accounts)
1. Testing → Closed testing → Create track → create release → upload the `.aab`. Accept Play App Signing when asked.
2. Testers tab → create an email list (or Google Group) with your 12+ testers. Share the opt-in link; each tester must open it on their phone, accept, and install from Play.
3. Roll out. Keep 12 testers opted in for 14 days in a row. Internal testing and open testing do **not** count.
4. After 14 days, Dashboard → **Apply for production access** and answer the short questionnaire (what you tested, how you used feedback — a few honest sentences).

## 8. Production
Production → Create release → choose the same bundle (or a newer one) → submit for review. The first review can take several days. Fix anything the reviewer flags and resubmit.

## Updating later
Run the workflow again, upload the new `.aab` to a new release.

## Keeping the listing review-friendly
- Keep wording to tracking and logging. Do not add claims about treating, curing or improving autism, and do not describe supplements as therapy.
- The Play edition deliberately has no dose suggestions, protocols or dose calculators. If you add any, tell me and we will re-check them against Play's Health Content policy first.
- Keep the disclaimer in the description, welcome screen and More screen.
