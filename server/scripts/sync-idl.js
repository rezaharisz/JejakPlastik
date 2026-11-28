// Copies the IDL from `anchor build` into the server. Run after every program build.
import { mkdirSync, copyFileSync } from 'node:fs';

mkdirSync('idl', { recursive: true });
copyFileSync('../program/target/idl/jejak_plastik.json', 'idl/jejak_plastik.json');
console.log('IDL copied to server/idl');
