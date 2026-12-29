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

## The 2026 recap (拾光十二夜)

An original card battle in `src/recap/`: a lamplighter wins 365 days back from a memory-eating moth with twelve month cards. There is one point of flame and month n costs n, so only January can be paid for; each month played makes the next one free. A month counts once its video reaches the end. Progress is kept in the browser.

To add a vlog:

1. Export it as MP4 (H.264 + AAC, 720p), ideally under 45 MB. GitHub refuses files over 100 MB.
2. Put it in `private/videos/recap-2026/01.mp4` (git-ignored) and run `PASSWORD=… npm run encrypt-photos`, which handles videos too.
3. In `src/cards.ts`, add `video: 'videos/recap-2026/01.mp4.enc'` to that month, then `npm run build` and commit. Months without a video show a placeholder.

Card names, lines and the ending are plain text in `src/cards.ts`.

## Why the photos are safe in a public repo

Each photo is AES-256-GCM encrypted with a key derived from the password (PBKDF2-SHA256, 600 000 rounds). The repo and the live site only ever hold ciphertext; the browser derives the key when the password is entered and decrypts the photos in memory. Anyone browsing the repo sees `.enc` blobs. The protection is exactly as strong as the password, so a long passphrase is far better than a short PIN: a 6-digit code can be brute-forced offline by someone determined.

Note that the letter text and captions in `src/cards.ts` are *not* encrypted; keep anything you would not want read out of that file.

`npm run dev` previews at http://localhost:5173/secret/ while editing.

## Password

The gate compares a SHA-256 hash of what is typed (see `src/gate.ts`), then derives the photo key from the same password. To change it: `echo -n newpassword | shasum -a 256`, paste the hash into `src/gate.ts`, re-run `PASSWORD=newpassword npm run encrypt-photos`, rebuild, commit.

## Verify

`PASSWORD=… npm run verify` (after `npm run build`) opens the card in headless Chrome at desktop and phone sizes, saves screenshots to `verify-out/`, and fails unless a green tree fills a reasonable share of the screen with no page errors. `node scripts/verify.mjs https://your-site/secret/` checks the live site.
