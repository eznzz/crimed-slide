import {describe,it,expect} from 'vitest';
import {drivingLayersTelemetry,referenceAudioProfile} from './DrivingLayers';
import type {VehiclePhysics} from '../physics/VehiclePhysics';
import {sampleAsphalt} from '../physics/SurfaceModel';
const make=(speed:number,slip:number,angle=0)=>({
 telemetry:{speedKmh:speed},
 wheels:{FL:{slip,slipAngle:angle},FR:{slip:0,slipAngle:0},RL:{slip:0,slipAngle:0},RR:{slip:0,slipAngle:0}}
}) as unknown as VehiclePhysics;
describe('instant driving layers',()=>{
 it('quiet when idle and disabled',()=>{
  expect(drivingLayersTelemetry(make(0,0),sampleAsphalt(0),true)).toEqual({road:0,skid:0});
  expect(drivingLayersTelemetry(make(100,1),sampleAsphalt(0),false)).toEqual({road:0,skid:0});
 });
 it('road follows speed and skids follow slip, not engine rpm',()=>{
  const low=drivingLayersTelemetry(make(20,0),sampleAsphalt(0),true);
  const high=drivingLayersTelemetry(make(110,0),sampleAsphalt(0),true);
  const slide=drivingLayersTelemetry(make(110,.7),sampleAsphalt(0),true);
  expect(high.road).toBeGreaterThan(low.road);
  expect(high.skid).toBe(0);
  expect(slide.skid).toBeGreaterThan(0);
 });
 it('clamps extreme telemetry safely',()=>{
  const v=drivingLayersTelemetry(make(Infinity,Infinity),sampleAsphalt(0),true);
  expect(Number.isFinite(v.road)&&Number.isFinite(v.skid)).toBe(true);
 });
 it('targets stock S15 as a candidate, not an accepted reference',()=>{
  expect(referenceAudioProfile.id).toBe('stock-s15');
 });
});
