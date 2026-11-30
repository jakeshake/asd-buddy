# Buddy Tracker

A private, on-device tracker for parents of autistic kids: sleep, vitals, bowel movements, daily check-ins, a smoothie
nutrient builder, a supplement library with automatic titration, and a timed protocol runner (with ON/OFF pulse days and
dose reminders) — on Android and iPhone from one codebase.

It started as two Home Assistant dashboards for my son. This app gives other parents the same tools without needing a
home server.

<p>
  <img src="docs/screenshots/02-today.png" width="200" />
  <img src="docs/screenshots/05-protocol-active.png" width="200" />
  <img src="docs/screenshots/07-bowel-form.png" width="200" />
  <img src="docs/screenshots/11-smoothie-nutrients.png" width="200" />
</p>

> **Not medical advice.** The supplement library and the example Clostridia protocol come from one family's
> practitioner-guided plan. They're included as examples. Talk with your child's clinician before starting, stopping or
> changing anything, and edit doses to match what they prescribe.

## Features

| Area | What it does |
| --- | --- |
| **Today** | Quick-log buttons, protocol status (week, phase, ON/OFF day), the next doses to give, last night's sleep, today's stools and mood, nutrient progress, and daily supplement check-offs. |
| **Bowel tracker** | Bristol type 1–7, color (with a warning for black/red/pale), size, mucus/undigested/greasy/pain/accident flags, notes. 7-day charts. |
| **Gut insights** | For every food and supplement logged, compares how often stools 6–48 h later were hard or loose versus all other stools. Also compares pulse ON vs OFF days, and 2 weeks before vs after each supplement start. |
| **Sleep** | Bedtime, wake time, night wakings, time awake, naps, quality. |
| **Vitals** | Weight, height, temperature, heart rate, SpO₂. A new weight updates the profile weight used for mg/kg ranges. |
| **Daily check-in** | Mood plus tags such as meltdown, stimming, red ears, rash, possible die-off, new words. |
| **Smoothie builder** | Foods (USDA values) and supplement powders/drops (label values). Totals ~38 nutrients against age-based RDA/AI and upper limits. Save recipes and log them, so they count toward daily totals and the trigger finder. Custom ingredients. |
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
