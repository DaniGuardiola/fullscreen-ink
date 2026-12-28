---
"fullscreen-ink": patch
---

Give the terminal back however the app exits: with an error, `process.exit()`, an uncaught exception, or a signal such as `SIGTERM`. Before, all of those left it in the alternate screen. This now uses the `alternateScreen` option of Ink, which also means that the escape codes go to the `stdout` you pass in the options, and are not written in CI or when the output is not a terminal.
