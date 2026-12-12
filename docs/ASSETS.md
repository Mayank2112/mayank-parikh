# Assets to supply

The site runs without any of these files. Each scene falls back to built-in SVG/CSS
art, so a missing file never shows a broken image. Drop a file in the path below
and it appears on the next build. Paths are configured in `src/config/weddingEvents.ts`
and `src/config/audio.ts`.

Format guidance: images as **WebP** (AVIF is fine too), video as **MP4 (H.264)** with
`playsinline`, audio as **MP3 at 128–192 kbps**. Keep every image under 300 KB and
every video under 3 MB so mid-range phones load it quickly.

## Images (`public/images/`)

| File | Used by | Aspect ratio | Ideal size | Notes |
|---|---|---|---|---|
| `ganesh-blessing.webp` | Ganesh Pujan | 9:16 (portrait) | 1080×1920 | Lord Ganesha seated on a golden lotus, centred around 50% across and 42% down. Keep the hand that gives the blessing in the marked area; the glow is placed at `blessingPoint`. Respectful, traditional devotional style. No cartoon styling. |
| `haldi-canopy.webp` | Haldi | 9:16 | 1080×1920 | Marigold canopy, brass bowls, yellow drapes. Keep the centre clear for the bowl animation. |
| `mehendi-background.webp` | Mehendi | 9:16 | 1080×1920 | Green and gold palace courtyard or henna motifs. |
| `sangeet-background.webp` | Sangeet Night | 9:16 | 1080×1920 | Stage with lights, purple and gold. |
| `wedding-background.webp` | Wedding Ceremony | 9:16 | 1080×1920 | Mandap or palace backdrop, ivory and gold. |
| `reception-background.webp` | Reception | 9:16 | 1080×1920 | Dark, warm lit venue with gold accents. |

Desktop and tablet use the same image with `object-fit: cover`, so keep the important
subject near the centre of each frame.

## Video (optional, `public/video/`)

| File | Used by | Aspect ratio | Duration | Notes |
|---|---|---|---|---|
| `ganesh-blessing.mp4` | Ganesh Pujan | 9:16 | 6–10 s seamless loop | Gentle motion only: a soft flame flicker, drifting petals, a slow aura pulse. Avoid large body or limb movement, which looks distorted in AI video. Video is skipped for reduced-motion users, and the still image is shown instead. |

## Audio (`public/music/`)

All tracks must be royalty-free or properly licensed. Each loops, so trim them to a clean loop point.

| File | Scene | Style | Length |
|---|---|---|---|
| `invitation-shehnai.mp3` | Invitation | Royal shehnai or flute | 60–120 s loop |
| `ganesh-devotional.mp3` | Ganesh Pujan | Devotional instrumental, bells, veena | 60–120 s loop |
| `haldi-dhol.mp3` | Haldi | Festive dhol and dholak | 60–120 s loop |
| `celebration.mp3` | Mehendi, Sangeet, Wedding, Reception | Upbeat instrumental | 60–120 s loop |
| `temple-bells.mp3` | Ganesh blessing (one-shot) | Temple bell chime | 3–5 s |

The shipped `.wav` files are silent placeholders. To use MP3s, add the `.mp3` files
and change the `src` values in `src/config/audio.ts` to match.

## What is already built without assets

- **Palace doors:** carved CSS doors with 3D swing animation (GSAP). No image needed.
  An image overlay for the doors is not wired yet.
- **Turmeric splash and marigold bursts:** generated in CSS and GSAP.
- **Rose petals and golden particles:** canvas and CSS.
- **Marigold garlands:** SVG.
- **Lotus with golden aura and brass bowl:** SVG fallbacks, shown until real images are added.

## Royal gate (welcome screen)

- `public/images/palace-doors.png`: the open gate photo supplied by the client (360×652). Used as the base layer and the blurred backdrop.
- `public/images/palace-doors-closed.png`: the same gate with the doors shut. Generated from the photo by mirroring the inner door strip into the gap. Replace it with a real closed-door photo at the same aspect ratio (a higher resolution, around 1080×1956, looks much sharper on phones). The door panels are cut from this file, so keep the doors in the same positions.
- Overview background: the blurred palace photo is reused for now. For a richer look, add a venue photo as `public/images/venue-overview.png` (provided, 1536×1024). Used as the full-screen blurred background.
