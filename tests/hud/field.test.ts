import { describe,expect,it } from 'vitest';
import { conBands, relativeStrength } from '../../src/hud/field';
import { makeHarness } from '../rpg/helpers';
import { levelDiffXpScale } from '../../src/game/rpg/progression';

describe('field signs',()=>{
  it('distinguishes the same creature before and after gaining levels',()=>{
    expect([10,8,6,4,2].map(n=>relativeStrength(6,n))).toEqual(conBands);
    expect(relativeStrength(1,1)).toBe('even');
    expect(relativeStrength(11,12)).toBe('even');
    expect(relativeStrength(5,1)).toBe('perilous');
    // The five flags agree with the direction of the XP gradient.
    for(let n=1;n<=12;n++){
      const flags=Array.from({length:12},(_,i)=>conBands.indexOf(relativeStrength(i+1,n)));
      for(let j=1;j<12;j++){
        expect(flags[j]).toBeGreaterThanOrEqual(flags[j-1]);
        if(flags[j]>flags[j-1])expect(levelDiffXpScale(j+1,n)).toBeGreaterThan(levelDiffXpScale(j,n));
      }
    }
  });
  it('keeps Brisa’s offer out of sight until the work and the level allow it',()=>{
    const {rpg}=makeHarness();
    expect(rpg.npcMarker('brisa')).toBeNull();
    rpg.dev.completeQuest('mq01');
    rpg.dev.completeQuest('mq02');
    rpg.dev.setLevel(2);
    expect(rpg.npcMarker('brisa')).toBe('later');
    expect(rpg.quests.futureLevel('brisa')).toBe(3);
    expect(rpg.quests.canAccept('sq_courier')).toBe(false);
    rpg.dev.setLevel(3);
    expect(rpg.npcMarker('brisa')).toBe('available');
    expect(rpg.quests.canAccept('sq_courier')).toBe(true);
    expect(rpg.quests.futureLevel('brisa')).toBeNull();
    rpg.quests.accept('sq_courier');
    expect(rpg.npcMarker('brisa')).toBe('progress');
    rpg.dispose();
  });
});
