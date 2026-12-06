<img src="assets/icon.png" width="96" align="right" />

# ASD Buddy

**A private tracker for parents of autistic kids** — sleep, bowel and gut load, vitals, milestones, a smoothie
and supplement nutrient builder, and a timed protocol runner with a folinic acid titration calculator. No accounts, no
cloud, no analytics: everything stays on your phone, or syncs with a server you run yourself.

It started as two Home Assistant dashboards I built for my own son. This app gives other parents the same tools
without needing a home server.

<p>
  <img src="docs/screenshots/today.png" width="170" />
  <img src="docs/screenshots/protocol.png" width="170" />
  <img src="docs/screenshots/folinic.png" width="170" />
  <img src="docs/screenshots/smoothie.png" width="170" />
</p>
<p>
  <img src="docs/screenshots/totals.png" width="170" />
  <img src="docs/screenshots/milestones.png" width="170" />
  <img src="docs/screenshots/supplements.png" width="170" />
  <img src="docs/screenshots/sleep.png" width="170" />
</p>

<p>
  <img src="docs/screenshots/my-menu.png" width="170" />
  <img src="docs/screenshots/kid-foods.png" width="170" />
  <img src="docs/screenshots/water.png" width="170" />
  <img src="docs/screenshots/constipation.png" width="170" />
</p>

*Screenshots use made-up demo data.*

## Two looks

Pick how the app looks under **More → Look**. The choice is saved per device, so your phone and your computer can differ. Your data is the same either way.

- **Toy Box** is the original: chunky, playful and bright, with emoji icons.
- **Pebbles** is smooth, soft and calm, with drawn icons, rounder cards and a gut-score badge on every food.

<p>
  <img src="docs/screenshots/pebbles-today.png" width="170" />
  <img src="docs/screenshots/pebbles-my-menu.png" width="170" />
  <img src="docs/screenshots/look-picker.png" width="170" />
</p>

## Download (Android, sideload)

**[Get the latest APK from Releases](../../releases/latest)** (build 9 and newer).

- **Android only for now.** There is no iPhone build yet.
- **It is sideloaded, not on Google Play.** Download the `.apk` on your phone, open it, and allow "install unknown apps"
  for your browser or file manager when Android asks. Updates are the same: install the newer APK over the old one and
  your data stays.
- **A stripped-down version is headed to the Google Play store soon, as *ASD Companion*.** It is a pure tracker: it
  drops the Clostridia protocol, the folinic acid calculator, dose suggestions and the supplement guide, and you
  enter any amounts yourself. **This repo's ASD Buddy is the full version** with all of those included.

## On a computer (Docker / Unraid)

The optional **home server** is a small Docker container (`ghcr.io/jakeshake/asd-buddy`) that serves the same app to a
computer browser, with a wider layout, and keeps it synced with your phone. Your data stays on your own machine.

<p>
  <img src="docs/screenshots/computer-today.png" width="400" />
  <img src="docs/screenshots/computer-log.png" width="400" />
</p>
<p>
  <img src="docs/screenshots/computer-insights.png" width="400" />
</p>

- **Type on a real keyboard.** Log and review at the desk; entries show up on the phone while the app is open.
- **Works offline on the phone.** It syncs when the app is opened, shortly after a change, and periodically while open.
- **Protected by a sync key,** generated on first start (or set your own). The server keeps automatic backups.
- **One container per family.** It speaks plain HTTP: keep it on your home network, or put HTTPS or a VPN in front of it.

Quick start:

```bash
docker run -d --name asd-buddy -p 8420:8420 -v /path/to/data:/data --restart unless-stopped ghcr.io/jakeshake/asd-buddy:latest
docker logs asd-buddy   # shows the sync key
```

Then open `http://<server-ip>:8420`, enter the key, and on the phone go to **More → Home server sync**.
Full instructions, including **Unraid**, are in the [home server guide](docs/home-server.md).

## Why it's useful

- **One place for the daily picture.** Today shows the gut-load meter, sleep vs goal, mood, nutrient progress, supplement
  check-offs and the next protocol dose at a glance.
- **Quick food logging for picky eaters.** About 180 foods, including everyday kid foods, with estimated gut scores.
  Star the ones your child actually eats and the food log opens to that short **My menu**.
- **Check whether low fluids could be part of constipation.** Track water and drinks against an age-based goal; for hard
  stools the app shows whether fluids, fiber or binding foods looked off in the days before. A pattern, not a diagnosis.
- **Find triggers with data, not memory.** Gut insights compare stools 6–48 h after each food and supplement against
  all other stools, pulse ON vs OFF days, and before vs after each supplement start.
