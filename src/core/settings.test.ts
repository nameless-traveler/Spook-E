import fc from 'fast-check';
import { DEFAULT_SETTINGS, loadSettings, parseSettings, saveSettings } from './settings';
import { GAP_LIMIT_MAX_SEC, GAP_LIMIT_MIN_SEC } from '../config/scare.config';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
}

describe('settings', () => {
  it('always returns valid settings, whatever was stored', () => {
    fc.assert(
      fc.property(fc.anything(), (raw) => {
        const s = parseSettings(raw);
        expect(s.minGapSec).toBeGreaterThanOrEqual(GAP_LIMIT_MIN_SEC);
        expect(s.maxGapSec).toBeGreaterThanOrEqual(s.minGapSec);
        expect(s.maxGapSec).toBeLessThanOrEqual(GAP_LIMIT_MAX_SEC);
        expect(Number.isInteger(s.minGapSec) && Number.isInteger(s.maxGapSec)).toBe(true);
        expect(s.gameVolume).toBeGreaterThanOrEqual(0);
        expect(s.gameVolume).toBeLessThanOrEqual(1);
      }),
    );
  });

  it('survives malformed JSON in storage', () => {
    fc.assert(
      fc.property(fc.string(), (text) => {
        const s = loadSettings(memoryStorage({ 'spook-e:settings:v1': text }));
        expect(s.maxGapSec).toBeGreaterThanOrEqual(s.minGapSec);
      }),
    );
  });

  it('round-trips valid settings', () => {
    const storage = memoryStorage();
    saveSettings({ minGapSec: 30, maxGapSec: 90, gameVolume: 0.25 }, storage);
    expect(loadSettings(storage)).toEqual({ minGapSec: 30, maxGapSec: 90, gameVolume: 0.25 });
  });

  it('uses defaults when nothing is stored', () => {
    expect(loadSettings(memoryStorage())).toEqual(DEFAULT_SETTINGS);
  });
});
