# Adaptive stellar activity

## 9 December Atlas refinement

The production Atlas now extends this coordinator through `atlas-activity.js`; [the current implementation record](ATLAS_REFINEMENT.md) documents its parameters and pending acceptance. Enhanced is the default: fresh-visible initial opportunities, age-dependent 10–16 / 16–24 / 24–38 / 38–65 / 65–120 second intervals, bounded population-dependent concurrency, 80% halo gain, 35% radius gain and soft Ink pigment diffusion. Deliberate opening persists acknowledgment without resetting activity age. The collective renderer preserves weighted core radii, with visual compositing differences requiring review.

The sections below describe the preceding adaptive reference and the raw `STELLAR` configuration retained by the existing laboratory. Their 8-second / 20-per-minute / two-pulse values are **not the new production Atlas defaults**. This reference was already faster than the original 28-second implementation. The refinement is not a universal recurrence-speed increase; its intended improvements are prominence, initial perceptibility and density-aware staggering. Existing event qualification, cooldown, deduplication, real-time decay, ambient isolation and reduced-motion safeguards continue to apply.

The Atlas preserves durable Chart and qualifying Rediscovery timestamps. A viewport coordinator gives each eligible Spark an independent seeded phase and waiting period, while controlling the overall amount of light. No animation frame or deadline is saved into the collection. Existing node proportions, coordinates, relationship calculations, privacy and Garden weights are unchanged.

## Two independent layers

Night Sky has experimental core-only ambient scintillation: up to 3% relative brightness variation, independent smooth phases, approximately one to four second periods, attenuated by distance and projected density. It adds no halo or size change. It is suppressed around meaningful activity and selection; Ink and reduced motion disable it. `ambientEnabled` and `ambientVariation` independently control this layer in `src/stellar-activity.js`.

Meaningful activity still requires a real Chart or qualifying Rediscovery. Visits, startup, reload, import, recovery and routine model processing cannot create or refresh events. Existing cooldown, deduplication and Thread qualification rules remain. `meaningfulEnabled` independently controls this layer. Twinkles average 3.2 seconds, vary by ±20%, peak around 24–32% of their duration and settle smoothly. Core brightness increases by at most 26% of intrinsic luminosity before age, distance, density and the opacity ceiling. Selected Sparks keep steady emphasis.

## Timing and budgets

For each actually visible eligible Spark:

```
strength = initialStrength × 2^(-elapsedHours / 24)
nominalRate = strength × distanceFrequencyFactor / 8
budgetScale = min(1, (20 / 60) / sum(nominalRate))
effectiveRate = nominalRate × budgetScale
```

Zero sums are handled explicitly. Normalization only decreases rates. An isolated fresh Spark at reference close distance has a nominal 8-second mean; after 24/48/72 hours the means are 16/32/64 seconds. Three reference-distance fresh Sparks approach one scene event per three seconds. Five or fifty active Sparks share the same scene ceiling rather than increasing it. Mid-distance frequency is 80% of the close reference, so an isolated fresh Spark there has a 10-second nominal mean. Actual waits can be longer because of density, overlap or simultaneous-event constraints. Seven-day events become dormant.

Independent waiting thresholds are seeded between 50–150% of the current mean. Startup begins at independently seeded partial phases, avoiding a long initial silence in larger collections. A shared allowance refills at no more than 20/60 starts/second and holds at most two opportunities, preventing those partial phases from creating a startup burst. It does not create events when no Spark is due. No more than two prominent twinkles run at once.

Rate progress survives ordinary camera and component updates, including viewport exits and returns. Hidden/inactive Atlas views suspend the scheduler; expired work is discarded, never replayed. An unexpectedly late wake also discards missed progress. Waiting competitors retain at most one pending opportunity each, with longest-deferred priority and seeded tie breaking. High significance cannot monopolize the schedule.

## Distance, density and appearance

Actual camera-to-Spark distance is normalized using the existing scene scale. Smooth close/mid/far multipliers are 100/65/25% for meaningful core intensity, 100/80/50% for frequency, and 100/50/15% for halo opacity. Beyond the existing distant visibility range effects fade out. Halo and core multipliers are separate, avoiding accidental double attenuation.

Projected screen coordinates feed a bounded neighborhood lookup, including neighboring spatial bins. Only one prominent halo is scheduled within 52 CSS pixels; spatially separated events can overlap in time. Baseline surrounding node density attenuates atmospheric effects. When camera movement brings existing events together, the newer competing effect settles over 350 ms. The existing soft four-point distant shape remains; it has reduced intensity at a distance and fades away nearby. No new starburst geometry or extra bloom layer is introduced.

