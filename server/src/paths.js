// Where the server keeps its files (SQLite database, key files). Locally: server/data/.
// On a host, set DATA_DIR to a persistent volume (e.g. /data on Railway).
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DATA_DIR = process.env.DATA_DIR
  ? resolve(process.env.DATA_DIR)
  : fileURLToPath(new URL('../data/', import.meta.url));
