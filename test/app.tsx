// The app that runs in the pseudo terminal. Each key makes it do something.
import { Box, Text, useApp, useInput } from "ink";
import { type ReactNode, useEffect, useState } from "react";
import { useScreenSize, withFullScreen } from "../src/index.ts";

const has = (arg: string): boolean => process.argv.includes(arg);

function App(): ReactNode {
  const { exit } = useApp();
  const { height, width } = useScreenSize();
  const [broken, setBroken] = useState(has("--broken"));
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
  useEffect(() => {
    if (has("--early-error")) setImmediate(exit, new Error("early error"));
  }, [exit]);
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

function NoInput({ rows }: { rows: number }): ReactNode {
  return (
    <Box flexDirection="column">
      {Array.from({ length: rows }, (_, row) => (
        <Text key={row}>row {row + 1}</Text>
      ))}
    </Box>
  );
}

console.log("before");
if (has("--unfinished-line")) process.stdout.write("Loading");
const rows = process.argv.find((arg) => arg.startsWith("--no-input-rows="));
const app = withFullScreen(
  rows ? <NoInput rows={Number(rows.split("=")[1])} /> : <App />,
  { concurrent: has("--concurrent") },
);
await app.start();
if (!has("--no-wait")) {
  try {
    const value = await (
      has("--wait-instance") ? app.instance : app
    ).waitUntilExit();
    console.log("exited:", value);
  } catch (error) {
    console.log("failed:", (error as Error).message);
  }
}