Halos retain their soft radial texture and 22 CSS pixel maximum radius. Cores retain the existing 9 CSS pixel perspective cap. Transient light strengthens the same halo rather than creating additive sprites. Between pulses, at most two eligible Sparks retain restrained relevance halos, subject to the same local separation. Ink uses the existing charcoal treatment; reduced motion uses bounded static relevance emphasis with no pulsing or ambient animation. One shared minute wake refreshes static age attenuation without a continuous draw loop.

## Rendering and development review

The existing Three.js meshes, shared geometry/textures, demand loop and single wake timer remain. Projection and density results are reused while camera, viewport and scene inputs are unchanged. Ambient-only Night Sky drawing is capped at 20 Hz; meaningful pulses and navigation use the existing animation loop. Ink with no animated events, reduced motion, hidden pages and inactive Atlas views sleep. There are no per-Spark timers, animation-related React state updates or new production dependencies.

Run `npm run dev`, then open `/dev/stellar`. The development-only laboratory compares the frozen 28-second renderer with the adaptive renderer on the same synthetic data, timestamps, dimensions and linked cameras. Controls cover count/eligibility, age, Chart/Rediscovery mix, concentration/depth, distance, duration, fresh interval, half-life, halo intensity/radius, ambient strength, scene rate, concurrency, density, theme and reduced motion. Presets include sparse, three/thirteen/twenty/fifty active, aging, Rediscovery, depth overlap, bulk Chart and quiet import. Simulated time and activity never read or write the real collection. Production builds exclude the laboratory and frozen comparison renderer. The deployment gate rejects a dedicated synthetic laboratory sentinel if it is ever packaged. The laboratory initially follows system reduced motion; its explicit controls permit isolated developer experiments.

## Verification and evidence

`npm run verify:stellar-scheduling` runs 30 deterministic scenarios, each with 30 simulated minutes at 100 ms resolution. It records actual accepted starts, peak simultaneous activity and per-Spark opportunity counts for 1/3/5/13/20/50 eligible Sparks at 0/24/48/72/168 hours. [JSON](evidence/stellar-adaptive-scheduling.json) and [CSV](evidence/stellar-adaptive-scheduling.csv) are reproducible, synthetic scheduling evidence, not resource benchmarks.

`npm test` covers rates, decay, cutoffs, smooth distance/envelopes, seeded independence, sustained budgets, fair local deferral, suspension, empty scenes, stable camera progress, ambient bounds and accessibility preferences, alongside existing persistence, privacy and relationship tests. `npm run test:stellar` runs real Three.js and application regressions in Chromium, Firefox and Windows WebKit, with identical-scene comparative recordings in Chromium. Rendering fixtures advance the actual coordinator rather than predicting peaks with the superseded clock.

The laboratory reports browser CPU render-submission p50/p95 and observed event starts. Short visual samples have startup variance and cannot establish long-run rates; the sustained simulations supply that check. Browser viewport emulation is separate from physical-phone testing. CPU submission times do not measure GPU completion, power, thermal behavior or battery demand. Existing resource baselines remain unchanged; no new hardware/resource profiling is required for this refinement. Physical-device performance and prolonged viewing comfort remain owner/device review items.

Desktop [comparison measurements](evidence/stellar-adaptive-comparison.json) and [phone-sized browser measurements](evidence/stellar-adaptive-mobile.json) retain observed counts and CPU submission times. After running the visual suite and scheduling verifier, `npm run build:stellar-review -- <output-folder>` assembles the clips, stills and measurements into a standalone review page.

See the current entry in [ACCEPTANCE.md](../ACCEPTANCE.md) for executed checks and observed results.

The owner approved the 8-second / 20-per-minute configuration on 2026-12-06. This frequency adjustment changes timing only. Existing recorded clips and CPU figures document the earlier 12-second / 15-per-minute configuration; use the live laboratory for the approved configuration. Brightness, halos, duration, decay and concurrency are unchanged.

The owner-approved appearance applies `novaBrightness: 2` to the existing nova sprite, with opacity capped at one. This boosts the rays without altering stellar core luminosity, halos, geometry, age/distance/density factors or the 8-second / 20-per-minute timing. Existing recorded comparison clips precede this brightness adjustment.
