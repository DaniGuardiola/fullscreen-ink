import { expect, test } from "bun:test";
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

test.each([
  ["exit()", "q"],
  ["Ctrl+C", "\x03"],
])("gives the terminal back after %s", async (_, key) => {
  const app = new TerminalApp();
  await app.shows("ready");
  app.type(key);

  expect(await app.exited()).toBe(0);
  expect(app.buffer).toBe("normal");
  expect(app.lines).toEqual(["before", "after"]);
});

test("works without a terminal if the app does not need input", () => {
  const output = runWithoutTerminal("--no-input");
  expect(output).toContain("no input");
  expect(output).not.toContain("ERROR");
});
