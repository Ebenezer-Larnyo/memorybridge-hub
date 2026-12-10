'use strict';
/* Naviboa Near Me: opt-in worldwide public-map discovery plus curated pilot. */
(()=>{
const $=id=>document.getElementById(id);
const section=$('nearby');
if(!section)return;
const locationsURL='data/local-places.json';
const CENTERS={
  'santa barbara':[34.424,-119.704],
  'goleta':[34.438,-119.833],
  'montecito':[34.441,-119.633],
  'carpinteria':[34.399,-119.520],
  'isla vista':[34.411,-119.859],
  '93101':[34.424,-119.704],
  '93103':[34.426,-119.682],
  '93105':[34.440,-119.728],
  '93106':[34.412,-119.848],
  '93108':[34.440,-119.635],
  '93109':[34.402,-119.723],
  '93110':[34.445,-119.753],
  '93111':[34.442,-119.805],
  '93117':[34.436,-119.837],
  '93013':[34.399,-119.520],
  // Limited trusted fallbacks for frequently searched downtown Chicago.
  'chicago':[41.884,-87.627],
  'chicago loop':[41.884,-87.627],
  '60602':[41.884,-87.627]
};
const CATEGORY={
 dementia_care:'Dementia day programs',
 memory_clinic:'Memory and cognitive-care clinics',
 memory_cafe:'Memory cafés',
 caregiver:'Caregiver support',
 library:'Libraries',
 book_club:'Book clubs',
 social:'Community & senior activities',
 healthcare:'Clinics & hospitals (expertise unverified)'
};
const FAVORITE_CENTER=[34.429,-119.750];
let places=[],pilot=[],online=[],shown=[],origin=null,originLabel='',dataLoaded=false,requestId=0,resultsNotice='',searchState='idle';
let leaflet=null,map=null,layers=null,markers=new Map(),mapLoading=null,mapVisible=false;
const e=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
function status(s){$('nearby-status').textContent=s}
function sourceStatus(s){$('nearby-map-status').textContent=s}
function miles(a,b,c,d){
 const rad=Math.PI/180;
 const z=Math.sin((c-a)*rad/2)**2+Math.cos(a*rad)*Math.cos(c*rad)*Math.sin((d-b)*rad/2)**2;
 return 3958.7613*2*Math.atan2(Math.sqrt(z),Math.sqrt(1-z));
}
function parseArea(s){
 const k=s.trim().toLowerCase().replace(/,\s*(ca|california|usa|us)$/,'');
 const v=CENTERS[k];
 return v?{lat:v[0],lon:v[1],label:s.trim(),coarse:true}:null;
}
function directions(item){
 const u=new URL('https://www.google.com/maps/dir/');
 u.searchParams.set('api','1');
 u.searchParams.set('destination',item.source_kind==='community_map'?item.lat+','+item.lon:item.address);
 return u.toString();
}
function filtered(){
 const kind=$('nearby-kind').value;
 const term=$('nearby-search').value.trim().toLowerCase();
 const radius=Number($('nearby-radius').value);
 const specific=$('nearby-dementia-only').checked;
 const r=places.filter(p=>(!kind||p.category===kind)&&(!specific||p.dementia_specific)&&
   (!term||[p.name,p.address,p.description,p.city,CATEGORY[p.category]].join(' ').toLowerCase().includes(term)));
 const withDistance=r.map(p=>({...p,distance:origin?miles(origin.lat,origin.lon,p.lat,p.lon):null}));
 return withDistance.filter(p=>!origin||p.distance<=radius+0.01).sort((a,b)=>{
  if(origin&&a.distance!==b.distance)return a.distance-b.distance;
  return a.name.localeCompare(b.name);
 });
}
function card(item){
 const art=e('article',undefined,'nearby-card');
 art.dataset.placeId=item.id;
 const row=e('div',undefined,'nearby-card-header');
 const label=e('span',CATEGORY[item.category]||'Community resource','nearby-category');
 const tag=e('span',item.dementia_specific?'Dementia-focused':item.source_kind==='community_map'?'Unverified map listing':'General community activity',item.dementia_specific?'nearby-tag specific':'nearby-tag');
 row.append(label,tag);art.append(row);
 const h=e('h3'),link=e('a',item.name);
 link.href=item.website;link.target='_blank';link.rel='noopener noreferrer';
 h.append(link);art.append(h);
 art.append(e('p',item.description));
 const loc=e('p',item.address,'nearby-address');art.append(loc);
 if(item.distance!==null)art.append(e('p','Approximately '+item.distance.toFixed(1)+' miles away (straight-line)','nearby-distance'));
 const note=e('p',item.visit_note,'nearby-note');art.append(note);
 const detail=e('p',item.source_kind==='community_map'?'OpenStreetMap contributor listing · Not reviewed by Naviboa · Confirm all details':'Source checked '+item.source_checked_on+' · Map pin approximate · Confirm before visiting','nearby-meta');art.append(detail);
 const actions=e('div',undefined,'nearby-actions');
 const dir=e('a','Directions');dir.href=directions(item);dir.target='_blank';dir.rel='noopener noreferrer';dir.className='nearby-link';
 const provider=e('a',item.source_kind==='community_map'?'View OSM source':'Official source');provider.href=item.source_url;provider.target='_blank';provider.rel='noopener noreferrer';provider.className='nearby-link';
 const mapButton=e('button','Find on map');mapButton.type='button';mapButton.className='nearby-map-pin';
 mapButton.addEventListener('click',async()=>{await openMap(item.id)});
 actions.append(dir,provider,mapButton);
 if(item.phone){const call=e('a','Call');call.href='tel:'+item.phone;call.className='nearby-link';actions.append(call)}
 art.append(actions);return art;
}
function render(){
 if(!dataLoaded)return;
 shown=filtered();
 $('nearby-results').replaceChildren();
 $('nearby-count').textContent=shown.length+' '+(shown.length===1?'place':'places')+' shown';
 $('nearby-results').classList.toggle('empty-results',!shown.length);
 if(!shown.length){
   const message=searchState==='loading'?'Searching for nearby community places…':
     searchState==='error'?'The public map-data provider could not complete this search. This does NOT mean no services exist nearby. Try Google Maps below.':
     searchState==='empty'?'No listings were returned by this provider for these filters. Other facilities may exist nearby—try Google Maps below.':
     origin?'No places match the current filters or distance. Try another category or area.':
     'No listings match those filters. Clear the search or choose another category.';
   $('nearby-results').append(e('p',message,'nearby-empty'));
 }else shown.forEach(x=>$('nearby-results').append(card(x)));
 if(origin)status('Showing '+shown.length+' places within '+$('nearby-radius').value+' miles of '+originLabel+'. '+resultsNotice+' Distances are straight-line estimates.');
 else status('Showing '+shown.length+' sourced pilot places. Search any city, town or postcode worldwide, or opt into browser location.');
 updateMarkers();
}

function updateFallback(requestedPlace=''){
 const a=$('nearby-external-link'),wrap=$('nearby-fallback');
 if(!a||!wrap)return;
 const area=requestedPlace.trim()||(!origin?'':originLabel==='your current area'?
   origin.lat.toFixed(2)+','+origin.lon.toFixed(2):originLabel);
 if(!area){a.hidden=true;wrap.hidden=true;return}
 const u=new URL('https://www.google.com/maps/search/');
 u.searchParams.set('api','1');
 u.searchParams.set('query','dementia support near '+area);
 a.href=u.toString();a.hidden=false;wrap.hidden=false;
}
function displayChoices(list){
 const box=$('nearby-match-wrap'),select=$('nearby-match');
 select.replaceChildren();
 list.forEach((p,i)=>{const option=e('option',p.label);option.value=String(i);select.append(option)});
 box.hidden=!list.length;
}
let locationChoices=[];
async function discover(point,label){
 const epoch=++requestId;
 origin=point;originLabel=label;online=[];places=pilot.slice();resultsNotice='Searching public OpenStreetMap data…';searchState='loading';
 updateFallback();render();
 try{
  const G=window.NaviboaGlobalPlaces;
  if(!G)throw Error('World map lookup unavailable');
  const found=await G.searchNearby(point,Number($('nearby-radius').value),label);
  if(epoch!==requestId)return;
  online=found.filter(p=>!G.isPilotDuplicate(p,pilot)).slice(0,120);
  places=[...pilot,...online];searchState=online.length?'ready':'empty';
  const capped=Number($('nearby-radius').value)*1609.344>G.MAX_REMOTE_RADIUS_METERS;
  resultsNotice=online.length+' additional community map listings found (not reviewed). '+
   (capped?'Live search radius is limited to about 12 miles per query. Try a neighboring area for wider coverage. ':'')+
   'Dementia expertise and accessibility are unverified.';
  render();
 }catch{
  if(epoch!==requestId)return;
  online=[];places=pilot.slice();searchState='error';
  resultsNotice='The public map-data provider could not complete this request (unavailable or rate-limited). Source-checked places remain visible; try Google Maps for more options.';
  render();
 }
}
async function setArea(query){
 const G=window.NaviboaGlobalPlaces;
 displayChoices([]);locationChoices=[];
 updateFallback(query);
 const local=parseArea(query);
 if(local){await discover(local,local.label+' area');return}
 if(!G){status('World place search unavailable.');return}
 status('Looking up '+query+' on the map…');
 try{
  const found=await G.searchLocation(query);
  if(!found.length){status('The geocoder could not locate this place. Try a city with country, or use Google Maps below.');return}
  locationChoices=found;
  if(found.length===1)await discover(found[0],found[0].label);
  else{displayChoices(found);status('Choose the correct place from the results below, then click Use this location.');}
 }catch{status('Location lookup failed or was rate-limited; this does not mean there are no local services. Try Google Maps below.');}
}
async function loadLeaflet(){
 if(window.L)return window.L;
 if(mapLoading)return mapLoading;
 mapLoading=new Promise((resolve,reject)=>{
  const css=document.createElement('link');
  css.rel='stylesheet';
  css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  css.integrity='sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
  css.crossOrigin='anonymous';
  document.head.append(css);
  const script=document.createElement('script');
  script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  script.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
  script.crossOrigin='anonymous';
  script.onload=()=>window.L?resolve(window.L):reject(new Error('Map library unavailable'));
  script.onerror=()=>reject(new Error('Map library could not be downloaded'));
  document.head.append(script);
 });
 try{return await mapLoading}catch(err){mapLoading=null;throw err}
}
function updateMarkers(){
 if(!map||!layers||!window.L)return;
 layers.clearLayers();markers.clear();
 const grouped=new Map();
 for(const p of shown){
  const key=p.address;
  if(!grouped.has(key))grouped.set(key,[]);
  grouped.get(key).push(p);
 }
 for(const group of grouped.values()){
  const p=group[0];
  const marker=window.L.marker([p.lat,p.lon],{title:group.map(x=>x.name).join(' / ')});
  const wrap=e('div',undefined,'nearby-popup');
  for(const x of group){
   const title=e('strong',x.name);wrap.append(title);
   wrap.append(e('p',CATEGORY[x.category]||'Resource'));
   const link=e('a','Directions to exact address');link.href=directions(x);link.rel='noopener noreferrer';link.target='_blank';wrap.append(link);
  }
  wrap.append(e('small',group.some(x=>x.source_kind==='community_map')?'OSM listing, not verified; entrance may differ.':'Pin approximate; use street address for navigation.'));
  marker.bindPopup(wrap);
  marker.addTo(layers);
  for(const x of group)markers.set(x.id,marker);
 }
 if(shown.length){
  const bounds=window.L.latLngBounds(shown.map(p=>[p.lat,p.lon]));
  map.fitBounds(bounds.pad(0.17),{maxZoom:13,animate:false});
 }else map.setView(origin?[origin.lat,origin.lon]:FAVORITE_CENTER,10);
 setTimeout(()=>map.invalidateSize(false),25);
}
async function openMap(selected){
 if(!dataLoaded)return;
 if(!mapVisible){
  mapVisible=true;
  $('nearby-map-wrap').hidden=false;
  $('nearby-toggle-map').setAttribute('aria-expanded','true');
  $('nearby-toggle-map').textContent='Hide map';
  sourceStatus('Loading map. The external tile service receives map-view requests; Naviboa does not save your location.');
  try{
   leaflet=await loadLeaflet();
   if(!map){
     map=leaflet.map('nearby-map',{scrollWheelZoom:false,zoomControl:true}).setView(FAVORITE_CENTER,10);
     leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
       attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
       maxZoom:18
     }).addTo(map);
     layers=leaflet.layerGroup().addTo(map);
   }
   updateMarkers();
   sourceStatus('Map loaded. Community pins are unverified OSM data, and curated pins are approximate. Confirm the address before visiting.');
  }catch{
   mapVisible=false;
   $('nearby-map-wrap').hidden=true;
   $('nearby-toggle-map').textContent='Show interactive map';
   $('nearby-toggle-map').setAttribute('aria-expanded','false');
   status('The external map could not load. All resources and directions links remain available in the list.');
   return;
  }
 }else if(!selected){
  mapVisible=false;
  $('nearby-map-wrap').hidden=true;
  $('nearby-toggle-map').setAttribute('aria-expanded','false');
  $('nearby-toggle-map').textContent='Show interactive map';
  return;
 }
 if(map){map.invalidateSize(false);if(selected&&markers.get(selected)){
   const marker=markers.get(selected);
   map.panTo(marker.getLatLng(),{animate:false});
   marker.openPopup();
   $('nearby-map-wrap').scrollIntoView({block:'nearest'});
 }}
}

