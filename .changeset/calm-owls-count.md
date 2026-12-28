---
'@builder.io/mitosis': patch
---

[React,Preact,ReactNative,RSC,Taro,Solid,Angular] Bug: compound state updates such as `state.count += 1` and `state.count++` now update from the old value instead of replacing it with the right-hand side.
