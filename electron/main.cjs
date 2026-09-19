// Scaffold desktop shell (Electron main process).
// This is the ONLY place with filesystem access and the on-save file watcher.
// It hosts the renderer (web/) and relays project events to it over IPC.
// Keys and LLM calls never live here — those stay in server/.
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const chokidar = require('chokidar');

// In dev we load the Vite dev server. A production build would load a file://
// bundle instead; not needed for the hackathon dev loop.
const RENDERER_URL = process.env.SCAFFOLD_RENDERER_URL || 'http://127.0.0.1:5173';

// Directories we never watch or surface — noise, and huge.
const IGNORED = /(^|[\\/])(node_modules|\.git|dist|\.next|build)([\\/]|$)/;

let mainWindow = null;
let watcher = null;
let projectRoot = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 920,
    height: 860,
    minWidth: 560,
    minHeight: 560,
    title: 'Scaffold',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.loadURL(RENDERER_URL);
}

// Turn an absolute path into one relative to the project root, for the UI.
function rel(p) {
  return projectRoot ? path.relative(projectRoot, p) : p;
}

async function startWatching(root) {
  if (watcher) await watcher.close();
  projectRoot = root;
  watcher = chokidar.watch(root, {
    ignored: IGNORED,
    ignoreInitial: true,       // we send the initial tree separately
    persistent: true,
    awaitWriteFinish: { stabilityThreshold: 150, pollInterval: 50 },
  });
  for (const kind of ['add', 'change', 'unlink']) {
    watcher.on(kind, (p) => {
      mainWindow?.webContents.send('project:file-event', {
        kind,
        path: rel(p),
        at: new Date().toISOString(),
      });
    });
  }
}

// Shallow-ish initial listing so the UI has something to show on open.
async function listFiles(root, base = root, depth = 0, acc = []) {
  if (depth > 6) return acc;
  let entries;
  try {
    entries = await fs.readdir(base, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    const full = path.join(base, e.name);
    if (IGNORED.test(full)) continue;
    if (e.isDirectory()) await listFiles(root, full, depth + 1, acc);
    else acc.push(path.relative(root, full));
  }
  return acc;
}

ipcMain.handle('project:open', async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: 'Choose the project Scaffold should watch',
    properties: ['openDirectory'],
  });
  if (res.canceled || !res.filePaths[0]) return null;
  const root = res.filePaths[0];
  await startWatching(root);
  return { root, files: await listFiles(root) };
});

ipcMain.handle('project:read', async (_e, relPath) => {
  if (!projectRoot) return null;
  return fs.readFile(path.join(projectRoot, relPath), 'utf8');
});

ipcMain.handle('project:write', async (_e, relPath, content) => {
  if (!projectRoot) throw new Error('no project open');
  const full = path.join(projectRoot, relPath);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, content, 'utf8');
  return true;
});

app.whenReady().then(() => {
  // Allow microphone access for the Feynman gate's voice input (Deepgram).
  const { session } = require('electron');
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(permission === 'media'));
  createWindow();
});

app.on('window-all-closed', () => {
  watcher?.close();
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
