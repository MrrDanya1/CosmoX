(function(){
const toast=document.getElementById('toast');
let selected='nl',connected=false,globe=null;
const places={nl:{name:'Нидерланды',lat:52.13,lng:5.29},it:{name:'Италия',lat:41.87,lng:12.56}};
function notify(s){toast.textContent=s;toast.classList.add('show');clearTimeout(window._cosmoToast);window._cosmoToast=setTimeout(()=>toast.classList.remove('show'),2200)}
function choose(id){selected=id;document.querySelectorAll('.server').forEach(e=>e.classList.toggle('selected',e.dataset.id===id));document.getElementById('connect').textContent=(connected?'✓ Подключено · ':'⚡ Подключить · ')+places[id].name;if(globe)globe.pointOfView({lat:places[id].lat,lng:places[id].lng,altitude:1.65},1000)}
document.querySelectorAll('.server').forEach(e=>e.addEventListener('click',()=>choose(e.dataset.id)));
function makeEarthTexture(features){
 const w=2048,h=1024,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');
 const ocean=ctx.createLinearGradient(0,0,0,h);ocean.addColorStop(0,'#65b9ae');ocean.addColorStop(.52,'#48a99d');ocean.addColorStop(1,'#328d83');ctx.fillStyle=ocean;ctx.fillRect(0,0,w,h);
 const shades=['#c5df9a','#b8d78e','#c9df9e','#aed18a','#d1dda0','#b6d59a'];
 function traceRing(ring){ctx.beginPath();ring.forEach((p,i)=>{const x=(p[0]+180)/360*w,y=(90-p[1])/180*h;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});ctx.closePath()}
 features.forEach((feature,i)=>{
  const g=feature.geometry;if(!g)return;const polygons=g.type==='Polygon'?[g.coordinates]:g.coordinates;
  polygons.forEach(poly=>{poly.forEach(traceRing);ctx.fillStyle=shades[(Number(feature.id||i)*7+i)%shades.length];ctx.fill('evenodd')});
 });
 // Soft, simplified warm terrain accents, clipped to the real land shapes.
 ctx.save();ctx.beginPath();
 features.forEach(feature=>{const g=feature.geometry;if(!g)return;const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;polys.forEach(poly=>poly.forEach(ring=>{ring.forEach((p,i)=>{const x=(p[0]+180)/360*w,y=(90-p[1])/180*h;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});ctx.closePath()}))});
 ctx.clip();
 const warm=ctx.createRadialGradient(1030,535,25,1030,535,330);warm.addColorStop(0,'rgba(226,190,126,.38)');warm.addColorStop(1,'rgba(226,190,126,0)');ctx.fillStyle=warm;ctx.fillRect(0,0,w,h);
 const cool=ctx.createRadialGradient(1460,330,10,1460,330,270);cool.addColorStop(0,'rgba(232,222,167,.18)');cool.addColorStop(1,'rgba(232,222,167,0)');ctx.fillStyle=cool;ctx.fillRect(0,0,w,h);
 ctx.restore();
 return canvas.toDataURL('image/png');
}
function start(){
 if(typeof window.Globe!=='function'){notify('3D-глобус не загрузился. Проверь интернет и обнови страницу.');return}
 const host=document.getElementById('globe');
 globe=window.Globe()(host).backgroundColor('rgba(0,0,0,0)').showAtmosphere(true).atmosphereColor('#80cdb0').atmosphereAltitude(0.075)
 .pointsData([{id:'nl',lat:places.nl.lat,lng:places.nl.lng},{id:'it',lat:places.it.lat,lng:places.it.lng}])
 .pointLat('lat').pointLng('lng').pointColor(()=> '#b4ff55').pointAltitude(0.018).pointRadius(0.32).pointResolution(16).onPointClick(p=>choose(p.id));
 globe.width(host.clientWidth).height(host.clientHeight);
 fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
 .then(r=>{if(!r.ok)throw new Error('countries HTTP '+r.status);return r.json()})
 .then(world=>{
  const topo=window.topojson;if(!topo)throw new Error('topojson library unavailable');
  const countries=topo.feature(world,world.objects.countries).features;
  globe.globeImageUrl(makeEarthTexture(countries));
  const borders=topo.mesh(world,world.objects.countries,(a,b)=>a!==b);
  globe.pathsData(borders.coordinates.map(coordinates=>({coordinates})))
   .pathPoints(d=>d.coordinates).pathPointLat(p=>p[1]).pathPointLng(p=>p[0])
   .pathColor(()=> '#526b3e').pathStroke(0.48).pathResolution(2).pathTransitionDuration(0);
  notify('Земля загружена');
 }).catch(error=>{console.error(error);notify('Ошибка карты: '+error.message)});
 globe.controls().autoRotate=true;globe.controls().autoRotateSpeed=0.24;globe.controls().enableDamping=true;globe.controls().dampingFactor=0.08;globe.controls().minDistance=235;globe.controls().maxDistance=450;
 globe.pointOfView({lat:48,lng:12,altitude:1.8});
}
document.getElementById('connect').addEventListener('click',()=>{connected=!connected;const s=document.getElementById('status');s.classList.toggle('connected',connected);s.querySelector('span').textContent=connected?'Демо: подключено':'VPN не подключён';choose(selected);notify(connected?'Демо-подключение включено':'Демо-подключение отключено')});
window.addEventListener('resize',()=>{if(globe){const h=document.getElementById('globe');globe.width(h.clientWidth).height(h.clientHeight)}});
start();choose('nl');
})();