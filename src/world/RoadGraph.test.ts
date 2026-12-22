import {describe,it,expect} from 'vitest';
import {validateMainlineTransition,type RoadSegment,type RoadConnection} from './RoadGraph';
const source:RoadSegment={id:'a',length:160,lanes:3,outgoing:['b','exit']};
const main:RoadSegment={id:'b',length:160,lanes:2,outgoing:['c']};
const exit:RoadSegment={id:'exit',length:160,lanes:2,outgoing:['ramp-next']};
const through:RoadConnection={from:'a',to:'b',lanes:[{from:1,to:0},{from:2,to:1}]};
const diverge:RoadConnection={from:'a',to:'exit',lanes:[{from:0,to:0}]};
describe('mandatory exit for mainline lane drops',()=>{
  it('rejects a drop without an exit or with an unconnected exit',()=>{
    expect(validateMainlineTransition(source,main,[],[through])).toBe(false);
    expect(validateMainlineTransition(source,main,[exit],[through])).toBe(false);
  });
  it('rejects an exit that does not carry the removed lane or has no onward route',()=>{
    expect(validateMainlineTransition(source,main,[exit],[through,{...diverge,lanes:[{from:1,to:0}]}])).toBe(false);
    expect(validateMainlineTransition(source,main,[{...exit,outgoing:[]}],[through,diverge])).toBe(false);
  });
  it('accepts a drop only with the removed lane routed to an onward exit',()=>{
    expect(validateMainlineTransition(source,main,[exit],[through,diverge])).toBe(true);
  });
});
