---
"fullscreen-ink": minor
---

`instance` is only available once `start()` resolves, and throws before that. If you used it earlier, move that code after `await app.start()`.
