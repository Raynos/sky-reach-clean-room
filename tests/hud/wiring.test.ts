/**
 * Compile-time contract: the real game objects satisfy the menus' narrow
 * deps. Type-only imports, so nothing heavy loads at runtime; `pnpm typecheck`
 * is what really runs this test.
 */
import { describe, expect, it } from 'vitest';
import type { Game } from '../../src/game/game';
import type { GameAudio } from '../../src/core/audio';
import type { MenuDeps, Menus } from '../../src/hud/menus';
import type { Hud } from '../../src/hud/hud';

function wire(g: Game, audio: GameAudio, setQuality: MenuDeps['setQuality']): MenuDeps {
  return {
    root: g.hud.root,
    rpg: g.rpg,
    director: g.director,
    world: g.world,
    sites: g.sites,
    player: g.player,
    input: g.input,
    audio,
    quality: () => g.engine.quality.name,
    setQuality,
    layout: () => g.hud.layout,
    onTeleport: (yaw) => g.rig.snapBehind(yaw),
  };
}

function hook(hud: Hud, menus: Menus): void {
  hud.onMenu = (n) => menus.toggle(n);
  hud.onShop = (id) => menus.open('shop', id);
  hud.onBounty = () => menus.open('bounty');
}

describe('menus wiring', () => {
  it('lines up with the game types', () => {
    expect(typeof wire).toBe('function');
    expect(typeof hook).toBe('function');
  });
});
