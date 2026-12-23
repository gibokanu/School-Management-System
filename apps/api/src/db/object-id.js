import { randomBytes } from 'node:crypto';

const processPart = randomBytes(5).toString('hex');
let counter = randomBytes(3).readUIntBE(0, 3);

/**
 * Creates a 24-character hex id: seconds since epoch, a per-process random
 * part and a counter. Ids sort by creation time and match the id format that
 * request validation (and records exported from the old database) use.
 */
export function newId() {
  counter = (counter + 1) % 0x1000000;
  const seconds = Math.floor(Date.now() / 1000);
  return `${seconds.toString(16).padStart(8, '0')}${processPart}${counter
    .toString(16)
    .padStart(6, '0')}`;
}
