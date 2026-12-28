---
"fullscreen-ink": minor
---

An error that closes the app no longer crashes the process if you do not call `waitUntilExit()`. This is what Ink does too, and it includes errors thrown by your components. Without `waitUntilExit()`, the error is not shown and the exit code is 0, so add `await app.waitUntilExit()` after `await app.start()` if you do not have it yet.
