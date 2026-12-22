import {LANE_WIDTH,SHOULDER,MAIN_HALF_WIDTH} from './RoadCrossSection';
import {sampleJunction,type JunctionSpec} from './JunctionAlignment';
export type EdgePair=readonly [number,number];
export type JunctionDeck={main:EdgePair;exit:EdgePair;gore:EdgePair};
/** Partition the original three-lane deck at the outer lane divider.
 * The removed lane always has a companion exit strip. At zero separation
 * the strips share one edge; shoulder space grows into the separation.
 * This is a geometric prototype, not an active route or collision surface.
 */
export function junctionDeck(spec:JunctionSpec,s:number):JunctionDeck {
  const displacement=sampleJunction(spec,s).offset;
  const side=Math.sign(spec.offset);
  const divider=LANE_WIDTH/2;
  const gap=Math.abs(displacement);
  const shoulder=Math.min(SHOULDER,gap/2);
  const mainEdge=divider+shoulder;
  const exitInner=divider+gap-shoulder;
  const exitOuter=MAIN_HALF_WIDTH+gap;
  return side<0
    ? {main:[-mainEdge,MAIN_HALF_WIDTH],exit:[-exitOuter,-exitInner],gore:[-exitInner,-mainEdge]}
    : {main:[-MAIN_HALF_WIDTH,mainEdge],exit:[exitInner,exitOuter],gore:[mainEdge,exitInner]};
}
