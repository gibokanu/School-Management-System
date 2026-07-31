import { pathToFileURL } from 'node:url';

export function isCliEntrypoint(importMetaUrl) {
  return importMetaUrl === pathToFileURL(process.argv[1]).href;
}
