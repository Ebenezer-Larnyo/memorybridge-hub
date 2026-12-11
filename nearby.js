'use strict';
/* Naviboa resource search. Google Embed API map; optional Places API live list.
   No static location data and no saved location history. */
(()=>{
 const $=id=>document.getElementById(id);
 if(!$('nearby-filters'))return;
 const embedKey=String(window.NAVIBOA_MAPS_EMBED_KEY||'').trim();
 const placesKey=String(window.NAVIBOA_PLACES_API_KEY||'').trim();
 const types={dementia_care:'dementia day programs',memory_clinic:'memory clinics cognitive care',memory_cafe:'memory cafés dementia',caregiver:'dementia caregiver support groups',library:'public libraries',book_club:'book clubs',social:'senior community activities',healthcare:'clinics and hospitals'};
 const safe=s=>String(s||'').trim().slice(0,120);
 let origin='',activeQuery='',searched=false,mode='map',lookupId=0,placesLoader=null,lastListQuery='',lastPlaces=[];
 function concept(){
  const custom=safe($('nearby-search').value),type=types[$('nearby-kind').value]||'';
  const selected=custom||type||'dementia support services';
  return [selected,$('nearby-dementia-only').checked&&!/dementia|alzheimer|memory/i.test(selected)?'dementia':''].filter(Boolean).join(' ');
 }
 function getQuery(){const area=safe($('nearby-area').value)||origin;return area?concept()+' near '+area:null}
 function googleLink(query){const u=new URL('https://www.google.com/maps/search/');u.searchParams.set('api','1');u.searchParams.set('query',query);return u.href}
 function configure(){
  const q=getQuery(),link=$('nearby-external-link'),wrap=$('nearby-fallback');
  if(!q){link.hidden=true;wrap.hidden=true;return null}
  link.href=googleLink(q);link.hidden=false;wrap.hidden=false;return q;
 }
 function setMode(next){
  mode=next;
  $('nearby-map-wrap').hidden=!searched||next!=='map'||!embedKey;
  $('nearby-results').hidden=!searched||next!=='list';
  $('nearby-view-map').setAttribute('aria-pressed',String(next==='map'));
  $('nearby-view-list').setAttribute('aria-pressed',String(next==='list'));
  $('nearby-view-map').setAttribute('aria-selected',String(next==='map'));
  $('nearby-view-list').setAttribute('aria-selected',String(next==='list'));
  if(next==='list'&&searched)void showList();
 }
 function renderList(items){
  const container=$('nearby-results');
  container.replaceChildren();
  if(!items.length){
   const p=document.createElement('p');p.className='nearby-empty';
   p.textContent='Google Places did not return matching listings for these terms. Try another category or open Google Maps for a wider search.';
   container.append(p);return;
  }
  const count=document.createElement('p');count.className='nearby-list-count';
  count.textContent=items.length+' Google Places listings for this search · Listings are not verified by Naviboa.';
  container.append(count);
  for(const p of items){
   const article=document.createElement('article');article.className='nearby-result-card';
   const heading=document.createElement('h4');heading.textContent=p.displayName||'Unnamed place';article.append(heading);
   if(p.formattedAddress){const address=document.createElement('p');address.textContent=p.formattedAddress;article.append(address)}
   const a=document.createElement('a');a.className='nearby-list-link';a.textContent='View place and directions on Google Maps';
   if(p.googleMapsURI && /^https:\/\/(www\.)?google\.[^/]+\//.test(p.googleMapsURI))a.href=p.googleMapsURI;
   else {const u=new URL('https://www.google.com/maps/search/');u.searchParams.set('api','1');u.searchParams.set('query',p.displayName+' '+(p.formattedAddress||''));a.href=u.href}
   a.target='_blank';a.rel='noopener noreferrer';article.append(a);container.append(article);
  }
  const credit=document.createElement('p');credit.className='nearby-list-credit';credit.textContent='Place information provided by Google Maps. Verify all service details with the provider.';container.append(credit);
 }
 function loadPlaces(){
  if(window.google?.maps?.importLibrary)return Promise.resolve();
  if(placesLoader)return placesLoader;
  placesLoader=new Promise((resolve,reject)=>{
   const callback='__naviboaPlacesReady';
   const script=document.createElement('script');
   let settled=false;
   window[callback]=()=>{if(settled)return;settled=true;delete window[callback];resolve()};
   script.src='https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(placesKey)+'&v=weekly&loading=async&callback='+callback;
   script.async=true;script.onerror=()=>{if(settled)return;settled=true;delete window[callback];reject(new Error('Google Maps JavaScript could not load'))};
   document.head.append(script);
  }).catch(error=>{placesLoader=null;throw error});
  return placesLoader;
 }
 async function showList(){
  const container=$('nearby-results'),epoch=lookupId,q=activeQuery;
  if(!placesKey){
   container.replaceChildren();
   const p=document.createElement('p');p.className='nearby-empty';
   p.textContent='A live list requires the Google Places API (New). The Google map works, but a separate Places API key has not been configured for lists. Use Map view or the Google Maps link below.';
   container.append(p);return;
  }
  if(lastListQuery===q){renderList(lastPlaces);return}
  container.replaceChildren();
  const p=document.createElement('p');p.className='nearby-empty';p.textContent='Loading matching places from Google…';container.append(p);
  try{
   await loadPlaces();
   const {Place}=await google.maps.importLibrary('places');
   const {places}=await Place.searchByText({
    textQuery:q,
    fields:['displayName','formattedAddress','googleMapsURI'],
    maxResultCount:20
   });
   if(epoch!==lookupId||activeQuery!==q||mode!=='list')return;
   lastPlaces=places||[];lastListQuery=q;
   renderList(lastPlaces);
  }catch(err){
   if(epoch!==lookupId||mode!=='list')return;
   container.replaceChildren();
   const failure=document.createElement('p');failure.className='nearby-empty';
   failure.textContent='Google Places list search is unavailable. Check that the separate Places key permits Maps JavaScript API and Places API (New), and that billing is enabled. The interactive map and Google Maps search link still work.';
   container.append(failure);
  }
 }
 function search(){
  const query=configure();
  if(!query){$('nearby-status').textContent='Enter a city, town or postcode, or choose Use my location.';return}
  lookupId++;activeQuery=query;searched=true;lastListQuery='';lastPlaces=[];
  const map=$('nearby-map');
  if(embedKey){
   const u=new URL('https://www.google.com/maps/embed/v1/search');
   u.searchParams.set('key',embedKey);u.searchParams.set('q',query);
   const frame=document.createElement('iframe');
   frame.title='Google Maps results for '+query;frame.src=u.href;
   frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';
   frame.allowFullscreen=true;frame.className='nearby-google-frame';
   map.replaceChildren(frame);
  }else map.replaceChildren();
  $('nearby-status').textContent='Results for '+query+'. Choose Map or List view.';
  $('nearby-map-status').textContent='Google Maps listings are not clinically verified by Naviboa.';
  $('nearby-view-controls').hidden=false;
  setMode(mode);
  if(mode==='map'&&!embedKey){
   setMode('list');
  }
 }
 $('nearby-filters').addEventListener('submit',e=>{e.preventDefault();search()});
 $('nearby-area').addEventListener('input',()=>{origin='';configure()});
 for(const id of ['nearby-search','nearby-kind','nearby-dementia-only']){
  $(id).addEventListener('change',()=>{configure();if(searched)search()});
  if(id==='nearby-search')$(id).addEventListener('input',configure);
 }
 const shortcuts=Array.from(document.querySelectorAll('[data-nearby-kind]'));
 function syncShortcuts(){shortcuts.forEach(b=>b.setAttribute('aria-pressed',String($('nearby-kind').value===b.dataset.nearbyKind&&!$('nearby-search').value.trim())))}
 shortcuts.forEach(button=>button.addEventListener('click',()=>{
  $('nearby-kind').value=button.dataset.nearbyKind;
  $('nearby-search').value='';syncShortcuts();
  if(getQuery())search();else $('nearby-area').focus();
 }));
 $('nearby-kind').addEventListener('change',syncShortcuts);
 $('nearby-search').addEventListener('input',syncShortcuts);
 $('nearby-view-map').addEventListener('click',()=>setMode('map'));
 $('nearby-view-list').addEventListener('click',()=>setMode('list'));
 $('nearby-clear').addEventListener('click',()=>{
  lookupId++;$('nearby-filters').reset();origin='';activeQuery='';searched=false;mode='map';lastListQuery='';lastPlaces=[];
  $('nearby-map-wrap').hidden=true;$('nearby-map').replaceChildren();
  $('nearby-results').replaceChildren();$('nearby-results').hidden=true;
  $('nearby-view-controls').hidden=true;
  $('nearby-status').textContent='Enter a location and choose Find places to search Google Maps.';
  syncShortcuts();configure();
 });
 $('nearby-use-location').addEventListener('click',()=>{
  if(!navigator.geolocation){$('nearby-status').textContent='Location unavailable. Enter a city or postcode.';return}
  $('nearby-status').textContent='Requesting browser location permission…';
  navigator.geolocation.getCurrentPosition(p=>{
   const {latitude:lat,longitude:lon}=p.coords;
   if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
   origin=lat.toFixed(2)+','+lon.toFixed(2);$('nearby-area').value='';search();
  },()=>{$('nearby-status').textContent='Location unavailable or permission declined. Enter a city or postcode instead.'},{enableHighAccuracy:false,timeout:10000});
 });
 syncShortcuts();
 $('nearby-status').textContent='Search any city or postcode worldwide using Google Maps.';
})();
