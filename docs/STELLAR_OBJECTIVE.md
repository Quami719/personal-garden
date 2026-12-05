\
\
\# Personal Garden — Ascendant Arc Branding & Stellar Activity\
\
\## 1. Objective\
\
Evolve the existing application's visual identity from a traditional digital garden toward a personal observatory: a living constellation of an individual's interests, memories, discoveries, and associations.\
\
Implement the approved Ascendant Arc branding suite, Chart browser capture iconography, and a restrained, distance-responsive stellar activity system within the existing 3D visualization.\
\
The application should communicate significance, newness, and emerging relationships through its visual behavior rather than conventional notifications.\
\
\*\*Design principles:\*\*\
\
\- Significance has a physical presence.\
\- The constellation should feel alive, but never busy.\
\- The application does not demand attention. It rewards curiosity.\
\- From afar, the user perceives the field. Up close, the user perceives the event.\
\
Review the existing application, README.md, ACCEPTANCE.md, and supplied branding assets before implementation.\
\
Do not replace working functionality or unnecessarily restructure the interface.\
\
\## 2. Visual direction\
\
The approved concept artwork establishes the general aesthetic and behavioral direction, but should not be interpreted as a literal interface implementation.\
\
The concept artwork intentionally exaggerates certain effects to communicate their purpose.\
\
The production application must be considerably more restrained.\
\
Preserve:\
\
\- Existing minimalist typography.\
\- Generous negative space.\
\- Monochromatic presentation.\
\- Unobtrusive navigation.\
\- Fine, semi-transparent connections.\
\- Existing camera controls.\
\- Organic spatial relationships.\
\- Existing Gallery functionality and dimensional transitions.\
\
Avoid:\
\
\- Decorative nebulae.\
\- Artificial background stars.\
\- Multicolored thematic clusters.\
\- Excessive bloom.\
\- Large lens flares.\
\- Heavy glowing outlines.\
\- Persistent animated backgrounds.\
\- Unnecessary sidebars or navigation elements.\
\- Conventional notification badges.\
\- Dashboard-like presentation.\
\
Every visible star should represent actual collected content. Every connection should represent an actual relationship.\
\
The constellation itself creates the atmosphere.\
\
\## 3. Branding implementation\
\
Apply the supplied luminous Ascendant Arc design suite across the application and supported browser integrations.\
\
\### Application identity\
\
Use the approved Ascendant Arc symbol:\
\
\- Four-point nova above a curved celestial horizon.\
\- Subtle warm ivory illumination.\
\- Restrained luminosity immediately surrounding the horizon.\
\- Near-black application icon background.\
\
The approved luminous application icon is the authoritative visual reference.\
\
Do not flatten the icon into a completely non-luminous graphic, exaggerate its illumination, alter its proportions, or introduce additional decorative elements.\
\
Use supplied production assets rather than recreating them.\
\
Apply the identity consistently to:\
\
\- Application header.\
\- Application icon.\
\- PWA manifest.\
\- Browser favicon.\
\- Installation experience.\
\- Native application assets, where applicable.\
\- Browser extension branding.\
\- Existing onboarding and example-collection interfaces.\
\
Preserve the tagline:\
\
\*A constellation of you.\*\
\
Ascendant Arc identifies the approved branding symbol. Do not assume that the application's formal name must change without explicit direction.\
\
\## 4. Chart capture identity\
\
Replace the previous sprout-based capture iconography with the approved Chart symbol.\
\
Chart consists of:\
\
\- A central four-point nova.\
\- A surrounding segmented lens.\
\- Four restrained interruptions in the surrounding ring.\
\- Consistent, delicate geometry.\
\
Use the supplied Chart and Charted assets.\
\
\### Interaction states\
\
\*\*Uncharted\*\*\
\
The segmented lens surrounds the central nova.\
\
\*\*Charting\*\*\
\
A brief, restrained transition communicates that capture is being processed.\
\
\*\*Charted\*\*\
\
The surrounding lens closes, or transitions to the approved Charted state, after successful persistence.\
\
Do not use green checkmarks, colored notification badges, or conventional success animations.\
\
Only communicate successful capture after the observation has been durably saved or acknowledged by the receiving application.\
\
Use concise, accessible action labels:\
\
\- Chart this page.\
\- Chart this image.\
\- Chart selected text.\
\- Chart a thought.\
\- Charted.\
\- Open your constellation.\
\
Preserve browser-controlled icon placement and existing platform limitations.\
\
Apply the branding to browser integrations that already exist. Do not expand this task into unsupported platform development.\
\
\## 5. Stellar visual language\
\
Separate the visual properties of each node into independent layers.\
\
\| Property | Meaning |\
\|---|---|\
\| Node size | Accumulated significance |\
\| Intrinsic luminosity | Established relationship strength and engagement |\
\| Transient twinkle | Recent capture or meaningful rediscovery |\
\| Halo | Heightened relevance or focused attention |\
\| Apparent luminosity | Visibility relative to camera distance |\
\| Connection opacity | Relationship strength |\
\| Temporary connection illumination | Newly emerged significant relationship |\
\
These properties must remain visually distinguishable.\
\
A newly charted observation is not necessarily more significant than an older observation.\
\
Transient activity must not modify the underlying relationship scores, item importance, spatial positioning, or Gallery weighting.\
\
\## 6. Established stars\
\
Established observations should form the majority of the constellation.\
\
In Night Sky mode:\
\
\- Render small, luminous points.\
\- Vary core luminosity according to established significance.\
\- Use restrained, soft-edged ambient illumination where appropriate.\
\- Preserve meaningful variation between stars.\
\
In Ink mode:\
\
\- Render charcoal or black points.\
\- Vary node size and opacity according to established significance.\
\- Preserve the appearance of a refined astronomical atlas or scientific illustration.\
\
Established stars should remain predominantly steady.\
\
Do not animate every node simply to make the scene feel alive.\
\
\## 7. Newly charted observations\
\
When an item is successfully captured, assign a temporary stellar activity state.\
\
New observations should occasionally produce a delicate twinkle, suggesting that something has recently entered the constellation.\
\
The effect should:\
\
\- Emerge gradually.\
\- Briefly increase luminosity.\
\- Settle naturally.\
\- Occur at irregular intervals.\
\- Use independent timing for each observation.\
\- Respond to camera distance.\
\- Diminish as the observation ages.\
\
Avoid continuous rhythmic pulsing, synchronized animation, rapid flashing, or dramatic changes in node size.\
\
A new observation should remain recognizable as the same node throughout its activity lifecycle.\
\
\## 8. Temporal decay\
\
Implement a continuous decay function for transient stellar activity.\
\
Use exponential decay as an initial approach:\
\
&#x20;   activity = initialActivity × 2^(-elapsedHours / halfLifeHours)\
\
Begin with a provisional half-life of approximately 24 hours.\
\
Expected behavior:\
\
\- Immediately after capture: most noticeable activity.\
\- First 24 hours: occasional, visible twinkling.\
\- Days 1–3: progressively quieter activity.\
\- Days 3–7: increasingly subtle indications of recency.\
\- Established state: transient activity becomes negligible.\
\
These intervals are visual tuning targets, not rigid product requirements.\
\
Decay should influence:\
\
\- Twinkle intensity.\
\- Twinkle frequency.\
\- Halo opacity.\
\- Temporary connection illumination.\
\
Activity must decay according to elapsed real time, including periods when the application is closed.\
\
Do not restart activity animations merely because the application reloads.\
\
\## 9. Rediscovery of older observations\
\
Introduce a temporary rediscovery state when a genuinely meaningful new relationship is established between observations.\
\
For example:\
\
An architectural photograph charted several months ago develops a strong visual relationship with a newly collected interface design.\
\
The older observation should temporarily regain a degree of stellar activity.\
\
This may include:\
\
\- A gentle, renewed twinkle.\
\- A restrained halo.\
\- Temporary emphasis of the newly established connection.\
\
The effect should encourage exploration of older content without generating a recommendation notification.\
\
\### Qualification rules\
\
Rediscovery should occur only when:\
\
\- A relationship is genuinely new or has strengthened materially.\
\- The relationship exceeds an appropriate significance threshold.\
\- The connection has sufficient supporting evidence.\
\- The observation has not recently received the same rediscovery effect.\
\
Use existing relationship scores and evidence wherever possible.\
\
Introduce threshold hysteresis, cooldowns, and event deduplication to prevent repeated activation from minor scoring fluctuations.\
\
Do not trigger widespread activity following:\
\
\- Routine embedding recalculation.\
\- Model migration.\
\- Minor relationship-score changes.\
\- Application startup.\
\- Restoring a backup.\
\- Importing an existing collection.\
\
Bulk additions should be handled gracefully without activating every imported observation simultaneously.\
\
Record enough event metadata to distinguish genuine discoveries from routine processing.\
\
\## 10. Halo design\
\
The halo is an atmospheric expression of heightened relevance.\
\
It must be prominent enough to notice but restrained enough to preserve immersion.\
\
A halo should consist of:\
\
\- A clearly identifiable stellar core.\
\- A soft region of increased luminosity.\
\- Gradual radial falloff.\
\- A faint outer atmospheric boundary where appropriate.\
\
The halo should appear to emanate naturally from the star.\
\
Avoid:\
\
\- Neon rings.\
\- Hard-edged circles.\
\- Large opaque discs.\
\- Excessive additive blending.\
\- Multiple highly visible concentric rings.\
\- Lens flare artifacts.\
\- Dramatic starbursts.\
\- Glowing fog across clusters.\
\
Use halos selectively for:\
\
\- Recently charted observations.\
\- Older observations with meaningful emerging connections.\
\- Selected observations.\
\- Focused exploration.\
\
Selection halos should remain stable and distinguishable from transient activity.\
\
Do not apply prominent halos to every established star.\
\
\## 11. Distance-responsive stellar rendering\
\
All stellar effects must respond to the actual distance between an individual node and the camera.\
\
Do not rely exclusively on global zoom level.\
\
Account for:\
\
\- Camera-to-node distance.\
\- Perspective projection.\
\- Apparent screen-space node size.\
\- Local visual density.\
\- Current selection and focus.\
\- Overall scene scale.\
\
\### Far — Constellation overview\
\
The user perceives the overall shape of their interests.\
\
\- Nodes appear predominantly as small points.\
\- Fine connections remain understated.\
\- Halos become compressed and faint.\
\- Twinkling becomes infrequent and subtle.\
\- Only the strongest activity signals remain readily noticeable.\
\- Cluster labels appear selectively.\
\- Dense areas do not become glowing masses.\
\
\### Mid-distance — Exploration\
\
The user begins distinguishing individual observations and their relationships.\
\
\- Differences in stellar significance become more apparent.\
\- New observations become recognizable through occasional activity.\
\- Rediscovered observations reveal renewed luminosity.\
\- Meaningful halos become more discernible.\
\- Relevant connections receive greater emphasis.\
\
\### Close — Inspection\
\
The user explores individual observations.\
\
\- Stellar cores remain clearly defined.\
\- Halos become more legible without overwhelming adjacent nodes.\
\- Twinkle behavior becomes more perceptible.\
\- Newly established relationships become easier to follow.\
\- Selected observations receive stable visual emphasis.\
\
Close proximity must not cause unbounded growth of halos, node sizes, or brightness.\
\
Use smooth distance attenuation and bounded screen-space sizes.\
\
Avoid abrupt changes when crossing distance thresholds. Transitions between levels of detail should interpolate naturally.\
\
\## 12. Density-aware rendering\
\
The constellation must regulate its visual activity as the collection grows.\
\
Implement a lightweight visual activity budget.\
\
Consider:\
\
\- Number of active nodes within the viewport.\
\- Number of active nodes occupying the same screen-space region.\
\- Relative importance of competing activity events.\
\- Camera distance.\
\- User selection.\
\- Device rendering capability.\
\
When several active observations occupy the same region:\
\
\- Reduce individual halo intensity.\
\- Reduce simultaneous twinkle activity.\
\- Prioritize the strongest and most relevant signals.\
\- Prevent additive illumination from obscuring individual nodes.\
\- Preserve quieter activity for other observations when capacity becomes available.\
\
Keep the rendering deterministic enough to avoid distracting changes in activity priority as the camera moves.\
\
Do not remove actual observations or relationships to satisfy the visual activity budget.\
\
Only attenuate their visual effects.\
\
\## 13. Night Sky theme\
\
Night Sky should resemble a restrained, interactive celestial field.\
\
Use:\
\
\- Near-black background.\
\- White and soft-gray stellar cores.\
\- Restrained warm ivory accents for selected or transient activity.\
\- Delicate, semi-transparent relationships.\
\- Soft atmospheric halos.\
\- Subtle perspective-based depth.\
\
Warm ivory should be an accent derived from the approved branding, not a replacement for the application's monochromatic identity.\
\
The scene should remain predominantly dark and quiet.\
\
Do not introduce colored galaxies, decorative astronomical textures, or cinematic effects unrelated to actual garden content.\
\
\## 14. Ink theme\
\
Ink should communicate the same information through an alternative visual material.\
\
Translate luminosity into:\
\
\- Node size.\
\- Opacity.\
\- Delicate charcoal outlines.\
\- Soft grayscale atmospheric rings.\
\- Subtle changes in edge emphasis.\
\
For newly charted observations, use an occasional gentle outline or opacity variation.\
\
For rediscovered observations, use renewed outline emphasis alongside a temporarily strengthened connection.\
\
These effects should decay and respond to distance and density in the same manner as Night Sky.\
\
Avoid heavy shadows, dark smudges, persistent ripple animations, or excessive concentric rings.\
\
Ink should resemble a living astronomical atlas rather than an inverted glowing interface.\
\
Both themes must communicate equivalent information.\
\
\## 15. Connection behavior\
\
Preserve fine, semi-transparent connections.\
\
Established connections should remain predominantly steady, with opacity determined by relationship strength.\
\
When a significant new relationship emerges:\
\
\- Briefly emphasize the corresponding connection.\
\- Allow the associated stars to receive complementary rediscovery activity.\
\- Gradually return the connection to its established appearance.\
\
Connection emphasis should respond to:\
\
\- Camera distance.\
\- Current focus.\
\- Relationship strength.\
\- Local density.\
\- Age of the discovery event.\
\
Do not introduce continuous traveling particles, animated electrical effects, or bright lines sweeping across the constellation.\
\
The connection itself is sufficient to communicate the discovery.\
\
\## 16. Optional personal context\
\
Encourage users to add personal context to collected observations without creating obligations.\
\
When inspecting an observation, provide a quiet optional context field.\
\
Suggested language:\
\
\*What drew you to this?\*\
\
Placeholder:\
\
\*Leave a thought…\*\
\
Context may include:\
\
\- Why something was interesting.\
\- A personal association.\
\- An observation.\
\- A memory.\
\- A creative idea.\
\- An explanation of relevance.\
\
Adding context should be effortless.\
\
\- Save context automatically.\
\- Incorporate meaningful changes into the existing textual embedding pipeline.\
\- Preserve the original observation and source attribution.\
\- Recalculate affected relationships safely.\
\- Avoid unnecessary regeneration of unchanged embeddings.\
\
An observation without personal context must remain a complete, valid observation.\
\
Do not extend its twinkle indefinitely because it lacks a note.\
\
Do not introduce completion percentages, unanswered prompts, task counters, or reminders to annotate saved content.\
\
Stellar activity invites exploration. It does not represent unfinished work.\
\
\## 17. Discovery explanations\
\
When a user selects a rediscovered observation or emerging connection, make the supporting evidence accessible through the existing details interface.\
\
Possible restrained language:\
\
\*An emerging connection.\*\
\
\*Two observations, separated by time.\*\
\
\*Shared visual characteristics.\*\
\
\*Recurring periods of interest.\*\
\
Use actual relationship evidence.\
\
Do not claim that two observations share visual composition, thematic meaning, personal significance, or psychological motivation unless the available scoring evidence supports that description.\
\
Preserve independent inspection of temporal, textual, visual, and behavioral relationships.\
\
Avoid adding a separate notification feed.\
\
\## 18. Accessibility and reduced motion\
\
Respect system and application reduced-motion preferences.\
\
When reduced motion is enabled:\
\
\- Replace twinkling with static, restrained emphasis.\
\- Replace animated halos with stable atmospheric outlines.\
\- Disable unnecessary pulsing.\
\- Preserve the ability to identify recent observations and rediscoveries.\
\- Maintain equivalent information in both themes.\
\
Avoid rapid flashes and large, abrupt luminance changes under all circumstances.\
\
Do not rely exclusively on animated effects to communicate meaningful state.\
\
Provide accessible text descriptions through existing observation details.\
\
\## 19. Performance requirements\
\
The stellar activity system must remain compatible with the application's lightweight, local-first architecture.\
\
Prefer efficient GPU-assisted rendering within the existing Three.js implementation where practical.\
\
Consider:\
\
\- Shared shader materials.\
\- Batched or instanced node rendering.\
\- Lightweight per-node activity attributes.\
\- Procedural halo falloff.\
\- Deterministic animation phase offsets.\
\- Distance and visibility culling.\
\- Bounded activity budgets.\
\
Avoid creating separate expensive post-processing pipelines for every observation.\
\
Do not introduce new AI models or external services for stellar activity.\
\
Use existing timestamps, relationship scores, event metadata, and camera properties.\
\
Suspend unnecessary animation when the application is hidden or inactive.\
\
Maintain responsive navigation during embedding generation and background persistence.\
\
Validate rendering on desktop and mobile environments.\
\
\## 20. Persistence and data integrity\
\
Persist sufficient activity metadata to reproduce appropriate behavior following application restart.\
\
Suggested metadata:\
\
\- Observation creation timestamp.\
\- Most recent qualifying discovery timestamp.\
\- Discovery event identifier.\
\- Associated relationship identifier.\
\- Initial activity strength.\
\- Activity type.\
\- Relevant cooldown information.\
\
Do not persist individual animation frames or unnecessary rendering state.\
\
Derive current activity from stored timestamps and current viewing conditions.\
\
Maintain compatibility with existing garden data, backups, imports, and model migrations.\
\
Existing observations should not be classified as newly charted simply because the feature is introduced.\
\
\## 21. Automated testing\
\
Extend the existing test suite to cover:\
\
\- Activity creation following successful capture.\
\- Time-based activity decay.\
\- Persistence across application restart.\
\- Independent animation phases.\
\- Distance attenuation.\
\- Bounded halo sizes.\
\- Density-based activity limits.\
\- Rediscovery qualification.\
\- Cooldowns and duplicate-event prevention.\
\- Prevention of activity storms following bulk imports.\
\- Prevention of false rediscovery during model migration.\
\- Automatic context persistence.\
\- Embedding updates following context changes.\
\- Reduced-motion alternatives.\
\- Theme switching.\
\- Existing camera navigation.\
\- Preservation of underlying relationship weights.\
\
Use deterministic clocks and seeded animation parameters where appropriate.\
\
Automated tests should verify behavioral correctness independently of subjective visual quality.\
\
\## 22. Visual verification\
\
Establish a repeatable visual evaluation procedure.\
\
Use identical observation collections, spatial positions, relationship data, camera angles, and activity timestamps when comparing themes.\
\
Capture screenshots of both Night Sky and Ink under the following conditions:\
\
\- Full constellation overview.\
\- Mid-distance cluster exploration.\
\- Close observation inspection.\
\- Newly charted observation.\
\- Older observation with a meaningful new relationship.\
\- Several simultaneous new observations.\
\- Dense clusters.\
\- Selected observation.\
\- Activity after 24 hours.\
\- Activity after three days.\
\- Reduced-motion mode.\
\- Desktop viewport.\
\- Mobile viewport.\
\
Evaluate collections of approximately 40, 250, 500, and 1,000 observations where practical.\
\
Capture short recordings of animation behavior to verify that twinkling remains asynchronous, restrained, and natural.\
\
Record rendering performance before and after implementation.\
\
Physical-device results must be distinguished from browser emulation.\
\
\## 23. Visual tuning controls\
\
Keep initial rendering parameters centralized and easy to adjust.\
\
Include configurable values for:\
\
\- Baseline node luminosity.\
\- Maximum transient luminosity.\
\- Halo radius and opacity.\
\- Halo radial falloff.\
\- Twinkle duration.\
\- Twinkle interval.\
\- Activity half-life.\
\- Distance attenuation.\
\- Screen-space size limits.\
\- Density attenuation.\
\- Maximum simultaneous activity.\
\- Rediscovery thresholds.\
\- Rediscovery cooldowns.\
\- Selected-node emphasis.\
\
These should initially be developer-facing configuration values rather than additional user-facing settings.\
\
Consider a development-only preview mode for comparing activity states, simulated observation ages, and camera distances.\
\
Do not clutter production Settings with unnecessary artistic controls.\
\
\## 24. Implementation sequence\
\
Proceed incrementally.\
\
\### Phase 1 — Branding\
\
Apply the approved Ascendant Arc, Chart, and Charted assets throughout the existing application and supported integrations.\
\
\### Phase 2 — Stellar foundation\
\
Separate intrinsic node significance from apparent luminosity, transient activity, and halo behavior.\
\
Establish distance-responsive rendering.\
\
\### Phase 3 — Activity\
\
Implement newly charted observation activity, temporal decay, and asynchronous twinkling.\
\
\### Phase 4 — Rediscovery\
\
Implement meaningful relationship events, rediscovered stars, and temporary connection emphasis.\
\
\### Phase 5 — Context\
\
Introduce optional personal context and integrate it with automatic persistence and embedding maintenance.\
\
\### Phase 6 — Verification\
\
Complete automated regression tests, performance comparisons, and visual review in both themes.\
\
Each phase must preserve a functional application.\
\
\## 25. Acceptance criteria\
\
The refinement is complete when:\
\
\- The approved luminous Ascendant Arc application icon is preserved accurately.\
\- Chart and Charted replace previous sprout-based capture iconography.\
\- The existing interface remains minimalist and recognizable.\
\- Established stars communicate significance without unnecessary animation.\
\- New observations exhibit restrained, naturally decaying stellar activity.\
\- Older observations can regain activity through meaningful new connections.\
\- Halos are noticeable without obscuring nearby observations.\
\- All stellar effects respond smoothly to camera distance.\
\- Dense regions regulate visual activity.\
\- Both Night Sky and Ink communicate equivalent states.\
\- Optional personal context is automatically preserved.\
\- Missing annotations do not create obligations.\
\- Reduced-motion preferences are respected.\
\- Existing relationship weights and spatial positions remain intact.\
\- Desktop and mobile performance remain acceptable.\
\- Automated tests pass.\
\- Visual comparison records are retained.\
\- README.md and ACCEPTANCE.md accurately document implementation and remaining limitations.\
\
\## 26. Final design constraint\
\
When choosing between a more impressive visual effect and a more restrained one, prefer restraint.\
\
The application should not resemble a science-fiction dashboard, a planetarium simulation, or an animated wallpaper.\
\
It should feel like a quiet, personal observatory in which meaningful patterns emerge naturally.\
\
The user should be able to spend time simply exploring their constellation without experiencing visual fatigue.\
\
\*\*A constellation of you.\*\*

Referenced image files:
- [Image #1]: <local-attachments>\9eee3f1e-d020-45d7-9838-27b6427f4f12\image-1.png

Subsequent user clarification: the application is Lumari, the 3D view is Atlas and the weighted 2D view is Garden. See TERMINOLOGY.md for the complete user-established vocabulary. This explicitly authorizes the application rename.
