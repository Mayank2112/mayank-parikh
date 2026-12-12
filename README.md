# Wedding Invitation

An immersive, scene-based wedding invitation (Vite + React + TypeScript + Tailwind + GSAP).
Guests open a royal palace door, receive a blessing from Lord Ganesha, and move through the
celebrations. English, हिंदी and ગુજરાતી. Deploys as static files to S3 behind CloudFront.

## Local setup

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (ICS generator, countdown hook)
npm run build      # type-check + production build into dist/
npm run preview    # serve dist/ locally
```

## Editing the wedding

- **Scenes and events:** `src/config/weddingEvents.ts`. Each event is one object: title, blurb,
  date, start time, venue, theme, experience, music track and media. Set `date`, `startTime`
  or `venue` to `null` for "To be announced".
  - `experience: 'blessing'` gives the Ganesh-style glow and Om.
  - `experience: 'turmeric'` gives the bowl and turmeric splash.
  - `experience: 'celebration'` gives the generic marigold burst.
- **Couple, hosts, venue, family, invite URL:** `src/data/event.ts`.
- **Colours and palettes:** `src/config/themes.ts`.
- **Music and sound:** `src/config/audio.ts`.
- **Copy:** `src/i18n/locales/{en,hi,gu}.json` (UI and scene text). Event names live in the config.
- **Assets:** see [docs/ASSETS.md](docs/ASSETS.md) for what to supply, the sizes and durations.

To add a new experience type, add a branch in `src/App.tsx` (`SceneView`) and a component
that uses `EventScene`, or extend the `experience` behaviours in `EventScene.tsx`.

## Architecture

```
src/
  config/          weddingEvents (scenes), themes, audio tracks, asset helpers
  data/event.ts    couple, hosts, venue, family, invite URL
  experience/      ExperienceProvider: current scene, transitions, music state
  audio/           audioEngine: crossfades, first-gesture gating, sound effects
  components/
    experience/    InvitationScene, RoyalDoors, GaneshPujanScene, HaldiScene,
                   EventScene, MusicController, FlowerShower, GoldenParticles,
                   SceneTransition, EventNavigation, MediaLayer, Garland,
                   TurmericSplash, DetailsScene
    LoadingScreen, LanguageToggle, Venue, Family, SongRequests
  hooks/           useReducedMotion, useCountdown
  lib/             ics (calendar files), share, localize
  i18n/            i18next setup and locale files
public/            manifest, icons, images, video, music (copied as-is)
scripts/deploy.sh  build + S3 sync + CloudFront invalidation
```

Behaviour notes:
- Music starts only after the guest's first tap (on the doors, or the music button).
- Scenes transition with a golden flash. Reduced-motion users get instant cuts and no particles.
- Only the current scene is mounted, and the next scene's image is prefetched.
- A loading screen holds the first paint for critical assets only, with a 4-second cap.
- Every media file has a fallback, so the site works before any assets are added.

## Deploy to S3 + CloudFront

1. Create a private S3 bucket. Put CloudFront in front of it with Origin Access Control (OAC).
2. Create a CloudFront distribution with the default root object `index.html`, HTTPS only.
3. Set AWS credentials through the standard CLI chain. Never commit them.
4. Run:

   ```bash
   export S3_BUCKET=your-bucket-name
   export CLOUDFRONT_DISTRIBUTION_ID=EXXXXXXXXXXXX
   npm run deploy
   ```

The script runs `npm ci` and `npm run build`, syncs `dist/` with `--delete`, sets long cache
headers on hashed assets and `no-cache` on `index.html` and the manifest, then invalidates `/*`.
On Windows, run it from Git Bash or WSL.
