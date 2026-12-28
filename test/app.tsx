// The app that runs in the pseudo terminal. Each key makes it do something.
import { Box, Text, useApp, useInput } from "ink";
import type { ReactNode } from "react";
import { useScreenSize, withFullScreen } from "../src/index.ts";

function App(): ReactNode {
  const { exit } = useApp();
  const { height, width } = useScreenSize();
  useInput((input) => {
    if (input === "q") exit();
  });
  return (
    <Box flexGrow={1} borderStyle="round">
      <Text>
        ready {width}x{height}
      </Text>
    </Box>
  );
}

console.log("before");
const app = withFullScreen(
  process.argv.includes("--no-input") ? <Text>no input</Text> : <App />,
);
await app.start();
await app.waitUntilExit();
console.log("after");
