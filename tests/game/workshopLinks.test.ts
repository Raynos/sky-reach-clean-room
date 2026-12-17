import { describe, expect, it } from 'vitest';
import { encounters } from '../../src/studio/encounters';
import { heightsTakes } from '../../src/studio/heights';
import { readVariant } from '../../src/studio/variant';

describe('links into the comparison workshop', () => {
  it('opens every offered encounter, including the signal flight', () => {
    for (const key of Object.keys(encounters)) {
      const url = new URL('?studio=encounters&variant=' + key, 'http://localhost/play/');
      expect(readVariant(encounters, url.searchParams.get('variant'), 'bell')).toBe(key);
    }
    expect(readVariant(encounters, 'terns', 'bell')).toBe('terns');
  });

  it('does not activate an inherited property or a take from another stage', () => {
    for (const key of [null, '', 'constructor', '__proto__', 'toString', 'song', 'old-link']) {
      expect(readVariant(encounters, key, 'bell')).toBe('bell');
    }
    expect(readVariant(heightsTakes, 'song', 'sweep')).toBe('song');
    expect(readVariant(heightsTakes, 'terns', 'sweep')).toBe('sweep');
  });
});
