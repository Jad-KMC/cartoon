// Node-only: manifest identity for stale-output checks. Kept out of index.ts so
// browser bundles never pull in node:crypto.
import {createHash} from 'node:crypto';

export function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object')
    return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical((value as Record<string, unknown>)[k])).join(',') + '}';
  return JSON.stringify(value);
}

export function manifestId(manifest: unknown) {
  return 'sha256:' + createHash('sha256').update(canonical(manifest)).digest('hex');
}
