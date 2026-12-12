'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../nearby-global.js');
const one={type:'node',id:203,lat:48.86,lon:2.35,tags:{name:'Community Hall',amenity:'community_centre','addr:city':'Paris','addr:street':'Rue Rivoli','addr:housenumber':'2'}};
test('world coordinates are coarsened before provider lookup',()=>{
 const p=api.coords({lat:37.7749295,lon:-122.4194155});
 assert.deepEqual(p,{lat:37.77,lon:-122.42});
 const q=api.queryOverpass({lat:37.7749295,lon:-122.4194155},50);
 assert.match(q.query,/37\.77,-122\.42/);
 assert.equal(q.metres,20000);
 assert.doesNotMatch(q.query,/37\.7749295/);
 assert.throws(()=>api.coords({lat:91,lon:3}));
});
test('OSM generic venues are never classified as dementia-specific',()=>{
 const r=api.normalizeOSM(one,'Paris, France');
 assert.equal(r.category,'social');
 assert.equal(r.dementia_specific,false);
 assert.match(r.description,/not been reviewed/);
 assert.match(r.address,/Rue Rivoli/);
 assert.equal(r.source_url,'https://www.openstreetmap.org/node/203');
});
test('potential private, unrecognized, or unnamed OSM entries are ignored',()=>{
 assert.equal(api.normalizeOSM({...one,tags:{name:'Residential place',amenity:'house'}},'Paris'),null);
 assert.equal(api.normalizeOSM({...one,tags:{amenity:'library'}},'Paris'),null);
 assert.equal(api.normalizeOSM({...one,lat:999},'Paris'),null);
});
test('Photon global place results are returned with country labels',()=>{
 const d={features:[{geometry:{coordinates:[2.35,48.86]},properties:{name:'Paris',country:'France'}},{geometry:{coordinates:[-0.13,51.5]},properties:{name:'London',country:'United Kingdom'}}]};
 const places=api.normalizePhoton(d);
 assert.equal(places.length,2);
 assert.match(places[0].label,/France/);
});
test('Photon and Overpass are explicitly called and errors surface, no autocomplete',async()=>{
 let calls=[];
 const provider=async(url,opts)=>{
  calls.push(url);
  assert.equal(opts.method,'GET');
  assert.ok(opts.signal);
  return {ok:true,json:async()=>url.includes('photon')?{features:[{geometry:{coordinates:[7.44,46.95]},properties:{name:'Bern',country:'Switzerland'}}]}:{elements:[one]}};
 };
 const places=await api.searchLocation('Bern, Switzerland',provider);
 assert.equal(places.length,1);
 const results=await api.searchNearby({lat:46.95,lon:7.44},10,'Bern',provider);
 assert.equal(results.length,1);
 assert.equal(calls.length,2);
 assert.match(calls[0],/photon\.komoot\.io/);
 assert.match(calls[1],/(?:overpass\.kumi\.systems|overpass-api\.de)/);
});
test('URLs from OSM are sanitized before creating links',()=>{
 const r=api.normalizeOSM({...one,tags:{...one.tags,website:'javascript:alert(1)'}},'Paris');
 assert.equal(r.website,r.osm_url);
});

test('Overpass 200 response with timeout remark is failure, not zero resources',async()=>{
 const provider=async()=>({ok:true,json:async()=>({elements:[],remark:'runtime error: Query timed out'})});
 await assert.rejects(()=>api.searchNearby({lat:41.88,lon:-87.63},5,'Chicago 60602',provider),/did not complete|could not complete/);
});
test('successful empty provider reply remains distinct from an error',async()=>{
 const provider=async()=>({ok:true,json:async()=>({elements:[]})});
 const result=await api.searchNearby({lat:41.88,lon:-87.63},6,'Chicago',provider);
 assert.deepEqual(result,[]);
});
test('doctor and memory healthcare map tags are unverified, not certified',()=>{
 const x=api.normalizeOSM({...one,tags:{name:'Community Medical Clinic',healthcare:'doctor'}},'Chicago');
 assert.equal(x.category,'healthcare');
 assert.equal(x.dementia_specific,false);
});
