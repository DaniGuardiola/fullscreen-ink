---
"fullscreen-ink": minor
---

`instance` is only available after calling `start()`, and throws before that. If you used it earlier, move that code after `await app.start()`.
