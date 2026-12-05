export const CORE_VERSION = '0.1.0';

export function coreHealth(): { ok: boolean; version: string } {
  return { ok: true, version: CORE_VERSION };
}
export * from './store.js';
export * from './risk.js';
export * from './rollback.js';
export * from './note.js';