- **Run a protocol without losing track.** Day-by-day checklists, ON/OFF pulse days, dose reminders and adherence
  instead of a paper schedule.
- **Titrate carefully.** The folinic acid calculator turns weight and mg/kg into drops per day, split AM/PM, with
  a 14-day check-off.
- **Know what's going in.** The smoothie builder and Daily Totals add up ~38 nutrients against age-based RDA/AI and
  upper limits, flag anything over (iron, magnesium and so on), and show a methyl load for families limiting methyl donors.
- **Bring something useful to the clinician.** CSV exports and a full JSON backup.
- **Private by design.** No accounts, no cloud, no tracking. Sync is off unless you point it at your own server.

## Highlights of the full version

- **Clostridia — Hybrid Pulse Protocol** (8–12 weeks you choose): phases, titration by day, pulse ON/OFF schedule,
  spacing rules, dose reminders, a plan and shopping list, and a guide.
- **Folinic acid titration calculator:** starter drops (1, 2, 3, 5), then a full dose at 0.5 / 1.0 / 2.0 mg/kg split
  AM/PM, drop-strength setting, B12 note, what to watch for, food rules and next-stage notes.
- **Smoothie templates** modeled on a methyl-limiting plan, editable ingredient by ingredient, with supplements as
  ingredients.
- **Supplement library** (30+ products including label-exact multivitamins and gummies) with weight-based ranges and
  Clark's-rule scaling where no pediatric dose exists.
- **Constipation signal:** a banner and bowel-form tip when stools run hard or none is logged for 48 h.
- **Milestones tracker** for social, language, play and thinking skills.

> **Not medical advice.** ASD Buddy is a tracking tool. The supplement library and the example protocols come from one
> family's practitioner-guided plan and are included as examples only. Talk with your child's clinician before
> starting, stopping or changing anything, and edit amounts to match what they prescribe. It is not a medical device.

## Everything it does

| Area | What it does |
| --- | --- |
| **Today** | One-tap tiles (stool, leak, food, repeat smoothie, sleep, vitals, milestones), the gut-load meter, protocol status (week, phase, ON/OFF day) with the next doses, sleep vs goal, mood, nutrient progress and daily supplement check-offs. |
| **Gut load** | Every food and supplement has a gut-load score per portion and an effect window (e.g. apple 8 pts, 2–10 h). Rolling 4 / 6 / 12 / 24-hour loads with green/amber/red zones, a Calm / Watch / High risk level, what's "acting now" and what's coming up. Scores start as FODMAP-based estimates and are editable (long-press a food). |
| **Bowel tracker** | Stools (Bristol 1–7, color with a warning for black/red/pale, size, mucus/undigested/greasy/pain/accident) and leaks / wet farts with severity. Flags possible **overflow** when a leak follows a hard (type 1–2) stool within 48 h. 7-day charts. |
| **Gut insights** | For every food and supplement logged, compares how often stools 6–48 h later were hard or loose versus all other stools. Also compares pulse ON vs OFF days, and 2 weeks before vs after each supplement start. |
| **Sleep** | Bedtime, wake time, night wakings, time awake, naps, quality; % of nightly goal and 4- / 8-night averages. |
| **Vitals** | Blood pressure (with how cooperative the reading was), heart rate, SpO₂, temperature, weight, height, water intake. A new weight updates the profile weight used for mg/kg ranges. |
| **Food log** | About 180 foods, including kid staples (nuggets, fries, pizza, mac and cheese, juice boxes), with portion sizes (¼× – 3×) and estimated gut scores, plus your own foods. **My menu** shows only the foods your child eats. |
| **Water & drinks** | One-tap water logging; milk, juice, popsicles and soup count too. Drink goal by age (editable). Hard or infrequent stools show whether low fluids, low fiber or binding foods turn up in the logs, and insights compare hard stools after low-fluid days. |
| **Daily check-in** | Mood plus tags such as meltdown, stimming, red ears, rash, possible die-off, new words. |
| **Smoothie builder** | Foods (USDA values) and supplement powders/drops (label values). Totals ~38 nutrients against age-based RDA/AI and upper limits. Save recipes and log them, so they count toward daily totals and the trigger finder. Custom ingredients. |
| **Daily totals** | Adds up every vitamin, mineral and nutraceutical for a planned day (daily supplements + chosen smoothies) or for today as logged. Each nutrient shows the amount, % or multiple of the RDA/AI, how far it is over the RDA, and whether it's over the upper limit (UL) — with supplement-only ULs (magnesium, niacin, vitamin E) and the folic-acid-only folate UL applied correctly. Tap a nutrient to see which products it comes from. Weight-based therapeutic ranges for carnitine, CoQ10 and PQQ. |
| **Reference values** | Full DRI table (RDA/AI and UL) for 0–6 mo through adults, split by sex from age 9, for ~35 nutrients; protein RDA from body weight. |
| **Supplement library** | ~30 supplements with product, serving, target range, week-by-week titration tables, what to watch for, and tips. mg/kg ranges are calculated from the child's weight. |
| **Daily supplements** | Pick supplements and start dates; the AM/PM dose steps up automatically each titration week. |
| **Protocol runner** | Templates with phases, continuous or pulse (e.g. 1 ON / 2 OFF) schedules, per-day titration, dose times, spacing rules, milestones and lab markers. Day-by-day checklist, manual ON/OFF override, adherence, and local notifications at each dose time. |
| **Lab results** | Track OAT markers like HPHPA and 4-cresol over time. |
| **Backup & export** | Full JSON backup/restore (move phones) and CSV exports to share with a doctor. |

