#!/usr/bin/env node
// Claude Code statusline for herdr's rather layout.
// Inside herdr it prints nothing: it keeps a snapshot of the session per terminal
// (~/.cache/claude-status/<HC_TERMINAL_ID>.json, the JSON Claude sends plus written_at)
// and the rather-status bar draws it. Outside herdr it prints a short line.
// The snapshot is overwritten on every refresh; it keeps no history.
import { mkdirSync, writeFileSync, renameSync, rmSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

let raw = '';
for await (const chunk of process.stdin) raw += chunk;

let j;
try { j = JSON.parse(raw); } catch { process.exit(0); }

const id = process.env.HC_TERMINAL_ID;
if (id && /^[\w-]+$/.test(id)) {
  const dir = join(homedir(), '.cache', 'claude-status');
  const file = join(dir, `${id}.json`);
  const text = JSON.stringify({ ...j, written_at: new Date().toISOString() });
  try {
    mkdirSync(dir, { recursive: true });
    const tmp = `${file}.tmp-${process.pid}`;
    writeFileSync(tmp, text);
    try {
      // On Windows the rename fails (EPERM/EBUSY) while herdr is reading the
      // snapshot: retry briefly, then write in place. The temp file always goes.
      let done = false;
      for (let i = 0; i < 3 && !done; i++) {
        try { renameSync(tmp, file); done = true; } catch { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15); }
      }
      if (!done) writeFileSync(file, text);
    } finally {
      rmSync(tmp, { force: true });
    }
    sweep(dir);
  } catch { /* never break Claude's screen over a snapshot */ }
} else {
  const pct = j.context_window?.used_percentage;
  const parts = [j.model?.display_name, pct != null ? `ctx ${Math.round(pct)}%` : null].filter(Boolean);
  process.stdout.write(parts.join(' / '));
}

// Temp files left by a run that died between writing and renaming: drop the ones
// older than a minute (a live run renames its own within milliseconds).
function sweep(dir) {
  const limit = Date.now() - 60_000;
  for (const name of readdirSync(dir)) {
    if (!name.includes(".json.tmp-")) continue;
    const path = join(dir, name);
    try { if (statSync(path).mtimeMs < limit) rmSync(path, { force: true }); } catch {}
  }
}
