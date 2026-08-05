import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * Loaded via Node's built-in `process.loadEnvFile` (Node >= 20.12) rather than a
 * `dotenv` dependency. One fewer package in a repo whose whole point is that its
 * dependency list is short and justified.
 *
 * `.env` is optional: both targets are public, so the defaults below let a reviewer
 * run `npm test` with zero setup. `.env` exists to repoint the suite at another
 * environment without touching code.
 */
const envFile = resolve(repoRoot, '.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const read = (key: string, fallback: string): string => {
  const value = process.env[key];
  return value === undefined || value === '' ? fallback : value;
};

export const env = {
  ui: {
    baseURL: read('UI_BASE_URL', 'https://www.saucedemo.com'),
    username: read('UI_USERNAME', 'standard_user'),
    password: read('UI_PASSWORD', 'secret_sauce'),
  },
  api: {
    baseURL: read('API_BASE_URL', 'https://restful-booker.herokuapp.com'),
    username: read('API_USERNAME', 'admin'),
    password: read('API_PASSWORD', 'password123'),
  },
} as const;

/**
 * Where the `setup` project parks the authenticated browser state. Gitignored.
 * Only `auth.setup.ts` writes here; tests only ever read it via project config.
 */
export const STORAGE_STATE = resolve(repoRoot, '.auth', 'standard_user.json');

export const isCI = !!process.env.CI;
