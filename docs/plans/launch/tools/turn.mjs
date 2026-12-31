// Runs one heavy command at a time across all the launch chats (tests, type checks, builds, anything with a browser). This Mac has 8 GB.
//   node docs/plans/launch/tools/turn.mjs <chat> -- npx vitest run client/src/tests/settings.test.tsx
// Waits until it is this chat's turn, runs the command, gives the turn on. First come, first served. Waiting can take long, so run it in
// the background.
//   node docs/plans/launch/tools/turn.mjs --who     says who has the turn
import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, statfsSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const TURN = join(process.env.TURN_DIR ?? tmpdir(), "buildflow-launch-turn");
/** Who is waiting: a file each, named after when they came and their process, so the names sort in the order of coming. */
const LINE = join(process.env.TURN_DIR ?? tmpdir(), "buildflow-launch-line");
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
/** Those still waiting, the first one first. Whoever was stopped while waiting is taken off. */
const inLine = () => {
  let names = [];
  try {
    names = readdirSync(LINE).sort();
  } catch {
    return names; // nobody ever waited
  }
  return names.filter((name) => {
    if (alive(Number(name.split("-")[1]))) return true;
    rmSync(join(LINE, name), { force: true });
    return false;
  });
};
if (args[0] === "--who") {
  const at = holder();
  console.log(at && alive(at.pid) ? `${at.chat}, since ${at.since}: ${at.command}` : "nobody");
  for (const [i, name] of inLine().entries()) console.log(`  ${i + 1}. ${name.split("-").slice(2).join("-")}`);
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
const ticket = `${began}-${process.pid}-${chat.replace(/[^\w-]/g, "")}`;
mkdirSync(LINE, { recursive: true });
writeFileSync(join(LINE, ticket), "");
process.on("exit", () => rmSync(join(LINE, ticket), { force: true }));
for (const [signal, code] of [
  ["SIGINT", 130],
  ["SIGTERM", 143]
])
  process.once(signal, () => !child && process.exit(code));
let child;
while (inLine()[0] !== ticket || !take()) {
  const at = holder();
  if (at && at.chat !== said) console.log(`waiting for ${(said = at.chat)}: ${at.command}`);
  await new Promise((r) => setTimeout(r, 300));
}
rmSync(join(LINE, ticket), { force: true });
const waited = Math.round((Date.now() - began) / 1000);
if (waited > 5) console.log(`my turn after ${waited} s`);
child = spawn("nice", ["-n", "5", ...command], { stdio: "inherit" });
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
