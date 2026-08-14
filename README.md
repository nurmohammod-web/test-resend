# Property Scanner — Landing Page

Static launch landing page for Property Scanner. No build step: plain HTML, CSS and vanilla JS, ready for Vercel (deploy as a static site, output directory = repo root).

## Structure

- `index.html` — the page (hero video, "say it once" section, ranked-by-fit section, founding-member email capture)
- `styles.css` — all styling (dark theme, brand amber `#f4a903`)
- `app.js` — scroll reveals, form tabs (home-movers vs agents/agencies), validation and submit handling
- `assets/` — brand SVGs, hero video (`hero.mp4`, AI-generated aerial of London rooftops), poster frame, self-hosted Outfit font

## Forms

Both capture forms (home-movers and agents) POST as JSON to `/api/subscribe` (a Vercel serverless function, `api/subscribe.js`), which emails each submission to the team via [Resend](https://resend.com). Each payload includes an `audience` field (`"mover"` or `"agent"`); the function validates the email, builds a branded HTML notification, and sets `reply_to` to the submitter so the team can reply directly.

Required environment variables (set in the Vercel project settings, and in a local `.env` for `vercel dev`):

- `RESEND_API_KEY` — Resend API key
- `FROM_EMAIL` — verified sender address (its domain must be verified in Resend)
- `TO_EMAIL` — inbox that receives the lead notifications

If any of these are missing the endpoint returns `500` and the form shows an error. To change the destination, update `TO_EMAIL`; to change the endpoint path, edit `ENDPOINT` at the top of `app.js`.

## Notes

- `?noanim` query param disables animations (used for screenshot QA).
- Scanning-beam effect and reveals respect `prefers-reduced-motion`.
# test-resend
