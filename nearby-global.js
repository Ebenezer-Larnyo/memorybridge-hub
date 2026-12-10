'use strict';
/* Opt-in world-wide OpenStreetMap discovery (beta).
   The default curated directory remains separately sourced.
   No API calls happen on load; no persistent location storage. */
(function(root){
const PHOTON='https://photon.komoot.io/api/';
const OVERPASS_SERVERS=['https://overpass.kumi.systems/api/interpreter','https://overpass-api.de/api/interpreter'];
const MAX_REMOTE_RADIUS_METERS=20000;
const cache=new Map();
function range(n,min,max){return typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max}
function coords(point){
 if(!point||!range(point.lat,-90,90)||!range(point.lon,-180,180))throw Error('Invalid search location');
 return {lat:Math.round(point.lat*100)/100,lon:Math.round(point.lon*100)/100};
}
function safeUrl(str){
 if(typeof str!=='string'||str.length>500)return null;
 try{const u=new URL(str);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}
}
function titleCaseAddress(tags,area){
 const street=[tags['addr:housenumber'],tags['addr:street']].filter(Boolean).join(' ');
 const components=[street,tags['addr:city']||tags['addr:town'],tags['addr:state'],tags['addr:postcode'],tags['addr:country']].filter(Boolean);
 return components.length?components.join(', '):'Street address not listed in map data · '+(area||'Location from map');
}
function category(tags){
 const amenity=tags.amenity||'',health=tags.healthcare||'',social=tags.social_facility||'';
 const name=String(tags.name||'');
 if(amenity==='library')return /book club/i.test(name)?'book_club':'library';
 if(amenity==='community_centre'||amenity==='social_centre'||amenity==='arts_centre')return 'social';
 if(amenity==='social_facility'&&['day_care','assisted_living','nursing_home'].includes(social))return 'caregiver';
 if(['hospital','clinic','doctors'].includes(amenity)||['hospital','clinic','doctor','counselling'].includes(health))return 'healthcare';
 return null;
}
function normalizeOSM(element,area){
 if(!element||!['node','way','relation'].includes(element.type)||!Number.isSafeInteger(element.id)||element.id<=0)return null;
 const t=element.tags||{};
 const lat=Number.isFinite(element.lat)?element.lat:element.center?.lat;
 const lon=Number.isFinite(element.lon)?element.lon:element.center?.lon;
 if(!range(lat,-90,90)||!range(lon,-180,180))return null;
 let c=category(t);
 if(!c && /dementia|alzheimer|memory caf[eé]|memory clinic/i.test(String(t.name||'')))c='memory_cafe';
 else if(!c && /book club|reading group/i.test(String(t.name||'')))c='book_club';
 else if(!c && /caregiver|carer support|support group/i.test(String(t.name||'')))c='caregiver';
 const name=typeof t.name==='string'?t.name.trim().slice(0,120):'';
 if(!c||name.length<3)return null;
 const osmUrl='https://www.openstreetmap.org/'+element.type+'/'+element.id;
 const sourceWebsite=safeUrl(t.website||t['contact:website']);
 const site=sourceWebsite||osmUrl;
 const serviceTitle={memory_cafe:'Dementia or memory-related venue (programs unverified)',library:'Public library (services unverified)',book_club:'Book club (not dementia-specific)',social:'Community activity venue (programs unverified)',caregiver:'Care facility (services unverified)',healthcare:'Health facility (dementia expertise unverified)'}[c];
 return {
  id:'osm-'+element.type+'-'+element.id,
  name,category:c,dementia_specific:false,
  source_kind:'community_map',source_url:osmUrl,website:site,
  description:serviceTitle+'. This public map listing has not been reviewed by Naviboa.',
  address:titleCaseAddress(t,area),city:t['addr:city']||area||'',
  lat,lon,coordinate_quality:'openstreetmap',
  visit_note:'Community map data is not a referral or endorsement. Confirm current services, accessibility, schedules and suitability directly with the provider.',
  source_checked_on:null,retrieved_on:new Date().toISOString().slice(0,10),
  phone:typeof (t.phone||t['contact:phone'])==='string'?String(t.phone||t['contact:phone']).slice(0,80):null,
  osm_url:osmUrl
 };
}
function photonLabel(f){
 const p=f.properties||{};
 const a=[p.name||p.city||p.postcode,p.city!==p.name?p.city:null,p.state,p.country].filter(Boolean).map(x=>String(x).slice(0,90));
 return [...new Set(a)].join(', ');
}
function normalizePhoton(data){
 if(!data||!Array.isArray(data.features))return [];
 const out=[],seen=new Set();
 for(const f of data.features.slice(0,12)){
  if(!Array.isArray(f.geometry?.coordinates))continue;
  const [lon,lat]=f.geometry.coordinates;
  if(!range(lat,-90,90)||!range(lon,-180,180))continue;
  const label=photonLabel(f);
  if(!label||seen.has(label))continue;
  seen.add(label);out.push({lat,lon,label});
  if(out.length>=5)break;
 }
 return out;
}
function queryOverpass(point,radiusMiles,searchTerm='',maxRadius=MAX_REMOTE_RADIUS_METERS){
 const {lat,lon}=coords(point);
 const metres=Math.min(maxRadius,Math.max(1600,Math.round(Number(radiusMiles)*1609.344)||10000));
 // Narrow OSM categories, finite search radius, hard 120-feature response cap.
 const around='(around:'+metres+','+lat+','+lon+')';
 const words=String(searchTerm||'').trim().slice(0,70).replace(/[^a-zA-Z0-9 à-ÿ'-]/g,' ').trim();
 const safe=words.replace(/[\\"']/g,'').replace(/\\s+/g,' ');
 const custom=safe.length>=3?'nwr'+around+'["name"~"'+safe+'",i];':'';
 const query='[out:json][timeout:20][maxsize:53687091];('+
 'nwr'+around+'["amenity"~"^(library|community_centre|social_centre|arts_centre|clinic|hospital)$"];'+
 'nwr'+around+'["amenity"="social_facility"]["social_facility"~"^(day_care|assisted_living|nursing_home)$"];'+
 'nwr'+around+'["healthcare"~"^(clinic|hospital|doctor|counselling)$"];'+
 custom+
 ');out center 120;';
 return {query,metres,lat,lon};
}
async function readJson(url,opts={},fetcher){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),opts.timeoutMs||18000);
 try{
  const f=fetcher||root.fetch.bind(root);
  const res=await f(url,{method:'GET',headers:{Accept:'application/json'},signal:controller.signal});
  if(!res.ok)throw Error('Place provider unavailable ('+res.status+')');
  return await res.json();
 }finally{clearTimeout(timeout)}
}
async function searchLocation(search,fetcher){
 const query=String(search||'').trim().slice(0,100);
 if(query.length<2)throw Error('Enter a city, town or postcode and country.');
 const cacheKey='place:'+query.toLowerCase();
 if(cache.has(cacheKey))return cache.get(cacheKey);
 const url=PHOTON+'?q='+encodeURIComponent(query)+'&limit=5&lang=en';
 const data=await readJson(url,{timeoutMs:12000},fetcher);
 const results=normalizePhoton(data);
 cache.set(cacheKey,results);
 return results;
}
async function searchNearby(point,radiusMiles,area,fetcher,searchTerm=''){
 const q=queryOverpass(point,radiusMiles,searchTerm);
 const key='osm:'+q.lat+','+q.lon+':'+q.metres+':'+String(searchTerm).toLowerCase();
 const hit=cache.get(key);
 if(hit&&hit.expires>Date.now())return hit.items;
 // Public Overpass hosts can be rate-limited; retry via an independent provider,
 // then reduce the query size instead of returning a misleading empty directory.
 let data=null,lastError=null,effectiveRadius=q.metres;
 const attempts=[
   {server:OVERPASS_SERVERS[0],query:q.query,radius:q.metres},
   {server:OVERPASS_SERVERS[1],query:q.query,radius:q.metres},
   {server:OVERPASS_SERVERS[0],query:queryOverpass(point,radiusMiles,searchTerm,5000).query,radius:5000},
   {server:OVERPASS_SERVERS[1],query:queryOverpass(point,radiusMiles,searchTerm,5000).query,radius:5000}
 ];
 for(const attempt of attempts){
  try{
   const candidate=await readJson(attempt.server+'?data='+encodeURIComponent(attempt.query),{timeoutMs:13000},fetcher);
   if(!candidate||!Array.isArray(candidate.elements)||candidate.remark)throw Error('Map provider did not complete query');
   data=candidate;effectiveRadius=attempt.radius;break;
  }catch(err){lastError=err}
 }
 if(!data)throw lastError||Error('All map providers are unavailable');
 const items=[],seen=new Set();
 for(const el of data.elements){
  const p=normalizeOSM(el,area);
  if(p&&!seen.has(p.id)){items.push(p);seen.add(p.id)}
 }
 cache.set(key,{items,expires:Date.now()+15*60*1000,effectiveRadius});
 return items;
}
function isPilotDuplicate(p,pilots){
 const clean=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const a=clean(p.name);
 if(!a)return false;
 return pilots.some(q=>clean(q.name)===a &&
   Math.abs(q.lat-p.lat)<0.015&&Math.abs(q.lon-p.lon)<0.015);
}
const api={searchLocation,searchNearby,normalizeOSM,normalizePhoton,queryOverpass,coords,isPilotDuplicate,MAX_REMOTE_RADIUS_METERS};
root.NaviboaGlobalPlaces=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
