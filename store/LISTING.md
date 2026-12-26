# Dancemaxing: App Store and TestFlight kit

Dancemaxing is the public, single-phone app (target `MotionMix` with `PUBLIC_BUILD` in the MotionMixApp repo). MotionMix stays the studio's own name and its own App Store record (6806063324, internal testing only).

The record: **6833654485 "Dancemaxing"**, created 2026-11-11. Bundle id `com.diomande.dancemaxing`, SKU `dancemaxing-2026`, primary language English (U.S.). Names tried and dropped the same day: Kinebeat, then Body Beat (record 6833649973 "Body Beat: Move to Music", nothing uploaded; Mohamed can remove it in App Store Connect). "BodyBeat by Diomande" (6760225743) is an older, separate app and is left alone.

Already set on the record through the API on 2026-11-11: categories, subtitle, content rights, age rating, copyright, version 1.0 description, keywords and promotional text, the TestFlight beta description, and the groups "Dancemaxing Internal" and "Dancemaxing Public Beta". Still open: support, marketing and privacy URLs (they go in once the site is live on dancemaxing.com), the review contact phone, the feedback email.

Checked against the app at Foundry motionmixapp main on 2026-11-11. If a feature changes, change this file in the same change.

Domain: `dancemaxing.com`, Mohamed's since 2026-10-17 (Squarespace Domains; today it shows a Squarespace "Coming Soon" page and has no email). Social: @dance.maxing on Instagram and TikTok.

## App information

| Field | Value |
|---|---|
| Name (30) | Dancemaxing (11) |
| Subtitle (30) | Your body plays the beat (24) |
| Primary category | Music |
| Secondary category | Entertainment |
| Content rights | Does not contain, show or access third-party content. (The app reads the title of the song playing in Apple Music only to label a take on the phone; it does not play or show that content.) |
| Age rating | 4+ (every questionnaire answer: None / No) |
| Support URL | https://dancemaxing.com/support/ |
| Marketing URL | https://dancemaxing.com/ |
| Privacy policy URL | https://dancemaxing.com/privacy/ |
| Terms of use URL | https://dancemaxing.com/terms/ |
| Copyright | 2026 Mohamed Diomande |
| Price | Free |

## Version 1.0 text

**Promotional text (170)**

> Stand in front of your iPhone and move. Wave, raise your arms, bounce, punch: the music answers right away. Record the take and keep it. (136)

**Description (4000)**

> Dancemaxing turns your movement into music.
>
> Prop your iPhone up, step back and start moving. The camera reads your body and the beat follows you. No buttons while you dance.
>
> FOUR MOVES RUN THE MUSIC
> Wave to sweep the filter.
> Raise your arms to build the energy.
> Bounce to drive the tempo.
> Punch to drop the beat.
>
> SIX SOUNDS
> House, Techno, Ambient, Jazz, Hip Hop and Afrobeat. Switch any time while you move.
>
> RECORD THE TAKE
> Record video and sound together. Every take lands in your Library on the phone. Save the ones you like to Photos and share them from there.
>
> VOICE NOTES
> Talk over a take to remember what you were going for. Turn on transcription to read them back.
>
> YOURS, ON YOUR PHONE
> No account. No ads. No tracking. The camera is read on the phone and your takes stay on the phone.
>
> All you need is one iPhone and some room to move.

**Keywords (100)**

> music,beat,body,dance music,camera,movement,groove,dj,rhythm,workout,choreography,freestyle,motion (98)

**What's New (beta 1 / 1.0)**

> First release. Move to make music, record takes, save them to Photos.

## App Review information

- Sign-in required: No.
- Contact: Mohamed Diomande, email and a **real phone number** (the one on file today, 718-555-5555, is a placeholder).
- Notes:

> Dancemaxing works without an account. To test: open the app, go through the short intro, allow Camera and Microphone, then stand 2 to 3 meters from the phone so your whole body is in view and move. Raise both arms or bounce and the music changes. Tap record to record a take, stop it, then open the Library to play it back and tap Save to Photos. Motion, Photos (add only), Speech Recognition and Apple Music are asked for only when a feature uses them. Video and takes stay on the device. Sign in with Apple is optional and includes in-app Delete Account under Profile, Account, Delete account.

## App Privacy (nutrition label)

Answer: **Data Linked to You (only if the user opts into the optional Sign in with Apple account; nothing is collected when signed out, and zero data is used for tracking).**

Must match `MotionMixApp/PrivacyInfo.xcprivacy` exactly:
- **Email Address** (App Functionality, linked, not tracking) — Apple email or Hide My Email relay when signed in.
- **User ID** (App Functionality, linked, not tracking) — account ID when signed in.
- **Name** (App Functionality, linked, not tracking) — profile display name when signed in.
- **Product Interaction** (App Functionality, linked, not tracking) — takes count, minutes danced, days danced when signed in.
- **Other Data Types** (App Functionality, linked, not tracking) — session IP/device type until sign-out.
- **NSPrivacyTracking:** `false` (no analytics, no ads, no tracking SDKs).
- **Camera frames, recordings, voice notes, and Apple Music now-playing labels** always stay on the phone.

## Export compliance

`ITSAppUsesNonExemptEncryption` is `false` in `MotionMixApp/Info-Public.plist`, so App Store Connect does not ask per build. The app uses only encryption built into iOS (HTTPS through Apple frameworks, none of it to our servers in this build).

## TestFlight

**Beta App Description (4000)**, replaces the multi-device text on file today:

> Dancemaxing turns your movement into music on one iPhone. Prop the phone up, step back, pick a sound and move: wave to sweep the filter, raise your arms to build energy, bounce to drive the tempo, punch to drop the beat. Record a take, play it back in the Library and save it to Photos.
>
> This is the first public beta. It is built for one phone and no account.

**What to Test**

> 1. Go through the intro, pick a genre, tap Play and move. Does the music follow you? Which move felt off?
> 2. Record a take of at least a minute. Does it play back in the Library with sound? Save it to Photos.
> 3. Try a Bluetooth speaker or headphones.
> 4. Tell us your iPhone model when something breaks. Screenshot in the app to send feedback.

**Feedback email**: the address testers' feedback goes to (not set on the Dancemaxing record yet; use support@dancemaxing.com once the domain's email forwarding is set up).

**Marketing URL**: https://dancemaxing.com/ . **Privacy policy URL**: https://dancemaxing.com/privacy/

**Groups** (on the Dancemaxing record, both made 2026-11-11)

- "Dancemaxing Internal": Mohamed's own devices, every build.
- "Dancemaxing Public Beta": external. Turn the public link on (limit 100 to start) once the first build is in it; that first build goes through Beta App Review (usually under a day).

The old "MotionMix Public Beta" group on the studio record had a public link serving studio build 28. On 2026-11-11 build 28 was removed from it and its public link turned off, so the studio record is internal only.

## Screenshots

Required for the App Store page (not for TestFlight). The public target is universal (`TARGETED_DEVICE_FAMILY 1,2`), so both are needed unless the target is made iPhone only:

- iPhone 6.9" display: 1320 x 2868 portrait (iPhone 16/17 Pro Max simulator). 3 to 10 images.
- iPad 13" display: 2064 x 2752 portrait. 3 to 10 images.

Taken from the public Debug build on a Mac5 simulator, real screens only. See `store/screenshots/README.md`.
