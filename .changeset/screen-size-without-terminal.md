---
"fullscreen-ink": patch
---

`useScreenSize()` always returns numbers. It used to return `undefined` when the output was not a terminal. Now it falls back to a size that Ink picks, 80 by 24 if it finds nothing better.
