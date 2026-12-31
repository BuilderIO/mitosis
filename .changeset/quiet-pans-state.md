---
'@builder.io/mitosis-cli': patch
---

Fix: `compile` without `--state` no longer overrides the config file or generator default `stateType`, so React output uses `useState` by default.
