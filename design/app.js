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
.globeImageUrl('https://unpkg.com/three-globe@2.41.12/example/img/earth-blue-marble.jpg')
.bumpImageUrl('https://unpkg.com/three-globe@2.41.12/example/img/earth-topology.png')
.backgroundColor('rgba(0,0,0,0)')
.showAtmosphere(true).atmosphereColor('#8cff55').atmosphereAltitude(0.19)
.showGraticules(true)
.pointsData([{id:'nl',lat:places.nl.lat,lng:places.nl.lng},{id:'it',lat:places.it.lat,lng:places.it.lng}])
.pointLat('lat').pointLng('lng').pointColor(()=> '#b4ff55').pointAltitude(0.035).pointRadius(0.48).pointResolution(24)
.ringsData([{lat:places.nl.lat,lng:places.nl.lng},{lat:places.it.lat,lng:places.it.lng}])
.ringLat('lat').ringLng('lng').ringColor(()=>t=> 'rgba(164,255,69,'+(1-t)+')').ringMaxRadius(3).ringPropagationSpeed(1.5).ringRepeatPeriod(1100)
.onPointClick(p=>choose(p.id));
globe.width(host.clientWidth).height(host.clientHeight);
globe.controls().autoRotate=true;globe.controls().autoRotateSpeed=0.38;globe.controls().enableDamping=true;globe.controls().dampingFactor=0.08;globe.controls().minDistance=145;globe.controls().maxDistance=450;
globe.pointOfView({lat:48,lng:12,altitude:1.8});
}
document.getElementById('connect').addEventListener('click',()=>{connected=!connected;const s=document.getElementById('status');s.classList.toggle('connected',connected);s.querySelector('span').textContent=connected?'Демо: подключено':'VPN не подключён';choose(selected);notify(connected?'Демо-подключение включено':'Демо-подключение отключено')});
window.addEventListener('resize',()=>{if(globe){const h=document.getElementById('globe');globe.width(h.clientWidth).height(h.clientHeight)}});
start();choose('nl');
})();
