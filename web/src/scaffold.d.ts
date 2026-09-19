// Shape of the desktop bridge exposed by electron/preload.cjs.
// Present only when running inside the Electron shell; undefined in a browser.
export interface FileEvent {
  kind: 'add' | 'change' | 'unlink';
  path: string;
  at: string;
}

export interface ScaffoldBridge {
  isDesktop: true;
  openProject(): Promise<{ root: string; files: string[] } | null>;
  readFile(relPath: string): Promise<string | null>;
  writeFile(relPath: string, content: string): Promise<boolean>;
  onFileEvent(cb: (e: FileEvent) => void): () => void;
}

declare global {
  interface Window {
    scaffold?: ScaffoldBridge;
  }
}

export {};
