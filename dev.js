const { spawn, execFileSync } = require('child_process');
const path = require('path');

const root = __dirname;
const children = [];
let shuttingDown = false;
let rawInputEnabled = false;

function startNodeApp(label, folder, entryFile, args = []) {
  const cwd = path.join(root, folder);
  const entry = path.join(cwd, entryFile);

  // Start the real Node entry point directly. Do not launch npm/cmd.exe for
  // backend/frontend child processes, otherwise Windows can create extra
  // "Terminate batch job (Y/N)?" prompts during shutdown.
  const child = spawn(process.execPath, [entry, ...args], {
    cwd,
    // The launcher owns keyboard input. Children only inherit output/error.
    // This also stops Vite/backend child processes from handling Ctrl+C too.
    stdio: ['ignore', 'inherit', 'inherit'],
    windowsHide: false
  });

  child.on('error', (err) => {
    console.error(`${label} failed to start:`, err.message);
  });

  child.on('exit', (code, signal) => {
    if (shuttingDown) return;

    if (signal) {
      console.log(`${label} stopped (${signal}).`);
    } else if (code !== 0 && code !== null) {
      console.error(`${label} exited with code ${code}.`);
    }
  });

  children.push(child);
  return child;
}

function restoreTerminal() {
  if (!rawInputEnabled) return;
  try {
    process.stdin.setRawMode(false);
  } catch {
    // Terminal may already be closing.
  }
  rawInputEnabled = false;
}

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;

  restoreTerminal();
  console.log('\nStopping AURA...');

  for (const child of children) {
    if (!child || child.exitCode !== null || child.signalCode !== null) continue;

    try {
      if (process.platform === 'win32' && child.pid) {
        // Kill the complete child process tree directly. No batch files are
        // involved, so there is nothing for cmd.exe to ask confirmation for.
        execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
          stdio: 'ignore',
          windowsHide: true
        });
      } else {
        child.kill('SIGTERM');
      }
    } catch {
      // The child may already have exited.
    }
  }

  process.exit(0);
}

function enableCleanKeyboardShutdown() {
  // When stdin is a real terminal, raw mode makes Ctrl+C arrive as the \x03
  // key byte instead of a Windows console Ctrl+C event. That prevents npm.cmd
  // / cmd.exe from printing repeated "Terminate batch job (Y/N)?" prompts.
  if (process.stdin.isTTY && typeof process.stdin.setRawMode === 'function') {
    try {
      process.stdin.setRawMode(true);
      process.stdin.resume();
      process.stdin.setEncoding('utf8');
      rawInputEnabled = true;

      process.stdin.on('data', (key) => {
        if (key === '\u0003' || key.toLowerCase() === 'q') {
          shutdown();
        }
      });
      return;
    } catch {
      restoreTerminal();
    }
  }

  // Fallback for terminals that do not support raw input.
  process.once('SIGINT', shutdown);
}

console.log('Starting AURA backend and frontend...');
console.log('Backend:  http://localhost:5000');
console.log('Frontend: http://localhost:5173');
console.log('Press Ctrl+C (or Q) to stop both cleanly.\n');

startNodeApp('Backend', 'autism-parent-backend', 'server.js');
startNodeApp('Frontend', 'autism-parent-frontend', path.join('node_modules', 'vite', 'bin', 'vite.js'));

enableCleanKeyboardShutdown();
process.once('SIGTERM', shutdown);
process.once('exit', restoreTerminal);
