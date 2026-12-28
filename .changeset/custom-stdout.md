---
"fullscreen-ink": minor
---

If you pass your own `stdout`, such as a socket, set `isTTY: true` on it, next to `rows` and `columns`. Without it, the app no longer fills that size, and Ink 7 only prints it when it exits.
