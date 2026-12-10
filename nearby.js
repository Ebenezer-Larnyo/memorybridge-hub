'use strict';
/* Naviboa worldwide resource lookup powered by Google Maps search URLs.
   Optional Maps Embed API: set a browser-restricted Maps Embed API key in
   window.NAVIBOA_MAPS_EMBED_KEY before loading this script.
   Google does not provide a supported, keyless embedded search iframe. */
(()=>{
 const $=id=>document.getElementById(id);
 if(!$('nearby-filters'))return;
 let currentUrl='',currentQuery='',currentArea='',locationLabel='';
 const types={dementia_care:'dementia day programs',memory_clinic:'memory clinics cognitive care',memory_cafe:'memory cafés dementia',caregiver:'dementia caregiver support groups',library:'public libraries',book_club:'book clubs',social:'senior community activities',healthcare:'clinics and hospitals'};
 const key=String(window.NAVIBOA_MAPS_EMBED_KEY||'').trim();
 const safe=s=>String(s||'').trim().slice(0,120);
 function concept(){
  const custom=safe($('nearby-search').value),type=types[$('nearby-kind').value]||'';
  const focus=$('nearby-dementia-only').checked;
  return [custom||type||(focus?'dementia support services':'dementia care memory clinics caregiver support'),focus&&!/dementia|alzheimer|memory/i.test(custom||type)?'dementia':''].filter(Boolean).join(' ');
 }
 function linkFor(query){const u=new URL('https://www.google.com/maps/search/');u.searchParams.set('api','1');u.searchParams.set('query',query);return u.href}
 function configure(){
  const area=safe($('nearby-area').value)||locationLabel;
  const link=$('nearby-external-link'),box=$('nearby-fallback');
  if(!area){link.hidden=true;box.hidden=true;return null}
  const query=concept()+' near '+area;
  currentQuery=query;currentArea=area;currentUrl=linkFor(query);
  link.href=currentUrl;link.hidden=false;box.hidden=false;
  return query;
 }
 function show(){
  const query=configure();
  if(!query){$('nearby-status').textContent='Enter a city, town or postcode, or choose Use my location.';return}
  const mapwrap=$('nearby-map-wrap'),map=$('nearby-map');
  $('nearby-count').textContent='';
  $('nearby-results').replaceChildren();
  if(key){
   const u=new URL('https://www.google.com/maps/embed/v1/search');
   u.searchParams.set('key',key);u.searchParams.set('q',query);
   const frame=document.createElement('iframe');
   frame.title='Google Maps results for '+query;
   frame.src=u.href;frame.loading='lazy';frame.referrerPolicy='no-referrer-when-downgrade';
   frame.allowFullscreen=true;frame.style.cssText='width:100%;height:440px;border:0;border-radius:12px';
   map.replaceChildren(frame);mapwrap.hidden=false;
   $('nearby-status').textContent='Showing Google Maps search for '+query+'. Results and directions are provided by Google.';
   $('nearby-map-status').textContent='Map results are supplied by Google Maps. Confirm service availability directly with each provider.';
   $('nearby-toggle-map').hidden=false;$('nearby-toggle-map').textContent='Hide Google map';$('nearby-toggle-map').setAttribute('aria-expanded','true');
  }else{
   map.replaceChildren();mapwrap.hidden=true;
   $('nearby-status').textContent='Your search is ready in Google Maps: '+query+'. Select the purple button to view matching places, reviews and directions.';
   $('nearby-map-status').textContent='';
   $('nearby-toggle-map').hidden=true;
   const p=document.createElement('p');
   p.className='nearby-empty';
   p.textContent='Google Maps provides the live search results. To display its interactive results inside Naviboa, a Google Maps Embed API key must first be configured.';
   $('nearby-results').append(p);
  }
 }
 $('nearby-filters').addEventListener('submit',e=>{e.preventDefault();show()});
 $('nearby-area').addEventListener('input',()=>{locationLabel='';configure()});
 for(const id of ['nearby-search','nearby-kind','nearby-dementia-only','nearby-radius']){
  $(id).addEventListener('change',configure);
  if(id==='nearby-search')$(id).addEventListener('input',configure);
 }
 $('nearby-clear').addEventListener('click',()=>{
  $('nearby-filters').reset();locationLabel='';currentUrl='';currentQuery='';currentArea='';
  $('nearby-map-wrap').hidden=true;$('nearby-map').replaceChildren();
  $('nearby-results').replaceChildren();$('nearby-count').textContent='';
  $('nearby-status').textContent='Enter a location and choose Find places to search Google Maps.';
  $('nearby-toggle-map').hidden=true;configure();
 });
 $('nearby-use-location').addEventListener('click',()=>{
  if(!navigator.geolocation){$('nearby-status').textContent='Location unavailable. Enter a city or postcode.';return}
  $('nearby-status').textContent='Requesting browser location permission…';
  navigator.geolocation.getCurrentPosition(p=>{
   const lat=p.coords.latitude,lon=p.coords.longitude;
   if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
   locationLabel=lat.toFixed(3)+','+lon.toFixed(3);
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