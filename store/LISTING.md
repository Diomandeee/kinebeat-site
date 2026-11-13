# Dancemaxing: App Store and TestFlight kit

Dancemaxing is the public, single-phone app (target `MotionMix` with `PUBLIC_BUILD` in the MotionMixApp repo). MotionMix stays the studio's own name and its own App Store record (6806063324, internal testing only).

The record: **6833654485 "Dancemaxing"**, created 2026-11-11. Bundle id `com.diomande.dancemaxing`, SKU `dancemaxing-2026`, primary language English (U.S.). Names tried and dropped the same day: Kinebeat, then Body Beat (record 6833649973 "Body Beat: Move to Music", nothing uploaded; Mohamed can remove it in App Store Connect). "BodyBeat by Diomande" (6760225743) is an older, separate app and is left alone.

Already set on the record through the API on 2026-11-11: categories, subtitle, content rights, age rating, copyright, version 1.0 description, keywords and promotional text, the TestFlight beta description, the support, marketing and privacy URLs, the review contact (his own phone number), the feedback email (support@dancemaxing.com, which forwards to his inbox), and the groups "Dancemaxing Internal" and "Dancemaxing Public Beta". The text on the record is still the 2026-11-11 text. The text in this file was rewritten on 2026-11-12 for the app as it is now (a sound pack, the body mix, camera mode); `asc_external_beta_dm.py text <build>` puts the TestFlight parts on the record, and the version 1.0 text goes on before a store submission.