Everything is stored on the phone. There are no accounts or analytics, and nothing leaves the phone unless you turn on
[home server sync](docs/home-server.md).

### Included protocol template

**Clostridia — Hybrid Pulse Protocol (10 weeks):** a Woeller-style pulse combined with NAC, Allimax and black seed oil.

- Week 1: continuous — Biocidin titrated 1 → 4 drops twice daily (by day), NAC 300 mg twice daily
- Week 2: continuous — Biocidin + LSF, NAC, Allimax added 15 min after Biocidin
- Weeks 3–10: pulse 1 day ON / 2 days OFF; black seed oil mixed into Allimax on ON days
- Week 5+: Smidge + Culturelle LGG at bedtime every day
- Binder, vitamins, collagen and S. boulardii continue every day
- OAT retest at week 8 (option at week 6), final assessment at week 10

Templates live in [`src/data/protocols.ts`](src/data/protocols.ts) — add your own by following the same shape.

## Build it yourself

The app is built with [Expo](https://expo.dev) (SDK 58, React Native, Expo Router).

### Android (easiest to share)

**Download:** the newest APK is always on the [latest release](../../releases/latest). GitHub Actions builds one on every push to `main` (`.github/workflows/android-apk.yml`).

To build your own with Expo's cloud instead:

```bash
npm install
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

EAS builds in the cloud and gives you a link to an `.apk`. Send that link to the other parent; they open it on their
phone and allow "install unknown apps". No Play Store needed.

### iPhone

Apple doesn't allow sideloading, so an iPhone install needs an [Apple Developer account](https://developer.apple.com/programs/)
($99/year). Then either:

- **TestFlight** (recommended): `npx eas-cli@latest build -p ios --profile production` then
  `npx eas-cli@latest submit -p ios`, and invite the other parent as a tester; or
- **Ad hoc**: register their device with `npx eas-cli@latest device:create`, then build with `--profile preview`.

### Develop locally

```bash
npm install
npx expo start          # scan the QR code with a development build or Expo Go
npm test                # protocol engine, trigger finder, nutrition and titration tests
npm run typecheck
```

## Updating the supplement data

The titration tables come from a supplement spreadsheet (`Titration Data` sheet: one row per supplement/field/value).
Regenerate them with:

```bash
python3 tools/gen_supps.py path/to/guide.xlsx src/data/titration.generated.json
```

The script removes child-specific numbers; weight-based doses are recalculated in the app from the profile weight.

## Project layout

```
src/app/          screens (Expo Router — every file is a route)
src/components/   shared UI
src/data/         supplement library, ingredients, nutrients/RDAs, protocol templates
src/lib/          protocol engine, insights, nutrition math, reminders, backup, sync
server/           home server (web app + sync API, no dependencies)
__tests__/        unit tests
```

## Two editions

- **ASD Buddy** (sideload APK, `.github/workflows/android-apk.yml`): the full app described above.
- **ASD Companion** (Google Play, `.github/workflows/play-aab.yml`): the same code built with
  `EXPO_PUBLIC_EDITION=play` and `APP_VARIANT=play`. It never suggests a dose; amounts are typed in by the parent.
  No home server sync. Own package id (`com.jakeshake.asdcompanion`), no network, notification or storage permissions. Store text, form
  answers and the privacy policy are in `docs/play-store/`.

## Support

If this helps your family, you can [buy me a coffee](https://buymeacoffee.com/jakeshake) ☕

## License

MIT