$('nearby-filters').addEventListener('submit',event=>{
 event.preventDefault();const q=$('nearby-area').value.trim();
 if(q)setArea(q);
 else if(origin)discover(origin,originLabel);
 else status('Enter a city or postcode worldwide, or use optional browser location.');
});
$('nearby-confirm').addEventListener('click',()=>{
 const place=locationChoices[Number($('nearby-match').value)];
 if(!place){status('Choose a valid location.');return}
 displayChoices([]);discover(place,place.label);
});
$('nearby-kind').addEventListener('change',render);
$('nearby-radius').addEventListener('change',()=>{
 render();if(origin)discover(origin,originLabel);
});
$('nearby-dementia-only').addEventListener('change',render);
$('nearby-search').addEventListener('input',render);
$('nearby-clear').addEventListener('click',()=>{
 ++requestId;$('nearby-filters').reset();origin=null;originLabel='';
 online=[];places=pilot.slice();resultsNotice='';locationChoices=[];searchState='idle';
 displayChoices([]);updateFallback();render();
});
$('nearby-use-location').addEventListener('click',()=>{
 if(!navigator.geolocation){status('Browser location unavailable. Enter a city or postcode.');return}
 status('Requesting location permission. If allowed, approximate area coordinates will be sent to the external map-data provider.');
 navigator.geolocation.getCurrentPosition(
  position=>{
   const lat=position.coords.latitude,lon=position.coords.longitude;
   if(!Number.isFinite(lat)||!Number.isFinite(lon)){status('Location unavailable.');return}
   try{
    const coarse=window.NaviboaGlobalPlaces.coords({lat,lon});
    $('nearby-area').value='';displayChoices([]);discover(coarse,'your current area');
   }catch{status('Location unavailable.')}
  },
  error=>status((error?.code===1?'Location permission declined.':'Could not determine location.')+' You can enter a city or postcode instead. Nothing was saved.'),
  {enableHighAccuracy:false,maximumAge:300000,timeout:10000}
 );
});
$('nearby-toggle-map').addEventListener('click',()=>openMap());
window.addEventListener('hashchange',()=>{
 if(location.hash==='#nearby'&&map&&mapVisible)setTimeout(()=>map.invalidateSize(false),100);
});
fetch(locationsURL,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Location directory unavailable');return r.json()})
.then(data=>{
 if(data.version!==1||!Array.isArray(data.locations))throw Error('Location format not supported');
 pilot=data.locations;places=pilot.slice();dataLoaded=true;updateFallback();
 render();
}).catch(()=>status('Location directory is temporarily unavailable. Use the public resource library while we restore it.'));
})();
