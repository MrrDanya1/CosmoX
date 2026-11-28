(function(){
const toast=document.getElementById('toast');
let selected='nl',connected=false,globe=null;
const places={nl:{name:'Нидерланды',lat:52.13,lng:5.29},it:{name:'Италия',lat:41.87,lng:12.56}};
function notify(s){toast.textContent=s;toast.classList.add('show');clearTimeout(window._cosmoToast);window._cosmoToast=setTimeout(()=>toast.classList.remove('show'),2200)}
function choose(id){selected=id;document.querySelectorAll('.server').forEach(e=>e.classList.toggle('selected',e.dataset.id===id));document.getElementById('connect').textContent=(connected?'✓ Подключено · ':'⚡ Подключить · ')+places[id].name;if(globe)globe.pointOfView({lat:places[id].lat,lng:places[id].lng,altitude:1.65},1000)}
document.querySelectorAll('.server').forEach(e=>e.addEventListener('click',()=>choose(e.dataset.id)));
function start(){
if(typeof window.Globe!=='function'){notify('3D-глобус не загрузился. Проверь интернет и обнови страницу.');return}
const host=document.getElementById('globe');
globe=window.Globe()(host)
.globeImageUrl('./earth-cartoon.svg?v=10')
.backgroundColor('rgba(0,0,0,0)')
.showAtmosphere(true).atmosphereColor('#80cdb0').atmosphereAltitude(0.075)
.pointsData([{id:'nl',lat:places.nl.lat,lng:places.nl.lng},{id:'it',lat:places.it.lat,lng:places.it.lng}])
.pointLat('lat').pointLng('lng').pointColor(()=> '#b4ff55').pointAltitude(0.018).pointRadius(0.32).pointResolution(16)
.onPointClick(p=>choose(p.id));
globe.width(host.clientWidth).height(host.clientHeight);
fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
.then(r=>{if(!r.ok)throw new Error('countries HTTP '+r.status);return r.json()})
.then(world=>{
 const topo=window.topojson;
 if(!topo)throw new Error('topojson library unavailable');
 const countries=topo.feature(world,world.objects.countries).features;
 const borders=topo.mesh(world,world.objects.countries,(a,b)=>a!==b);
 globe.polygonsData(countries)
  .polygonCapColor(()=>'rgba(0,0,0,0)')
  .polygonSideColor(()=>'rgba(0,0,0,0)')
  .polygonAltitude(0.004)
  .polygonsTransitionDuration(0);
 const borderLines=borders.coordinates.map(coordinates=>({coordinates}));
 globe.pathsData(borderLines)
  .pathPoints(d=>d.coordinates)
  .pathPointLat(p=>p[1])
  .pathPointLng(p=>p[0])
  .pathColor(()=> '#4e6736')
  .pathStroke(0.65)
  .pathResolution(2)
  .pathTransitionDuration(0);
 notify('Текстура Земли и границы стран загружены');
})
.catch(error=>{console.error(error);notify('Ошибка карты: '+error.message)});
globe.controls().autoRotate=true;globe.controls().autoRotateSpeed=0.24;globe.controls().enableDamping=true;globe.controls().dampingFactor=0.08;globe.controls().minDistance=235;globe.controls().maxDistance=450;
globe.pointOfView({lat:48,lng:12,altitude:1.8});
}
document.getElementById('connect').addEventListener('click',()=>{connected=!connected;const s=document.getElementById('status');s.classList.toggle('connected',connected);s.querySelector('span').textContent=connected?'Демо: подключено':'VPN не подключён';choose(selected);notify(connected?'Демо-подключение включено':'Демо-подключение отключено')});
window.addEventListener('resize',()=>{if(globe){const h=document.getElementById('globe');globe.width(h.clientWidth).height(h.clientHeight)}});
start();choose('nl');
})();