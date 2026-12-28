---
"fullscreen-ink": minor
---

`waitUntilExit()` returns the value passed to `exit(value)`, like in Ink. Its type is now `Promise<unknown>`. If TypeScript complains because you return it as a `Promise<void>`, use `await` instead of returning it.
