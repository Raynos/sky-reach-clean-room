import { expect, it } from 'vitest';
import { returnNote } from '../../src/hud/recovery';

it('uses the last blow, the charged amount and the live return site', () => {
  const gale = { name: 'Galecaller', defId: 'elite_gale', kind: 'stormcrow' };
  const note = returnNote(gale, 177, 'heights_dock', false);
  expect(note.cause).toBe('Fell to Galecaller');
  expect(note.heading).toContain('Heights Dock');
  expect(note.heading).toContain('177 marks lost');
  expect(note.tip).toMatch(/ring/);
  expect(returnNote({ ...gale, defId: 'stormcrow' }, 1, 'westgate', false).tip).toMatch(/dive/);
  expect(returnNote({ name: 'The Keelwarden', kind: 'keelwarden' }, 1, 'rootvault_g3', false)).toEqual({
    cause: 'Fell to the Keelwarden', heading: 'Back to Third Gallery  ·  1 mark lost', tip: 'Turn the vane as the fist rises.',
  });
});

it('separates a cloud catch from a fatal landing and an unattributed blow', () => {
  const cloud = returnNote('cloud', 0, 'westgate', true);
  expect(cloud.heading).toContain('No marks lost');
  expect(cloud.tip).toBe('');
  expect(cloud.cause).toMatch(/clouds/);
  expect(returnNote('fall', 7, 'westgate', false).tip).toMatch(/fan/);
  expect(returnNote(null, 0, 'storm_crown', false).cause).toBe('You fell in battle');
});
