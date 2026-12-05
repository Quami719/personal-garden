# Canonical rewrite evidence

Scope and limitations: ../ACCEPTANCE.md. Verification root: <local-workspace>/2026-12-03/re/work/lumari-parity.

| Evidence | Path under verification root |
|---|---|
| 163 unit checks | .test-data/parity-stellar-unit-final.log |
| 72 app browser checks | .test-data/parity-stellar-browser-full.log, test-results/browser-results.json |
| 6 production checks | .test-data/parity-stellar-production.log, test-results/production-models.json |
| 12 model checks | .test-data/parity-stellar-models.log, test-results/model-smoke.json |
| 4 installed Chromium checks | .test-data/parity-extension-all4.log, test-results/extension-results.json |
| 3 expanded foundation visual checks | .test-data/stellar-foundation-visual.log, test-results/stellar-results.json, test-results/stellar-artifacts/ |
| Thread workload at four sizes | .test-data/parity-relation-cache.log and its generated run |

Earlier failed diagnostics are retained; successful reruns supersede only their covered cases. The full 72-case run predates additional selection/mobile capture steps; the expanded three-engine capture rerun also passes. Subsequent source wording/helper/documentation repairs do not alter the tested renderer. No Apple or physical-phone pass is asserted.