Checked against the app at Foundry motionmixapp main 7f658ce on 2026-11-12 (internal build 139.104). On 2026-11-13 the text was changed for optional Sign in with Apple (the account lane's landing, `docs/ACCOUNTS.md` in the app repo): nothing in the app sits behind it, and it keeps a small profile on our account server. Until that landing is in a build, the account lines below are ahead of the app. The public pages (home and support) were rewritten the same day to say the same things; they are landed but go live only when the site is published again. If a feature changes, change this file in the same change.

Domain: `dancemaxing.com`, Mohamed's since 2026-10-17 (Squarespace Domains), live over HTTPS on Vercel since 2026-11-11. support@dancemaxing.com forwards to his inbox. Social: @dance.maxing on Instagram and TikTok.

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
| Copyright | 2026 Mohamed Diomande |
| Price | Free |

## Version 1.0 text

**Promotional text (170)**

> Stand in front of your iPhone and move. Move and the sound opens up. Stop and the drums drop. Raise a hand and play the melody. Record the take and keep it. (156)

**Description (4000)**

> Dancemaxing turns your movement into music.
>
> Prop your iPhone up, step back and start moving. The camera reads your body and the beat follows you. No buttons while you dance.
>
> YOUR BODY RUNS THE MUSIC
> Move and the sound opens up.
> Stop and the drums drop out.
> Raise a hand and it plays the melody.
> Hit the air for a clap or a crash.
> Go bigger and the music goes with you.
>
> NEVER THE SAME TWICE
> Every session comes out different. Step out and back in, or stop and start, and the music turns a corner. Dance a few times and the app makes you a theme song from what your moves picked most.
>
> RECORD THE TAKE
> Press record and the app films you. It cuts the take to the music, pulls stills of the poses you landed and saves it all to Photos. The music you made is kept in My Music.
>
> VOICE NOTES
> Talk over a take to remember what you were going for. Turn on transcription to read them back.
>
> YOURS, ON YOUR PHONE
> No account needed. No ads. No tracking. The camera is read on the phone, and your takes and your music are never sent to us. Sign in with Apple if you want your profile to come with you to a new phone.
>
> All you need is one iPhone and some room to move.

**Keywords (100)**

> music,beat,body,dance music,camera,movement,groove,dj,rhythm,workout,choreography,freestyle,motion (98)

**What's New (beta 1 / 1.0)**

> First release. Move to make music, record a take, get the cut in Photos.

## App Review information

- Sign-in required: No. Nothing in the app sits behind sign-in, so there is no demo account.
- Contact: Mohamed Diomande, his email and his own phone number (set on the record 2026-11-11).
- Notes:

> You can use everything in Dancemaxing without signing in. To test: open the app, go through the short intro and tap Play, allow Camera and Microphone, then stand 2 to 3 meters from the phone so your whole body is in view and move. Moving opens up the sound, standing still takes the drums out, and a raised hand plays notes. Tap record to film a take and tap it again to stop: the app cuts the take to the music and saves it to Photos (add only). Motion, Speech Recognition and Apple Music are asked for only when a feature uses them.
>
> Sign in with Apple is optional and is at Profile, Account. It keeps a copy of your profile (your name, the date you started, your takes, minutes danced and the days you danced) so it comes back on a new phone. To delete the account: Profile, Account, Delete account, then confirm. Deleting removes the account and its profile from our server at once.
>
> Signed out, the app makes no network requests of its own. Signed in, it talks to Apple and to our account server. Profile, Stream is off at every launch; turned on, it sends the camera picture and the app's music to a computer on the same Wi-Fi and nowhere else.

Not in the notes on purpose: the app does not yet ask Apple to revoke the sign-in when an account is deleted. That needs a Sign in with Apple key from the developer portal (Mohamed's). Do not write that it does until it does.

## App Privacy (nutrition label)

Answer for every build with sign-in: **Data Collected**, and only when someone signs in. All four are linked to the person, used for App Functionality, and none is used for tracking. They are filled in on App Store Connect in a browser (Apple has no API for them); TestFlight does not need them, a store submission does.

| Type | What it is |
|---|---|
| Contact Info, Email Address | The email Apple shares at sign-in. It can be a private relay address. |
| Contact Info, Name | The profile name, up to 40 characters. |
| Identifiers, User ID | The account's id on our server, tied to the Apple sign-in. |
| Usage Data, Product Interaction | Take count, minutes danced, days danced. |

Not collected, signed in or not: camera frames, takes, video, music, movement logs, voice notes, the profile picture, location, contacts, photos. The app's `PrivacyInfo.xcprivacy` declares the same four types. Before sign-in the answer was "Data Not Collected"; that stays true only for builds without it.

Why:

- No analytics, ads, crash or tracking SDKs in the target. `PrivacyInfo.xcprivacy` declares `NSPrivacyTracking` false with no tracking domains.
- The account lives on its own Supabase project ("Dancemaxing", US). Signed out, the app makes no request to it (`testSignedOutTheAccountMakesNoRequestAtAll`). It first connects when someone taps Sign in with Apple.
- The public build compiles out the studio paths. Its barrier tests (`MotionMixPublicTests/PublicBuildBarrierTests.swift`) assert that no server listens, nothing is advertised, peer discovery does not start, Participation has no coordinator, Record All is refused, Studio Mode stays off, and no studio machine address is in the binary.
- Camera frames, recordings, voice notes and the Apple Music now-playing label stay on the phone.
- Speech recognition runs on the phone when the device supports it (`requiresOnDeviceRecognition`); otherwise Apple's speech service processes it. Apple processing for its own frameworks is not "collected" by the developer.
- TestFlight crash reports and feedback are collected by Apple's TestFlight, not by the app.

Still to confirm on the sign-in build: a fresh install with a network capture shows, signed out, no request to any host of ours; signed in, only Apple and the account server.

## Export compliance

`ITSAppUsesNonExemptEncryption` is `false` in `MotionMixApp/Info-Public.plist`, so App Store Connect does not ask per build. The app uses only encryption built into iOS (HTTPS through Apple frameworks; with sign-in, also to our account server).

## TestFlight

**Beta App Description (4000)**, replaces the multi-device text on file today:

> Dancemaxing turns your movement into music on one iPhone. Prop the phone up, step back and move.
>
> Moving opens up the sound. Stop and the drums drop out. Raise a hand and it plays the melody. Hit the air for a clap or a crash. No two sessions come out the same.
>
> Press record and the app films you, cuts the take to the music and saves it to Photos. Dance a few times and it can make you a theme song from what your moves picked most.
>
> This is the first public beta. One phone. You can dance without an account. Sign in with Apple if you want your profile to come with you to a new phone.

**What to Test**

> 1. Tap Play and move. Does the music follow you? What felt off?
> 2. Stop, then move again. Step out of the frame and come back. Did the music turn a corner each time?
> 3. Raise a hand. Hit the air. Did you hear each one?
> 4. Record a take of a minute or more. Did the cut land in Photos with sound?
> 5. After a few minutes of dancing, open Library, My Music, Make my theme song. Does it sound like your session?
> 6. Try it with a Bluetooth speaker.
> 7. Open Profile, Account and sign in with Apple. Sign out. Sign in again and delete the account. Did each step work?
> 8. Tell us your iPhone model when something breaks. Take a screenshot to send feedback.

**Feedback email**: support@dancemaxing.com (set on the record 2026-11-11; it forwards to his inbox).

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

State on 2026-11-12:

- The intro pictures from 2026-11-11 (Mac5 `mmx-public/shots-6bd1065/`) show the old intro: the synth's four moves and a page of six genres. The intro was rewritten for the pack on 2026-11-12 (four moves the pack answers, then a page on setting the phone up), so those pictures are retaken from the first build that carries it.
- The perform screen cannot be pictured in a simulator, which has no camera. It is taken from a real phone while someone dances: `store-shots-phone.sh` (release lane scripts) opens the app on the phone and saves its screen every 2 seconds. The 16 Pro Max screen is 1320 x 2868, the size the 6.9" slot takes, so a kept frame needs no resizing.
- The iPad slot takes the intro pictures alone; three is the minimum.
