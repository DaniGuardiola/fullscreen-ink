# fullscreen-ink

Make your [Ink](https://github.com/vadimdemedes/ink) app fill the terminal, and give the terminal back when it exits.

```jsx
import { Box, Text } from "ink";
import { withFullScreen } from "fullscreen-ink";

withFullScreen(
  <Box
    flexGrow={1}
    borderStyle="round"
    alignItems="center"
    justifyContent="center"
  >
    <Text>Press Ctrl+C to exit</Text>
  </Box>,
).start();
```

The border goes around the whole terminal and follows it when you resize the window. When the app exits, what was in the terminal before is back, like after closing `vim` or `less`.

## Install

```sh
npm install fullscreen-ink ink react
```

It needs Ink 7 or later, React 19.2 or later and Node.js 22.12 or later.

## Do you need this?

Ink 7 and later can already switch to a separate screen and back, with `render(<App />, { alternateScreen: true })`. This package uses that option, and adds two things:

- Your app gets the size of the terminal, so `flexGrow`, `justifyContent` and the like work on the whole screen. With only `alternateScreen`, it is as tall as its content.
- It stays open until you exit. Without it, Ink quits right away if nothing keeps the app busy, such as `useInput` or a timer.

If you don't need those, use the option from Ink.

## Usage

### Options

The second argument takes the same options as Ink's `render`:

```jsx
const app = withFullScreen(<App />, { exitOnCtrlC: false });
```

`alternateScreen` is always on. As in Ink, it has no effect in CI or when the output is not a terminal. When the output goes to a file or a pipe, the app is as tall as its content, and only stays open if something keeps it busy.

If you pass your own `stdout`, such as a socket, it needs `isTTY: true`, `rows` and `columns` to count as a terminal.

### Waiting for the app to exit

`waitUntilExit()` returns what you pass to `exit` from Ink's `useApp`. If the app exits with an error, or a component throws one, it throws that error.

You don't have to wait. If you don't, Node.js prints the error once the terminal is back, and exits with code 1.

```jsx
import { Text, useApp, useInput } from "ink";
import { withFullScreen } from "fullscreen-ink";

function Question() {
  const { exit } = useApp();
  useInput((input) => {
    if (input === "y" || input === "n") exit(input);
  });
  return <Text>Continue? (y/n)</Text>;
}

const app = withFullScreen(<Question />);
await app.start();
const answer = await app.waitUntilExit();
console.log(`You pressed ${answer}`);
```

### The Ink instance

Once `start()` resolves, `instance` has what Ink's `render` returns. Content passed to `rerender` is fullscreen too:

```jsx
const app = withFullScreen(<App />);
await app.start();
app.instance.rerender(<SomethingElse />);
```

### The size of the terminal

`useScreenSize` returns the current size, and updates when it changes:

```jsx
import { Text } from "ink";
import { useScreenSize } from "fullscreen-ink";

function Size() {
  const { height, width } = useScreenSize();
  return (
    <Text>
      {width} columns, {height} rows
    </Text>
  );
}
```

### Only the box

`withFullScreen` puts your app inside a `FullScreenBox`, an Ink `Box` with the size of the terminal. You can also render it yourself. It takes the same props as `Box`:

```jsx
import { render } from "ink";
import { FullScreenBox } from "fullscreen-ink";

render(
  <FullScreenBox flexDirection="column">
    <App />
  </FullScreenBox>,
  { alternateScreen: true },
);
```
