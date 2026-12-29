# fullscreen-ink

## 0.2.0

### Minor Changes

- If you pass your own `stdout`, such as a socket, set `isTTY: true` on it, next to `rows` and `columns`. Without it, the app no longer fills that size, and Ink 7 only prints it when it exits.
- `waitUntilExit()` returns the value passed to `exit(value)`, like in Ink. Its type is now `Promise<unknown>`. If TypeScript complains because you return it as a `Promise<void>`, use `await` instead of returning it.
- Ink 7 or later, React 19.2 or later and Node.js 22.12 or later are now required. `ink` and `react` are peer dependencies, so the package always uses the same copies as your app. If you are on an older version of Ink, stay on `fullscreen-ink` 0.1.0 until you update it.
- `instance` is only available once `start()` resolves, and throws before that. If you used it earlier, move that code after `await app.start()`.

### Patch Changes

- Give the terminal back however the app exits: with an error, `process.exit()`, an uncaught exception, or a signal such as `SIGTERM`. Before, all of those left it in the alternate screen. This now uses the `alternateScreen` option of Ink, which also means that the escape codes go to the `stdout` you pass in the options, and are not written in CI or when the output is not a terminal.
- Fix a crash when the input is not a terminal, such as in CI, in apps that do not read input.
- When you pipe the output of an app that does not read input, such as in `my-app | cat`, it now prints and quits by itself. Before, it waited for Ctrl+C.
- Keep the app fullscreen after `instance.rerender()`. It used to lose its size, and could quit right away.
- `useScreenSize()` always returns numbers. It used to return `undefined` when the output was not a terminal. Now it falls back to a size that Ink picks, 80 by 24 if it finds nothing better.

## 0.1.0

### Minor Changes

- bab48ca: Make `useScreenSize` public

## 0.0.2

### Patch Changes

- 7e7ecbc: Initial release
