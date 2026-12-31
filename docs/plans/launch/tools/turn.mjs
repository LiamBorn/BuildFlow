// Runs one heavy command at a time across all the launch chats (tests, type checks, builds, anything with a browser). This Mac has 8 GB.
//   node docs/plans/launch/tools/turn.mjs <chat> -- npx vitest run client/src/tests/settings.test.tsx
// Waits until it is this chat's turn, runs the command, gives the turn on. Waiting can take long, so run it in the background.
//   node docs/plans/launch/tools/turn.mjs --who     says who has the turn
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, statfsSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const TURN = join(tmpdir(), "buildflow-launch-turn");
const NOTE = join(TURN, "who.json");
const args = process.argv.slice(2);
const holder = () => {
  try {
    return JSON.parse(readFileSync(NOTE, "utf8"));
  } catch {
    return null;
  }
};
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM";
  }
};
if (args[0] === "--who") {
  const at = holder();
  console.log(at && alive(at.pid) ? `${at.chat}, since ${at.since}: ${at.command}` : "nobody");
  process.exit(0);
}
const cut = args.indexOf("--");
if (cut !== 1 || args.length < 3) {
  console.error("use: turn.mjs <chat> -- <command> [arguments]");
  process.exit(2);
}
const [chat] = args;
const command = args.slice(cut + 1);
const free = statfsSync(process.cwd());
if (free.bavail * free.bsize < 1e9) {
  console.error("Less than 1 GB is free on this disk. Stop and tell the user; nothing was run.");
  process.exit(3);
}

const take = () => {
  try {
    mkdirSync(TURN);
  } catch {
    const at = holder();
    // left behind by a command that was killed: its process is gone, or it never got as far as writing its name
    let old = false;
    try {
      old = at ? !alive(at.pid) : Date.now() - statSync(TURN).mtimeMs > 20_000;
    } catch {
      return false;
    }
    if (old) rmSync(TURN, { recursive: true, force: true });
    return false;
  }
  writeFileSync(
    NOTE,
    JSON.stringify({ chat, pid: process.pid, since: new Date().toLocaleTimeString("en-US"), command: command.join(" ").slice(0, 160) })
  );
  return true;
};
const give = () => {
  if (holder()?.pid === process.pid) rmSync(TURN, { recursive: true, force: true });
};
const began = Date.now();
let said = "";
while (!take()) {
  const at = holder();
  if (at && at.chat !== said) console.log(`waiting for ${(said = at.chat)}: ${at.command}`);
  await new Promise((r) => setTimeout(r, 1500 + Math.random() * 1500));
}
const waited = Math.round((Date.now() - began) / 1000);
if (waited > 5) console.log(`my turn after ${waited} s`);
const child = spawn("nice", ["-n", "5", ...command], { stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"])
  process.on(signal, () => {
    child.kill(signal);
  });
child.on("error", (e) => {
  console.error(e.message);
  give();
  process.exit(1);
});
child.on("exit", (code, signal) => {
  give();
  process.exit(code ?? (signal ? 1 : 0));
});
