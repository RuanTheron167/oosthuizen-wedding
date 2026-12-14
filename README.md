# Carla & Barry: wedding website

**6 March 2027 · Spitzkop Kampering, Moordenaarskaroo**

This is a static site (plain HTML, CSS and JS with no build step) hosted on Vercel's free tier. RSVPs are saved to the _Oosthuizen Wedding_ Google Sheet in Ruan's Google Drive.

```
index.html                  All page markup plus the illustration sprite (proteas, Karoo landscape, riders, icons)
assets/css/styles.css       Design tokens and styles
assets/js/config.js         ← settings you will edit: RSVP URL, WhatsApp links, deadline, feature flags
assets/js/i18n.js           ← all text in Afrikaans and English
assets/js/main.js           Language toggle, countdown, menu, RSVP form
google-apps-script/Code.gs  Receives RSVPs and writes them to the Google Sheet
```

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Until `rsvpEndpoint` is set, the form runs in **demo mode**: it shows the thank-you screen but saves nothing.

## Connect RSVPs to Google Sheets (one-time, about 10 minutes)

1. Signed in to the Google account that owns the Sheet, open (or create) the _Oosthuizen Wedding_ Google Sheet.
2. Open **Extensions → Apps Script**, delete the sample code and paste in everything from `google-apps-script/Code.gs`.
3. Optionally add Carla and Barry's email addresses to `NOTIFY_EMAILS` so they get an email for each RSVP.
4. Select the `setup` function and click **Run**, then approve the permissions. This creates the `RSVPs` tab and the `Opsomming / Summary` tab, which keeps live totals: who's coming, adults, children and people per accommodation option.
5. Click **Deploy → New deployment → Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Copy the web-app URL (it ends in `/exec`) and paste it into `rsvpEndpoint` in `assets/js/config.js`.
7. Share the Sheet with Carla and Barry. Give them **Viewer** access so they can't break the formulas, or **Editor** access if they want to add notes.

If you change `Code.gs` later, use **Deploy → Manage deployments → Edit → New version** to keep the same URL.

**Notes**

- If a guest RSVPs twice, both rows are kept. The row with the latest timestamp is the current answer.
- The form includes a hidden spam trap, and the script stops spreadsheet formula injection.

## Deploy to Vercel

Use either of these:

- **GitHub:** push this folder to a repository, then in Vercel choose **Add New → Project → Import**. The framework preset is **Other** and there's no build command.
- **CLI:** run `npx vercel` in this folder, then `npx vercel --prod`.

## Still to fill in

| What                                                                 | Where                                                            |
| -------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Three WhatsApp group invite links                                    | `config.js` → `whatsapp`                                         |
| RSVP deadline (currently **1 December 2026**, a placeholder)         | `config.js` → `rsvpDeadline`                                     |
| Guesthouse names, distances and prices; glamping and camping details | `i18n.js` → `stay.*` keys                                        |
| Final programme (the current times are a demo)                       | `index.html` (times) and `i18n.js` → `prog.*`                    |
| Gift registry details                                                | `i18n.js` → `faq.a2`                                             |
| Photos of the couple                                                 | not built yet                                                    |
| "Our story" text (from Carla's voice note)                           | `i18n.js` → `story.*`, then set `showStory: true` in `config.js` |
