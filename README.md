# 3dspd.az — website

A static site (no server, no monthly cost) for GitHub Pages. It comes in Azerbaijani, Russian, English
and Turkish, and visitors switch language at the top of the page.

## Change contact details
Edit **`js/config.js`**: phone, WhatsApp number, Instagram, TikTok, address, map location and hours.

- `whatsapp`: digits only with country code, e.g. `994551234567`.
- `mapLink`: your Google Maps link. "Get directions" and a tap on the map pin open it.
- `mapPlace`: the shop's name exactly as it appears on Google Maps (`3DSPD.AZ`). The Google map
  on the page searches for it, so Google shows its own pin with the name on it.
- `mapQuery`: the coordinates the map is centred on. If the shop moves, replace them: in Google
  Maps, right-click the pin and click the numbers to copy them.
- `hours`: one line per row, in each language. `openingHours` is the same information for Google.

## Add photos and videos of your work
The gallery already has 3 videos and 18 photos. To add more:

1. Put the files in the **`media`** folder.
   - Photos: `.jpg` or `.webp`, about 1000–1600 px wide.
   - Videos: `.mp4`, 10–30 s, under ~20 MB.
   - Square or vertical framing fits best.
   - Optional: a small copy of each photo (about 640 px) in **`media/thumb`** loads faster on
     phones. The grid shows the small copy; the full photo opens when tapped.
2. List them in **`js/config.js`** under `window.GALLERY`. The order there is the order on the
   site. A photo takes one line, for example:

   `photo('door-handle', CAR, pair('Qapı dəstəyi', 'Дверная ручка', 'Door handle')),`

   This uses `media/door-handle.jpg` and `media/thumb/door-handle.jpg`, files it under
   "Car parts" and "Print", and adds "— original and copy" to the caption.
   - `category`: `car`, `scan`, `design` or `print`, or several in brackets. Filter buttons
     with no files are hidden, so "Scan" appears once a scan photo is added.
   - For a video, also add a `poster` (a still image), so the grid shows a picture before it plays.

The grid shows 8 works, then a "Show more" button.

## Publish on GitHub Pages
1. Create a repository (e.g. `3dspd-site`) and upload **everything in this folder**, including
   `CNAME` and `.nojekyll`.
2. In the repository, open **Settings → Pages**:
   - **Source:** *Deploy from a branch*
   - **Branch:** `main`, folder `/ (root)` → **Save**

   After a minute the site is live at `https://<your-username>.github.io/3dspd-site/`.
3. **Custom domain:** the `CNAME` file already contains `3dspd.az`. Settings → Pages → Custom
   domain should show `3dspd.az`; if not, type it there and click **Save**.

## Point 3dspd.az to GitHub (at your .az domain registrar)
In the domain's DNS settings, add:

| Type  | Name / Host | Value                       |
|-------|-------------|-----------------------------|
| A     | @           | 185.199.108.153             |
| A     | @           | 185.199.109.153             |
| A     | @           | 185.199.110.153             |
| A     | @           | 185.199.111.153             |
| CNAME | www         | `<your-username>.github.io` |

Remove any other A record for `@` (often a registrar "parking" page). DNS changes take from a few
minutes to a few hours. When GitHub shows the domain as verified, tick **Enforce HTTPS** in
Settings → Pages.

## Updating later
Edit or upload files in the GitHub repository (the web editor is fine). The site updates
automatically within a minute or two.

## Files
- `index.html`: the page.
- `js/config.js`: **your settings and gallery list**.
- `js/i18n.js`: all texts in the four languages.
- `js/printer.js`: the animation at the top. A broken part is scanned on a turntable, the model
  rebuilds the missing piece, and a new part is printed. It loops between two parts, has a pause button, stops when scrolled out of view, and shows a still image to visitors who
  turn off motion on their device.
- `brand/`: the original 3DSPD logo with a transparent background (`logo-400.png`,
  `logo-800.png`, and the full-size `logo-transparent.png`). `favicon-*.png` and `apple-touch-icon.png` are the browser tab and phone home-screen icons.
- `js/services.js`: the six big service animations (scan, design, FDM print, SLA print, printer
  repair, silicone mould). Each plays only while its page is on screen and has a pause button.
- `css/style.css`: the design.
- `fonts/`: Unbounded and Onest, included so the site doesn't depend on Google Fonts. Both are
  open-source (SIL Open Font License).
- `og-image.png`: the preview picture shown when the link is shared in WhatsApp, Telegram or
  Instagram.
