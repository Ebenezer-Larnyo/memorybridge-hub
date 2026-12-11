'use strict';
/* Naviboa worldwide resource lookup powered by Google Maps search URLs.
   Optional Maps Embed API: set a browser-restricted Maps Embed API key in
   window.NAVIBOA_MAPS_EMBED_KEY before loading this script.
   Google does not provide a supported, keyless embedded search iframe. */
(()=>{
 const $=id=>document.getElementById(id);
 if(!$('nearby-filters'))return;
 let currentUrl='',locationLabel='',hasSearched=false;
 const types={dementia_care:'dementia day programs',memory_clinic:'memory clinics cognitive care',memory_cafe:'memory cafés dementia',caregiver:'dementia caregiver support groups',library:'public libraries',book_club:'book clubs',social:'senior community activities',healthcare:'clinics and hospitals'};
 const key=String(window.NAVIBOA_MAPS_EMBED_KEY||'').trim();
 const safe=s=>String(s||'').trim().slice(0,120);
 function concept(){
  const custom=safe($('nearby-search').value),type=types[$('nearby-kind').value]||'';
  const focus=$('nearby-dementia-only').checked;
  return [custom || type || 'dementia support services',focus&&!/dementia|alzheimer|memory/i.test(custom||type)?'dementia':''].filter(Boolean).join(' ');
 }
 function linkFor(query){const u=new URL('https://www.google.com/maps/search/');u.searchParams.set('api','1');u.searchParams.set('query',query);return u.href}
 function configure(){
  const area=safe($('nearby-area').value)||locationLabel;
  const link=$('nearby-external-link'),box=$('nearby-fallback');
  if(!area){link.hidden=true;box.hidden=true;return null}
  const query=concept()+' near '+area;
  currentUrl=linkFor(query);
  link.href=currentUrl;link.hidden=false;box.hidden=false;
  return query;
 }
 function show(){
  const query=configure();
  if(!query){$('nearby-status').textContent='Enter a city, town or postcode, or choose Use my location.';return}
  const mapwrap=$('nearby-map-wrap'),map=$('nearby-map');
  $('nearby-results').replaceChildren();
  if(key){
   const u=new URL('https://www.google.com/maps/embed/v1/search');
   u.searchParams.set('key',key);u.searchParams.set('q',query);
   const frame=document.createElement('iframe');
   frame.title='Google Maps results for '+query;
   frame.src=u.href;frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';
   frame.allowFullscreen=true;frame.className='nearby-google-frame';
   map.replaceChildren(frame);mapwrap.hidden=false;
   $('nearby-status').textContent='Results for '+query+'. Select a pin to explore.';
   $('nearby-map-status').textContent='Results are supplied by Google Maps; contact providers to confirm services.';
   $('nearby-toggle-map').hidden=false;$('nearby-toggle-map').textContent='Hide Google map';$('nearby-toggle-map').setAttribute('aria-expanded','true');
  }else{
   map.replaceChildren();mapwrap.hidden=true;
   $('nearby-status').textContent='Google Maps search ready for '+query+'. Use the purple button to see matching places, contact details and directions.';
   $('nearby-map-status').textContent='';
   $('nearby-toggle-map').hidden=true;
   const p=document.createElement('p');
   p.className='nearby-empty';
   p.textContent='The embedded map is not configured. Use the Google Maps link below to browse matching places.';
   $('nearby-results').append(p);
  }
  hasSearched=true;
 }
 $('nearby-filters').addEventListener('submit',e=>{e.preventDefault();show()});
 $('nearby-area').addEventListener('input',()=>{locationLabel='';configure()});
 for(const id of ['nearby-search','nearby-kind','nearby-dementia-only']){
  $(id).addEventListener('change',()=>{configure();if(hasSearched)show()});
  if(id==='nearby-search')$(id).addEventListener('input',configure);
 }
 const shortcuts=Array.from(document.querySelectorAll('[data-nearby-kind]'));
 function syncShortcuts(){shortcuts.forEach(b=>b.setAttribute('aria-pressed',String($('nearby-kind').value===b.dataset.nearbyKind&&!$('nearby-search').value.trim())))}
 shortcuts.forEach(button=>button.addEventListener('click',()=>{
  $('nearby-kind').value=button.dataset.nearbyKind;
  $('nearby-search').value='';syncShortcuts();configure();
  if(safe($('nearby-area').value)||locationLabel)show();
  else $('nearby-area').focus();
 }));
 $('nearby-kind').addEventListener('change',syncShortcuts);
 $('nearby-search').addEventListener('input',syncShortcuts);
 syncShortcuts();
 $('nearby-clear').addEventListener('click',()=>{
  $('nearby-filters').reset();locationLabel='';currentUrl='';hasSearched=false;syncShortcuts();
  $('nearby-map-wrap').hidden=true;$('nearby-map').replaceChildren();
  $('nearby-results').replaceChildren();
  $('nearby-status').textContent='Enter a location and choose Find places to search Google Maps.';
  $('nearby-toggle-map').hidden=true;configure();
 });
 $('nearby-use-location').addEventListener('click',()=>{
  if(!navigator.geolocation){$('nearby-status').textContent='Location unavailable. Enter a city or postcode.';return}
  $('nearby-status').textContent='Requesting browser location permission…';
  navigator.geolocation.getCurrentPosition(p=>{
   const lat=p.coords.latitude,lon=p.coords.longitude;
   if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
   locationLabel=lat.toFixed(2)+','+lon.toFixed(2);
   $('nearby-area').value='';show();
  },()=>{$('nearby-status').textContent='Location unavailable or permission declined. Enter a city or postcode instead.'},{enableHighAccuracy:false,timeout:10000});
 });
 $('nearby-toggle-map').addEventListener('click',()=>{
  if(!key||!currentUrl)return;
  const wrap=$('nearby-map-wrap');wrap.hidden=!wrap.hidden;
  $('nearby-toggle-map').textContent=wrap.hidden?'Show Google map':'Hide Google map';
  $('nearby-toggle-map').setAttribute('aria-expanded',String(!wrap.hidden));
 });
 $('nearby-toggle-map').hidden=true;
 $('nearby-status').textContent='Search any city or postcode worldwide using Google Maps.';
})();