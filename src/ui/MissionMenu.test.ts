import {describe,it,expect} from 'vitest';import {missionIndex,wrapMission,missionUrl} from './MissionMenu';
describe('mission routing',()=>{it('preserves direct map mapping and wraps',()=>{expect(missionIndex('expressway')).toBe(0);expect(missionIndex('mountain')).toBe(2);expect(missionIndex(null)).toBe(1);expect(wrapMission(-1)).toBe(3);expect(wrapMission(4)).toBe(0);});it('locks unavailable route and preserves diagnostics',()=>{expect(missionUrl('perfTrace=1',3,'x','',true)).toBeNull();const p=new URLSearchParams(missionUrl('perfTrace=1',0,'x','full',false)!);expect(p.get('map')).toBe('expressway');expect(p.get('car')).toBe('x');expect(p.get('perfTrace')).toBe('1');expect(p.get('audio')).toBe('off');});});
import {missionPreview} from './MissionMenu';
it('maps artwork to all four cards',()=>{expect(missionPreview(0)).toMatch(/images\/missions\/expressway\.webp$/);expect(missionPreview(1)).toMatch(/arena\.webp$/);expect(missionPreview(2)).toMatch(/mountain\.webp$/);expect(missionPreview(3)).toMatch(/locked\.webp$/);});

import {gamepadDirection} from './MissionMenu';
it('uses dead zone and d-pad',()=>{expect(gamepadDirection(.2,false,false)).toBe(0);expect(gamepadDirection(-.8,false,false)).toBe(-1);expect(gamepadDirection(0,false,true)).toBe(1);});

import {resolveMissionPreview} from './MissionMenu';
it('resolves mission artwork against document rather than bundled CSS directory',()=>{expect(resolveMissionPreview(0,'https://eznzz.github.io/nihongo-rush/')).toBe('https://eznzz.github.io/nihongo-rush/images/missions/expressway.webp');expect(resolveMissionPreview(3,'https://eznzz.github.io/nihongo-rush/')).toBe('https://eznzz.github.io/nihongo-rush/images/missions/locked.webp');});
