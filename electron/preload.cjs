// The bridge between the renderer (web/) and the native main process.
// Everything the UI is allowed to do to the filesystem is enumerated here —
// the renderer has no direct fs/node access.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('scaffold', {
  // True when running inside the desktop shell (vs. a plain browser tab).
  isDesktop: true,

  // Open a folder picker; returns { root, files } or null if cancelled.
  openProject: () => ipcRenderer.invoke('project:open'),

  // Read/write files in the currently open project (relative paths).
  readFile: (relPath) => ipcRenderer.invoke('project:read', relPath),
  writeFile: (relPath, content) => ipcRenderer.invoke('project:write', relPath, content),

  // Subscribe to on-save file events. Returns an unsubscribe function.
  onFileEvent: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('project:file-event', handler);
    return () => ipcRenderer.removeListener('project:file-event', handler);
  },
});
