'use strict';
/* Naviboa worldwide search: Google Maps Embed only.
 * An embedded search does not expose listings for an on-site results list.
 * Open Google Maps to see Google's list; no Places API requests are made. */
(()=>{
 const $=id=>document.getElementById(id);
 if(!$('nearby-filters'))return;
 const key=String(window.NAVIBOA_MAPS_EMBED_KEY||'').trim();
 const types={dementia_care:'dementia day programs',memory_clinic:'memory clinics cognitive care',memory_cafe:'memory cafés dementia',caregiver:'dementia caregiver support groups',library:'public libraries',book_club:'book clubs',social:'senior community activities',healthcare:'clinics and hospitals'};
 const safe=s=>String(s||'').trim().slice(0,120);
 let locationLabel='',searched=false,open=true;
 function query(){
  const area=safe($('nearby-area').value)||locationLabel;
  if(!area)return null;
  const custom=safe($('nearby-search').value),type=types[$('nearby-kind').value]||'';
  const subject=custom||type||'dementia support services';
  const withDementia=$('nearby-dementia-only').checked&&!/dementia|alzheimer|memory/i.test(subject);
  return subject+(withDementia?' dementia':'')+' near '+area;
 }
 function makeURL(q){const u=new URL('https://www.google.com/maps/search/');u.searchParams.set('api','1');u.searchParams.set('query',q);return u.href}
 function updateLink(){
  const q=query(),link=$('nearby-external-link'),wrap=$('nearby-fallback');
  if(!q){link.hidden=true;wrap.hidden=true;return null}
  link.href=makeURL(q);link.hidden=false;wrap.hidden=false;return q;
 }
 function setExpanded(value){
  open=value;
  $('nearby-map-wrap').hidden=!searched||!open||!key;
  $('nearby-toggle-map').textContent=open?'Hide map':'Show map';
  $('nearby-toggle-map').setAttribute('aria-expanded',String(open));
 }
 function show(){
  const q=updateLink();
  if(!q){$('nearby-status').textContent='Enter a city, town or postcode, or use your optional location.';return}
  searched=true;open=true;
  if(key){
   const u=new URL('https://www.google.com/maps/embed/v1/search');
   u.searchParams.set('key',key);u.searchParams.set('q',q);
   const iframe=document.createElement('iframe');
   iframe.title='Google Maps search results for '+q;
   iframe.src=u.href;iframe.loading='lazy';iframe.allowFullscreen=true;
   iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.className='nearby-google-frame';
   $('nearby-map').replaceChildren(iframe);
  }else $('nearby-map').replaceChildren();
  $('nearby-toggle-map').hidden=!key;
  setExpanded(true);
  $('nearby-status').textContent=key?'Map results for '+q+'. Select a pin for details.':'Open the Google Maps link below for results in '+q+'.';
  $('nearby-map-status').textContent='Listings are provided by Google Maps and are not reviewed by Naviboa.';
 }
 $('nearby-filters').addEventListener('submit',event=>{event.preventDefault();show()});
 $('nearby-area').addEventListener('input',()=>{locationLabel='';updateLink()});
 for(const id of ['nearby-kind','nearby-dementia-only','nearby-search']){
  $(id).addEventListener('change',()=>{updateLink();if(searched)show()});
  if(id==='nearby-search')$(id).addEventListener('input',updateLink);
 }
 const shortcuts=Array.from(document.querySelectorAll('[data-nearby-kind]'));
 function syncShortcuts(){shortcuts.forEach(b=>b.setAttribute('aria-pressed',String($('nearby-kind').value===b.dataset.nearbyKind&&!$('nearby-search').value.trim())))}
 shortcuts.forEach(button=>button.addEventListener('click',()=>{
  $('nearby-kind').value=button.dataset.nearbyKind;
  $('nearby-search').value='';syncShortcuts();
  if(query())show();else $('nearby-area').focus();
 }));
 $('nearby-kind').addEventListener('change',syncShortcuts);
 $('nearby-search').addEventListener('input',syncShortcuts);
 $('nearby-toggle-map').addEventListener('click',()=>setExpanded(!open));
 $('nearby-clear').addEventListener('click',()=>{
  $('nearby-filters').reset();locationLabel='';searched=false;open=true;
  $('nearby-map').replaceChildren();$('nearby-map-wrap').hidden=true;
  $('nearby-toggle-map').hidden=true;
  $('nearby-status').textContent='Enter a location and select Find places.';
  syncShortcuts();updateLink();
 });
 $('nearby-use-location').addEventListener('click',()=>{
  if(!navigator.geolocation){$('nearby-status').textContent='Location unavailable. Enter a city or postcode.';return}
  $('nearby-status').textContent='Requesting browser location permission…';
  navigator.geolocation.getCurrentPosition(pos=>{
   const lat=pos.coords.latitude,lon=pos.coords.longitude;
   if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
   locationLabel=lat.toFixed(2)+','+lon.toFixed(2);
   $('nearby-area').value='';show();
  },()=>{$('nearby-status').textContent='Location unavailable or permission declined. Enter a city or postcode instead.'},{enableHighAccuracy:false,timeout:10000});
 });
 $('nearby-toggle-map').hidden=true;syncShortcuts();
 $('nearby-status').textContent='Search worldwide using Google Maps.';
})();
