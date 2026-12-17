# When the town takes flight

**Production build [c965fec](../RELEASE.md) · 17 December 2026**

Chromium on an Apple M5 Pro, ANGLE Metal. The phone layouts use Chromium touch emulation. All three layouts ran on that Mac.

Kitewick drew up to 4.01 million triangles at the 95th percentile during desktop flight. The CPU spent 4.4 ms or less per frame at the 95th percentile in all twelve samples. GPU time was over 16.7 ms at the same percentile in nine of them. The slowest GPU tail here came from inside the inn in landscape. Start by measuring what stays visible through the inn walls and under the deck. Preserve the residents, flight paths and their shadows in open views.

## Frame time with the HUD on

Click a scene to see the end of the sample. The frame interval runs from one game update to the next. CPU includes rendering submission. GPU covers the engine render call using a WebGL elapsed-time query every 17 frames when available. These timings overlap. Adding them would double-count work. The probe recorded **11,370 frames** and **667 GPU readings** within the named intervals. Timings are milliseconds.

| Layout | Scene | Frames | Interval median | Interval p95 | CPU p95 | GPU p95 | GPU samples | Draws p95 | Triangles p95 | Trace |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Desktop | [Market street](perf/stages-c965fec-desktop/street.webp) | 721 | 16.7 | 17.2 | 4.2 | 21.18 | 42 | 407 | 3,398,380 | [raw](perf/stages-c965fec-desktop/street.json.gz) |
| Desktop | [Plum rally](perf/stages-c965fec-desktop/inn.webp) | 478 | 16.7 | 17.2 | 3.9 | 20.14 | 28 | 279 | 2,713,908 | [raw](perf/stages-c965fec-desktop/inn.json.gz) |
| Desktop | [Kitewick sailing](perf/stages-c965fec-desktop/launch.webp) | 961 | 16.7 | 17.2 | 4.4 | 20.90 | 56 | 563 | 4,010,823 | [raw](perf/stages-c965fec-desktop/launch.json.gz) |
| Desktop | [Crown fight](perf/stages-c965fec-desktop/fight.webp) | 1,305 | 16.1 | 22.5 | 2.6 | 17.01 | 77 | 224 | 1,093,391 | [raw](perf/stages-c965fec-desktop/fight.json.gz) |
| Portrait | [Market street](perf/stages-c965fec-portrait/street.webp) | 720 | 16.6 | 22.9 | 3.2 | 17.20 | 42 | 350 | 3,112,571 | [raw](perf/stages-c965fec-portrait/street.json.gz) |
| Portrait | [Plum rally](perf/stages-c965fec-portrait/inn.webp) | 482 | 16.7 | 22.9 | 3.1 | 16.35 | 28 | 235 | 2,492,795 | [raw](perf/stages-c965fec-portrait/inn.json.gz) |
| Portrait | [Kitewick sailing](perf/stages-c965fec-portrait/launch.webp) | 1,333 | 16.7 | 17.2 | 4.0 | 21.12 | 78 | 476 | 3,539,524 | [raw](perf/stages-c965fec-portrait/launch.json.gz) |
| Portrait | [Crown fight](perf/stages-c965fec-portrait/fight.webp) | 1,425 | 16.7 | 17.2 | 2.6 | 21.55 | 84 | 205 | 1,081,253 | [raw](perf/stages-c965fec-portrait/fight.json.gz) |
| Landscape | [Market street](perf/stages-c965fec-landscape/street.webp) | 721 | 16.6 | 19.4 | 3.2 | 16.32 | 42 | 392 | 3,420,238 | [raw](perf/stages-c965fec-landscape/street.json.gz) |
| Landscape | [Plum rally](perf/stages-c965fec-landscape/inn.webp) | 481 | 16.6 | 20.1 | 3.2 | 22.08 | 28 | 284 | 2,688,178 | [raw](perf/stages-c965fec-landscape/inn.json.gz) |
| Landscape | [Kitewick sailing](perf/stages-c965fec-landscape/launch.webp) | 1,339 | 16.0 | 22.8 | 4.2 | 19.51 | 79 | 590 | 4,165,150 | [raw](perf/stages-c965fec-landscape/launch.json.gz) |
| Landscape | [Crown fight](perf/stages-c965fec-landscape/fight.webp) | 1,404 | 16.7 | 22.9 | 2.7 | 14.57 | 83 | 225 | 1,185,043 | [raw](perf/stages-c965fec-landscape/fight.json.gz) |

## What ran

- Desktop used 1440 × 900 at DPR 1. Portrait used 402 × 874 at DPR 2 and landscape used 874 × 402 at DPR 2. Each scenario ran alone at normal speed. The game controlled resolution. See the traces for drawing buffer dimensions, quality tier and timestamps.
- The [probe](../../../tools/playtest/perf/stages.mjs) set starting positions, equipment and quest flags through the media harness. These are performance fixtures. The [journeys](route/index.html) used fresh profiles and touch input.
- All twelve shop and market actors were loaded and enabled at every street and inn sample. Eight to eleven were in the street camera’s frustum, two to five inside. The inn run traded the rally back and forth. The sailing window begins at engine departure and ends on arrival or the end marker. The Crown encounter ran phase three with live combat after setup.
- The 15 missing icon requests in this capture each produced a network and console entry. The static icon shipped in 2559bf3. Two Web Audio warnings preceded user activation. There were no recorded script exceptions. The [sound report](../SOUND.md) includes audio output checks.
- These short runs include uneven pacing. A 16.7 ms median on the Mac cannot establish sustained 60 fps on a phone. A warm iPhone 17 Pro running Safari, actual finger reach, battery behaviour, long-session memory and device speaker output remain open.

## Reproduce

From the project root, use the locked dependencies and serve a production build from a spare local port. Run one group at a time with the project’s browser helper installed. The build name labels the data. Check the actual served revision first.

```sh
pnpm build
pnpm preview --host 127.0.0.1 --port 4173 --strictPort
```

In a second terminal use a separate destination per build.

```sh
revision=$(git rev-parse --short HEAD)
for layout in desktop portrait landscape
do
  for group in market motion
  do
    node tools/playtest/perf/stages.mjs "$layout" "$group" 4173 "$revision" "/tmp/reach-perf-$revision" || exit 1
  done
done
python3 tools/playtest/perf/analyse.py "/tmp/reach-perf-$revision"
```

To check the printed numbers without launching the game, copy the [stored traces](perf) to a temporary folder and run the same parser. The [frame sampler](../../../tools/playtest/perf/probe.js) documents the 15 values in each row. The [parser](../../../tools/playtest/perf/analyse.py) only includes rows between scene markers and selects the nearest observed rank for each percentile.

```sh
sample=$(mktemp -d)
cp -R docs/look/release/perf/stages-* "$sample/"
python3 tools/playtest/perf/analyse.py "$sample"
```

See the [earlier performance record](../PERFORMANCE.md) for startup, dynamic quality and gear changes across development.
