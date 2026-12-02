<img src="assets/icon.png" width="96" align="right" />

# ASD Buddy

A private, on-device tracker for parents of autistic kids: sleep, vitals, bowel movements, daily check-ins, a smoothie
nutrient builder, a supplement library with automatic titration, and a timed protocol runner (with ON/OFF pulse days and
dose reminders) — on Android and iPhone from one codebase.

It started as two Home Assistant dashboards for my son. This app gives other parents the same tools without needing a
home server.

<p>
  <img src="docs/screenshots/02-today.png" width="200" />
  <img src="docs/screenshots/05-protocol-active.png" width="200" />
  <img src="docs/screenshots/03-food.png" width="200" />
  <img src="docs/screenshots/11-smoothie-nutrients.png" width="200" />
</p>

> **Not medical advice.** The supplement library and the example Clostridia protocol come from one family's
> practitioner-guided plan. They're included as examples. Talk with your child's clinician before starting, stopping or
> changing anything, and edit doses to match what they prescribe.

## Features

| Area | What it does |
| --- | --- |
| **Today** | One-tap tiles (stool, leak, food, repeat smoothie, sleep, vitals, milestones), the gut-load meter, protocol status (week, phase, ON/OFF day) with the next doses, sleep vs goal, mood, nutrient progress and daily supplement check-offs. |
| **Gut load** | Every food and supplement has a gut-load score per portion and an effect window (e.g. apple 8 pts, 2–10 h). Rolling 4 / 6 / 12 / 24-hour loads with green/amber/red zones, a Calm / Watch / High risk level, what's "acting now" and what's coming up. Scores start as FODMAP-based estimates and are editable (long-press a food). |
| **Bowel tracker** | Stools (Bristol 1–7, color with a warning for black/red/pale, size, mucus/undigested/greasy/pain/accident) and leaks / wet farts with severity. Flags possible **overflow** when a leak follows a hard (type 1–2) stool within 48 h. 7-day charts. |
| **Gut insights** | For every food and supplement logged, compares how often stools 6–48 h later were hard or loose versus all other stools. Also compares pulse ON vs OFF days, and 2 weeks before vs after each supplement start. |
| **Sleep** | Bedtime, wake time, night wakings, time awake, naps, quality; % of nightly goal and 4- / 8-night averages. |
| **Vitals** | Blood pressure (with how cooperative the reading was), heart rate, SpO₂, temperature, weight, height, water intake. A new weight updates the profile weight used for mg/kg ranges. |
| **Food log** | ~40 everyday foods by category with portion sizes (¼× – 3×), plus your own foods with a gut score. |
| **Daily check-in** | Mood plus tags such as meltdown, stimming, red ears, rash, possible die-off, new words. |
| **Smoothie builder** | Foods (USDA values) and supplement powders/drops (label values). Totals ~38 nutrients against age-based RDA/AI and upper limits. Save recipes and log them, so they count toward daily totals and the trigger finder. Custom ingredients. |
| **Daily totals** | Adds up every vitamin, mineral and nutraceutical for a planned day (daily supplements + chosen smoothies) or for today as logged. Each nutrient shows the amount, % or multiple of the RDA/AI, how far it is over the RDA, and whether it's over the upper limit (UL) — with supplement-only ULs (magnesium, niacin, vitamin E) and the folic-acid-only folate UL applied correctly. Tap a nutrient to see which products it comes from. Weight-based therapeutic ranges for carnitine, CoQ10 and PQQ. |
| **Reference values** | Full DRI table (RDA/AI and UL) for 0–6 mo through adults, split by sex from age 9, for ~35 nutrients; protein RDA from body weight. |
| **Supplement library** | ~30 supplements with product, serving, target range, week-by-week titration tables, what to watch for, and tips. mg/kg ranges are calculated from the child's weight. |
| **Daily supplements** | Pick supplements and start dates; the AM/PM dose steps up automatically each titration week. |
| **Protocol runner** | Templates with phases, continuous or pulse (e.g. 1 ON / 2 OFF) schedules, per-day titration, dose times, spacing rules, milestones and lab markers. Day-by-day checklist, manual ON/OFF override, adherence, and local notifications at each dose time. |
| **Lab results** | Track OAT markers like HPHPA and 4-cresol over time. |
| **Backup & export** | Full JSON backup/restore (move phones) and CSV exports to share with a doctor. |

Everything is stored on the phone (AsyncStorage). There are no accounts, servers or analytics.

### Included protocol template

**Clostridia — Hybrid Pulse Protocol (10 weeks):** a Woeller-style pulse combined with NAC, Allimax and black seed oil.

- Week 1: continuous — Biocidin titrated 1 → 4 drops twice daily (by day), NAC 300 mg twice daily
- Week 2: continuous — Biocidin + LSF, NAC, Allimax added 15 min after Biocidin
- Weeks 3–10: pulse 1 day ON / 2 days OFF; black seed oil mixed into Allimax on ON days
- Week 5+: Smidge + Culturelle LGG at bedtime every day
- Binder, vitamins, collagen and S. boulardii continue every day
- OAT retest at week 8 (option at week 6), final assessment at week 10

Templates live in [`src/data/protocols.ts`](src/data/protocols.ts) — add your own by following the same shape.

## Install on a phone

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
src/lib/          protocol engine, insights, nutrition math, reminders, backup
__tests__/        unit tests
```

## Support

If this helps your family, you can [buy me a coffee](https://buymeacoffee.com/jakeshake).

## License

MIT

## Two editions

- **ASD Buddy** (sideload APK, `.github/workflows/android-apk.yml`): the full app, including the example Clostridia protocol, dose calculators and the supplement guide.
- **ASD Companion** (Google Play, `.github/workflows/play-aab.yml`): the same code built with `EXPO_PUBLIC_EDITION=play` and `APP_VARIANT=play`. It is a tracker — it never suggests a dose; amounts are typed in by the parent. Own package id (`com.jakeshake.asdcompanion`), no network/notification/storage permissions. Store text, form answers and a privacy policy are in `docs/play-store/`.
