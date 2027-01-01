# Secret Space

A password-protected shelf of e-cards at `/secret/`. Each card is a wrapped gift; unboxing one shows a full-screen 3D Christmas tree hung with polaroid photos, a letter and a music box.

- Source: this folder (Vite + TypeScript + Three.js).
- Built site: `../secret/` (committed, served by GitHub Pages as static files; Jekyll copies it through untouched).
- Photos: `public/photos/<card-id>/*.enc`, loaded by the live page from `/secret-space/public/photos/…`. They are not copied into `../secret/`.

## Add an e-card

1. Put the photos in `private/photos/<card-id>/` (JPEG or PNG, roughly square crops look best on the polaroids). `private/` is git-ignored: the originals never enter the repo.
2. `PASSWORD=… npm run encrypt-photos` writes encrypted copies to `public/photos/<card-id>/<name>.enc`. Those are what you commit (they are the only copy; the build does not duplicate them).
3. Add an entry to `src/cards.ts` with the id, sender, recipient, subject, date, letter lines and the photo list (paths ending in `.enc`).
4. `npm install` once, then `npm run build`. Commit this folder (minus `private/`) and the regenerated `../secret/`.

## Why the photos are safe in a public repo

Each photo is AES-256-GCM encrypted with a key derived from the password (PBKDF2-SHA256, 600 000 rounds). The repo and the live site only ever hold ciphertext; the browser derives the key when the password is entered and decrypts the photos in memory. Anyone browsing the repo sees `.enc` blobs. The protection is exactly as strong as the password, so a long passphrase is far better than a short PIN: a 6-digit code can be brute-forced offline by someone determined.

Note that the letter text and captions in `src/cards.ts` are *not* encrypted; keep anything you would not want read out of that file.

`npm run dev` previews at http://localhost:5173/secret/ while editing.

## Password

The gate compares a SHA-256 hash of what is typed (see `src/gate.ts`), then derives the photo key from the same password. To change it: `echo -n newpassword | shasum -a 256`, paste the hash into `src/gate.ts`, re-run `PASSWORD=newpassword npm run encrypt-photos`, rebuild, commit.

## Verify

`PASSWORD=… npm run verify` (after `npm run build`) opens the card in headless Chrome at desktop and phone sizes, saves screenshots to `verify-out/`, and fails unless a green tree fills a reasonable share of the screen with no page errors. `node scripts/verify.mjs https://your-site/secret/` checks the live site.

## Annual recap

After the existing password gate, open the green-and-gold 跨年礼物 blind box beside the Christmas gift.
It lifts its lid and enters `/secret/#/annual`; direct annual links remain supported. The battle has twelve chronological cards and two allied Fools, labeled zbs and 你.
Drag any playable card onto the Queen, including Skills and Powers. The card follows the mouse or touch pointer,
highlights the target, and flies into her when released. A release elsewhere returns the card to the hand.
Click a card then the Queen as a keyboard/tap alternative.
Opening a month's video immediately spends that card, unlocks the next at zero energy,
and deals one HP of damage to the Queen. Closing before the film ends retains that progress.
The video opens inside its own card-colored frame, with the real card name and rarity ribbon.
She starts with twelve HP; the twelfth opened card defeats her. Dismissing the final video reveals the sealed letter. Click the discard pile to replay.
Options contain a confirmed reset. Progress lives only in the active battle: refreshing or re-entering
starts again from January, one energy and twelve boss HP. Old saved checkpoints are removed on entry.
This is a viewing flow, not access control.

Card metadata is in `src/annual-data.ts`: class frame, actual rarity banner / portrait border,
month, illustration and caption. The three requested favorites are Cho Firm, Ki Whip and Repeat Shot.
The generated Fool card has a colorless frame. Visual sources are documented in `public/sts2/ASSET-SOURCES.md`.

### Add a month's video

Edit `public/vlogs/2026/videos.json`. Keys `01` through `12` map to one source each. Empty strings leave
a quiet unfinished-film state; opening the card still records it as played. A file picker appears only in the development preview.
The production viewer shows a quiet unfinished-month state.

The published 2026 recap uses direct MP4 for all twelve months, giving every month the same native controls.
The supplied YouTube URLs are retained in `public/vlogs/2026/youtube-backup.json` for optional future use.
For YouTube, set a month to its normal watch link, youtu.be link or video ID.
Use Unlisted visibility and allow embedding. Videos play inside the scene; the IFrame API tracks completion.
Unlisted links can be watched and shared by anyone with the link; this is not private hosting.

For direct MP4: put `01.mp4` in `public/vlogs/2026/` and set `"01": "01.mp4"` in the same JSON file.
Use browser-compatible H.264 video and AAC audio. Hosted HTTPS MP4 URLs also work.
A mix of YouTube and direct files is supported, including switching a month later.

Run `npm run build` and commit the source configuration, videos, and regenerated `../secret/`.
Public media is stored **once**, under `secret-space/public/`, and production loads it directly from
`/secret-space/public/vlogs/2026/`. Dev serves the same files under `/secret/vlogs/2026/`.
The build has `copyPublicDir: false`, matching the existing encrypted-photo architecture.
Adding or replacing a video does not require changing or duplicating the built media directory.
Only changes to the application code require a new Vite build.

To prepare new web copies from the original monthly exports, run
`python3 scripts/prepare-annual-videos.py /path/to/2026-WithBBN`.
The script preserves the originals and creates H.264/AAC MP4 copies with fast-start metadata,
up to 1080p, original aspect ratio, and a per-file size budget below GitHub's 100 MiB limit.
The preparation report records durations, dimensions and sizes without absolute private paths.

Both players allow normal forward and backward seeking. Ending a film simply closes the player;
card progression is recorded when the player opens, rather than after watching.
Cards remain in month order, and replaying a card never spends it or deals damage again. No game audio is added.

The victory screen awards a sealed envelope. Opening it reveals a scrollable letter on paper.
The supplied `2026年度总结` text is in `src/annual-letter.ts`, preserving all six lines verbatim.
The gray Dear-DJOGEM button uses the game's original friend-room button texture. It attempts to close
the current tab; if the browser refuses script-driven closing, navigation returns to the Secret Space shelf.

### Verify the annual recap

Start `npm run dev`, then run:

- `node scripts/verify-annual.mjs /absolute/path/to/short-test-video.mp4` for the full twelve-month battle,
  actual file playback, rarity and art, targeting, discard / replay, fresh-run refresh behavior, phone layout and cleanup.
- `node scripts/verify-annual-videos.mjs` plays all twelve real supplied films end-to-end at accelerated test speed,
  checking native controls, orientation, metadata and the completed battle.
- `node scripts/verify-annual-party-letter.mjs` checks the two-Fool layout, exact summary text, username button,
  actual script-opened tab closing and the restricted-browser fallback.
- `node scripts/verify-annual-media.mjs` for URL formats, YouTube state handling and errors with a mock API;
  this check does not download or play external videos.

Use a roughly two-second video fixture. Set `CHROME` to override the local Chrome executable.
