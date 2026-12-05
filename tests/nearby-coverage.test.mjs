import test from 'node:test';
import assert from 'node:assert/strict';
import { completeNearbyHotelCheck, countryFallbackAllowed } from '../src/lib/mobile/nearby-travel-area.ts';
const state={loading:false,error:false,metro:"complete"};
test("a clear positive reply from both place lookups can establish no coverage",()=>{
  for(const metro of ["complete","not-needed"]) {
    const checked=completeNearbyHotelCheck({...state,metro},{available:true});
    assert.equal(countryFallbackAllowed({checked,local:0,metro:0}),true);
    assert.equal(countryFallbackAllowed({checked,local:1,metro:0}),false);
    assert.equal(countryFallbackAllowed({checked,local:0,metro:1}),false);
  }
});
test("a network failure, stale or partial cache, or pending metro isn't empty inventory",()=>{
  for(const [status,source] of [
    [{...state,loading:true},{available:true}],
    [{...state,error:true},{available:false}],
    [{...state,metro:"pending"},{available:true}],
    [{...state,metro:"partial"},{available:true}],
    [state,{available:true,partial:true}],
    [state,{available:true,stale:true}],
    [state,{available:false}],
    [state,null],
  ]) assert.equal(countryFallbackAllowed({
    checked:completeNearbyHotelCheck(status,source),local:0,metro:0,
  }),false);
});