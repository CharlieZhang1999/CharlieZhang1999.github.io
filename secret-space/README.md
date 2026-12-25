# Secret Space

A password-protected mailbox of e-cards at `/secret/`. The inbox looks like Gmail; opening a card shows a full-screen 3D Christmas tree hung with polaroid photos, a letter and a music box.

- Source: this folder (Vite + TypeScript + Three.js).
- Built site: `../secret/` (committed, served by GitHub Pages as static files; Jekyll copies it through untouched).

## Add an e-card

1. Put the photos in `public/photos/<card-id>/` (JPEG or PNG, roughly square crops look best on the polaroids).
2. Add an entry to `src/cards.ts` with the id, sender, recipient, subject, date, letter lines and photo list.
3. `npm install` once, then `npm run build`. Commit both this folder and the regenerated `../secret/`.

`npm run dev` previews at http://localhost:5173/secret/ while editing.

## Password

The gate compares a SHA-256 hash of what is typed (see `src/gate.ts`). The site is static, so this keeps the space out of casual view but is not real security: anyone determined can read the built JavaScript. Don't put anything truly sensitive here. To change the password, run `echo -n newpassword | shasum -a 256` and paste the hash into `src/gate.ts`.

## Verify

`PASSWORD=… npm run verify` (after `npm run build`) opens the card in headless Chrome at desktop and phone sizes, saves screenshots to `verify-out/`, and fails unless a green tree fills a reasonable share of the screen with no page errors. `node scripts/verify.mjs https://your-site/secret/` checks the live site.
