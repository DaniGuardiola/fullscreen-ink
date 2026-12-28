---
"fullscreen-ink": patch
---

When you pipe the output of an app that does not read input, such as in `my-app | cat`, it now prints and quits by itself. Before, it waited for Ctrl+C.
