// The app that runs in the pseudo terminal. Each key makes it do something.
import { Box, Text, useApp, useInput } from "ink";
import { type ReactNode, useState } from "react";
import { useScreenSize, withFullScreen } from "../src/index.ts";

function App(): ReactNode {
  const { exit } = useApp();
  const { height, width } = useScreenSize();
  const [broken, setBroken] = useState(false);
  useInput((input) => {
    if (input === "q") exit();
    if (input === "v") exit("a value");
    if (input === "e") exit(new Error("exit error"));
    if (input === "r") setBroken(true);
    if (input === "p") process.exit(3);
    if (input === "n") app.instance.rerender(<Panel>new content</Panel>);
    if (input === "u") {
      setTimeout(() => {
        throw new Error("uncaught error");
      });
    }
  });
  if (broken) throw new Error("render error");
  return (
    <Panel>
      ready {width}x{height}
    </Panel>
  );
}

function Panel({ children }: { children: ReactNode }): ReactNode {
  return (
    <Box flexGrow={1} borderStyle="round">
      <Text>{children}</Text>
    </Box>
  );
}

console.log("before");
const app = withFullScreen(
  process.argv.includes("--no-input") ? <Text>no input</Text> : <App />,
);
await app.start();
if (!process.argv.includes("--no-wait")) {
  try {
    const value = await app.waitUntilExit();
    console.log("exited:", value);
  } catch (error) {
    console.log("failed:", (error as Error).message);
  }
}
