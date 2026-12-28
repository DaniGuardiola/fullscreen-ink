import { expect, test } from "bun:test";
import { PassThrough } from "node:stream";
import { Text } from "ink";
import { withFullScreen } from "../src/index.ts";
import { runWithoutTerminal, TerminalApp } from "./terminal.ts";

function box(text: string, width: number, height: number): string[] {
  const inner = width - 2;
  return [
    `╭${"─".repeat(inner)}╮`,
    `│${text.padEnd(inner)}│`,
    ...Array<string>(height - 3).fill(`│${" ".repeat(inner)}│`),
    `╰${"─".repeat(inner)}╯`,
  ];
}

test("fills the terminal, also after resizing it", async () => {
  const app = new TerminalApp();
  await app.shows("ready 40x6");
  expect(app.buffer).toBe("alternate");
  expect(app.lines).toEqual(box("ready 40x6", 40, 6));

  app.resize(50, 10);
  await app.shows("ready 50x10");
  expect(app.lines).toEqual(box("ready 50x10", 50, 10));

  app.type("q");
  await app.exited();
});

test("draws the first frame well if the cursor is not at the start of a line", async () => {
  const app = new TerminalApp(["--unfinished-line"]);
  await app.shows("ready");
  expect(app.lines).toEqual(box("ready 40x6", 40, 6));

  app.type("q");
  await app.exited();
  expect(app.lines).toEqual(["before", "Loadingexited: undefined"]);
});

test("stays fullscreen and running after instance.rerender()", async () => {
  const app = new TerminalApp();
  await app.shows("ready");
  app.type("n");
  await app.shows("new content");
  expect(app.buffer).toBe("alternate");
  expect(app.lines).toEqual(box("new content", 40, 6));

  app.type("\x03");
  await app.exited();
});

test.each([
  ["exit()", "q", "exited: undefined"],
  ["exit(value)", "v", "exited: a value"],
  ["Ctrl+C", "\x03", "exited: undefined"],
  ["exit(error)", "e", "failed: exit error"],
  ["an error while rendering", "r", "failed: render error"],
])("gives the terminal back after %s", async (_, key, result) => {
  const app = new TerminalApp();
  await app.shows("ready");
  app.type(key);

  expect(await app.exited()).toBe(0);
  expect(app.buffer).toBe("normal");
  expect(app.lines).toEqual(["before", result]);
});

test("gives the terminal back after process.exit()", async () => {
  const app = new TerminalApp();
  await app.shows("ready");
  app.type("p");

  expect(await app.exited()).toBe(3);
  expect(app.buffer).toBe("normal");
  expect(app.lines).toEqual(["before"]);
});

test("gives the terminal back after an uncaught error, and shows it", async () => {
  const app = new TerminalApp();
  await app.shows("ready");
  app.type("u");

  expect(await app.exited()).toBe(1);
  expect(app.buffer).toBe("normal");
  expect(app.lines).toContain("Error: uncaught error");
});

test.each(["SIGINT", "SIGTERM", "SIGHUP"] as const)(
  "gives the terminal back after %s",
  async (signal) => {
    const app = new TerminalApp();
    await app.shows("ready");
    app.kill(signal);

    expect(await app.exited()).toBe(signal);
    expect(app.buffer).toBe("normal");
    expect(app.lines).toEqual(["before"]);
  },
);

test("exit(error) does not crash an app that nobody waits for", async () => {
  const app = new TerminalApp(["--no-wait"]);
  await app.shows("ready");
  app.type("e");

  expect(await app.exited()).toBe(0);
  expect(app.lines).toEqual(["before"]);
});

test("prints and quits by itself when piped from a terminal", async () => {
  const app = new TerminalApp(["--no-input-rows=3"], { piped: true });

  expect(await app.exited()).toBe(0);
  expect(app.lines).toEqual([
    "before",
    "row 1",
    "row 2",
    "row 3",
    "exited: undefined",
  ]);
});

test.each([1, 200])(
  "prints all of the content, and only that, without a terminal: %d rows",
  (rows) => {
    const content = Array.from({ length: rows }, (_, row) => `row ${row + 1}`);
    expect(runWithoutTerminal(`--no-input-rows=${rows}`)).toBe(
      ["before", ...content, "exited: undefined", ""].join("\n"),
    );
  },
);

test("switches screens in the stdout from the options", async () => {
  const stdout = Object.assign(new PassThrough(), { isTTY: true });
  const app = withFullScreen(null, { stdout, interactive: true });
  await app.start();
  app.instance.unmount();
  await app.waitUntilExit();

  const output = (await stdout.end().toArray()).join("");
  expect(output).toStartWith("\x1b[?1049h");
  expect(output).toContain("\x1b[?1049l");
});

test("takes a stream instead of options, like Ink", async () => {
  const stdout = new PassThrough();
  const app = withFullScreen(<Text>hello</Text>, stdout);
  await app.start();
  app.instance.unmount();
  await app.waitUntilExit();

  expect((await stdout.end().toArray()).join("")).toContain("hello");
});

test("has no Ink instance before starting", () => {
  expect(() => withFullScreen(null).instance).toThrow("Call start()");
});
