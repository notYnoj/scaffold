// Loads the repo-root .env. Must be imported before anything reads process.env.
import { fileURLToPath } from 'node:url';

try {
  process.loadEnvFile(fileURLToPath(new URL('../../.env', import.meta.url)));
} catch {
  // No .env — fine; the route reports a missing key with a clear message.
}
