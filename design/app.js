(function(){
const toast=document.getElementById('toast');
// Сразу показываем вращающийся резервный глобус; после загрузки WebGL он заменится полноценной 3D-Землёй.
drawFallbackGlobe();
// Set your deployed Cloudflare Worker URL here.
let selected='nl',connected=false,globe=null,selectedImported=null;
const places={nl:{name:'Нидерланды',flag:'🇳🇱',lat:52.13,lng:5.29},it:{name:'Италия',flag:'🇮🇹',lat:41.87,lng:12.56},kz:{name:'Казахстан',flag:'🇰🇿',lat:48.02,lng:66.92},us:{name:'США',flag:'🇺🇸',lat:39.5,lng:-98.35},at:{name:'Австрия',flag:'🇦🇹',lat:47.6,lng:14.1}};
function notify(s){toast.textContent=s;toast.classList.add('show');clearTimeout(window._cosmoToast);window._cosmoToast=setTimeout(()=>toast.classList.remove('show'),2200)}
function choose(id){if(!places[id])return;selected=id;selectedImported=null;document.getElementById('connect').textContent=(connected?'✓ Подключено · ':'⚡ Подключить · ')+places[id].name;if(globe)globe.pointOfView({lat:places[id].lat,lng:places[id].lng,altitude:1.8},1000)}

function makeEarthTexture(features){
 const w=2048,h=1024,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');
 const ocean=ctx.createLinearGradient(0,0,0,h);ocean.addColorStop(0,'#69c0b3');ocean.addColorStop(.52,'#49aa9d');ocean.addColorStop(1,'#328d83');ctx.fillStyle=ocean;ctx.fillRect(0,0,w,h);
 const geo=window.d3;if(!geo||!geo.geoEquirectangular)throw new Error('Не загрузилась библиотека географической карты');
 const projection=geo.geoEquirectangular().scale(w/(2*Math.PI)).translate([w/2,h/2]);
 const path=geo.geoPath(projection,ctx);
 const shades=['#c5df9a','#b8d78e','#c9df9e','#aed18a','#d1dda0','#b6d59a'];
 ctx.save();
 features.forEach((feature,i)=>{
  ctx.beginPath();path(feature);
  ctx.fillStyle=shades[(Number(feature.id||i)*7+i)%shades.length];
  ctx.fill();
 });
 // Soft terrain tints are clipped to the actual land outlines.
 ctx.beginPath();features.forEach(feature=>path(feature));ctx.clip();
 const warm=ctx.createRadialGradient(1030,535,25,1030,535,330);warm.addColorStop(0,'rgba(226,190,126,.30)');warm.addColorStop(1,'rgba(226,190,126,0)');ctx.fillStyle=warm;ctx.fillRect(0,0,w,h);
 const cool=ctx.createRadialGradient(1460,330,10,1460,330,270);cool.addColorStop(0,'rgba(232,222,167,.15)');cool.addColorStop(1,'rgba(232,222,167,0)');ctx.fillStyle=cool;ctx.fillRect(0,0,w,h);
 ctx.restore();
 // Subtle polar ice over the Arctic Ocean; avoids the false circular seam.
 ctx.beginPath();// Keep the Arctic ocean continuous; no artificial polar circle is drawn.
 return canvas.toDataURL('image/png');
}
function start(){
 if(typeof window.Globe!=='function'){notify('3D-глобус не загрузился. Проверь интернет и обнови страницу.');return}
 const host=document.getElementById('globe');
 host.innerHTML='';
 globe=window.Globe()(host).backgroundColor('rgba(0,0,0,0)').showAtmosphere(true).atmosphereColor('#80cdb0').atmosphereAltitude(0.075)
 .pointsData([])
 .pointLat('lat').pointLng('lng').pointColor(()=> '#b4ff55').pointAltitude(0.018).pointRadius(0.32).pointResolution(16)
 .htmlElementsData([])
 .htmlLat('lat').htmlLng('lng').htmlAltitude(0.065)
 .htmlElement(d=>{const el=document.createElement('div');el.className='server-map-label';el.dataset.lat=d.lat;el.dataset.lng=d.lng;el.dataset.serverId=d.id;el.setAttribute('role','button');el.setAttribute('aria-label','Выбрать сервер: '+d.name);el.style.pointerEvents='auto';el.style.cursor='pointer';el.addEventListener('click',e=>{e.stopPropagation();if(d.demo){updateSelectedCard(d.name,d.flag,'— мс','1 сервер','Демонстрационный сервер');globe.pointOfView({lat:d.lat,lng:d.lng,altitude:1.8},800);notify('Выбрана страна: '+d.name+' · добавь подписку для подключения');return}selectImported(d.si,d.vi);globe.pointOfView({lat:d.lat,lng:d.lng,altitude:1.8},800)});const inner=document.createElement('span');inner.className='server-map-label-inner';inner.textContent=d.flag+' '+d.name;el.appendChild(inner);return el;})
 .onPointClick(p=>{if(p.demo){updateSelectedCard(p.name,p.flag,'— мс','1 сервер','Демонстрационный сервер');globe.pointOfView({lat:p.lat,lng:p.lng,altitude:1.8},800);notify('Выбрана страна: '+p.name+' · добавь подписку для подключения');return}selectImported(p.si,p.vi);globe.pointOfView({lat:p.lat,lng:p.lng,altitude:1.8},800)});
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
 }).catch(error=>{console.error('CosmoX earth texture:',error);drawFallbackGlobe();notify('Не удалось загрузить текстуру Земли — включён автономный глобус')});
 const controls=globe.controls();controls.autoRotate=true;controls.autoRotateSpeed=0.24;controls.enableDamping=true;controls.dampingFactor=0.08;controls.enableZoom=false;
 globe.pointOfView({lat:48,lng:48,altitude:1.8});
 updateGlobeServers();
 // Keep labels sized by their distance from the center of the visible globe.
 const updateLabelScale=()=>{
  if(!globe)return;
  const w=host.clientWidth,h=host.clientHeight,radius=Math.min(w,h)*0.5;
  host.querySelectorAll('.server-map-label').forEach(el=>{
   const pos=globe.getScreenCoords(Number(el.dataset.lat),Number(el.dataset.lng),0.065);
   if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y)){el.style.opacity='0';return}
   const distance=Math.hypot(pos.x-w/2,pos.y-h/2)/radius;
   const visible=Math.max(0,Math.min(1,(0.9-distance)/0.22));
   const scale=1.35-0.8*Math.min(1,distance/0.9);
   const inner=el.querySelector('.server-map-label-inner');
   if(inner)inner.style.transform='scale('+scale.toFixed(3)+')';
   el.style.opacity=visible.toFixed(3);
   el.style.visibility=visible>0.02?'visible':'hidden';
  });
  window.requestAnimationFrame(updateLabelScale);
 };
 window.requestAnimationFrame(updateLabelScale);
}
document.getElementById('servers-select').addEventListener('click',()=>{const list=document.getElementById('country-list');list.hidden=!list.hidden;if(!list.hidden)list.scrollIntoView({behavior:'smooth',block:'center'});});
document.getElementById('connect').addEventListener('click',()=>{
 let candidate=null;
 if(selectedImported){
  candidate={si:selectedImported.si,vi:selectedImported.vi,server:subscriptions[selectedImported.si]?.servers[selectedImported.vi]};
 }
 if(!candidate&&selectedCountryKey){
  const pool=[];
  subscriptions.forEach((sub,si)=>sub.servers.forEach((server,vi)=>{
   const code=countryCode(server.country),key=code||countryName(server.country).toLowerCase();
   if(key===selectedCountryKey)pool.push({si,vi,server});
  }));
  candidate=pool.sort((a,b)=>(Number(a.server.pingMs)||Infinity)-(Number(b.server.pingMs)||Infinity))[0]||null;
 }
 if(!candidate){
  const pool=subscriptions.flatMap((sub,si)=>sub.servers.map((server,vi)=>({server,si,vi}))).filter(x=>x.server.country);
  candidate=pool.sort((a,b)=>(Number(a.server.pingMs)||Infinity)-(Number(b.server.pingMs)||Infinity))[0]||null;
 }
 if(!candidate){notify('Сначала добавь подписку с определённой страной');return}
 selectedImported={si:candidate.si,vi:candidate.vi};
 updateSelectedCard(countryName(candidate.server.country||''),countryFlag(candidate.server.country||''),candidate.server.pingMs?candidate.server.pingMs+' мс':'— мс','1 сервер',candidate.server.name||candidate.server.address||'Выбранный сервер');
 renderCountryList();
 const item=candidate.server;
 notify('Выбран сервер '+(item.name||item.address)+'. Реальное VPN-подключение будет в Android-приложении.');
});
window.addEventListener('resize',()=>{if(globe){const h=document.getElementById('globe');globe.width(h.clientWidth).height(h.clientHeight)}});

const STORE_KEY='cosmox.subscriptions.v1';
let subscriptions=[];
let selectedCountryKey='';
try{subscriptions=JSON.parse(localStorage.getItem(STORE_KEY)||'[]')}catch(e){subscriptions=[]}
const subList=document.getElementById('subscriptions-list');
const importPanel=document.getElementById('import-panel');
function saveStore(){localStorage.setItem(STORE_KEY,JSON.stringify(subscriptions))}
function decodeSubText(value){
 let text=String(value||'').trim();
 if(!text)return '';
 if(!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)&&!text.startsWith('{')&&!text.startsWith('[')){
  const compact=text.replace(/\s/g,'');
  try{
   const normalized=compact.replace(/-/g,'+').replace(/_/g,'/');
   const binary=atob(normalized+'='.repeat((4-normalized.length%4)%4));
   const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
   text=new TextDecoder().decode(bytes);
  }catch(e){}
 }
 return text;
}
function decodeBase64Text(value){
 const normalized=String(value||'').replace(/-/g,'+').replace(/_/g,'/').replace(/\s/g,'');
 const binary=atob(normalized+'='.repeat((4-normalized.length%4)%4));
 return new TextDecoder().decode(Uint8Array.from(binary,c=>c.charCodeAt(0)));
}
function parseVmessLine(line){
 try{
  const payload=decodeBase64Text(line.slice('vmess://'.length));
  const d=JSON.parse(payload);
  if(!d.add||!d.port) return null;
  return {name:d.ps||d.remarks||d.add,protocol:'VMess',address:d.add,port:Number(d.port),id:d.id||'',country:'',sni:d.sni||d.host||'',type:d.net||'tcp',security:d.tls||'',link:line};
 }catch(e){return null}
}
function parseUriLine(line){
 const raw=line.trim();
 if(/^vmess:\/\//i.test(raw))return parseVmessLine(raw);
 try{
  const u=new URL(raw),scheme=u.protocol.replace(':','').toLowerCase();
  const protocols={vless:'VLESS',trojan:'Trojan',ss:'Shadowsocks',socks:'SOCKS',socks5:'SOCKS',hy2:'Hysteria2',hysteria2:'Hysteria2'};
  if(!protocols[scheme])return null;
  let address=u.hostname,port=Number(u.port||443),id='',password='',method='',name=decodeURIComponent((u.hash||'').slice(1))||address;
  if(scheme==='vless')id=decodeURIComponent(u.username||'');
  else if(scheme==='trojan'||scheme==='hy2'||scheme==='hysteria2')password=decodeURIComponent(u.username||'');
  else if(scheme==='socks'||scheme==='socks5'){id=decodeURIComponent(u.username||'');password=decodeURIComponent(u.password||'')}
  else if(scheme==='ss'){
   let userinfo=u.username||'';
   if(!userinfo&&u.hostname&&u.port=== '')return null;
   try{const decoded=decodeBase64Text(decodeURIComponent(userinfo));const ix=decoded.indexOf(':');if(ix>0){method=decoded.slice(0,ix);password=decoded.slice(ix+1)}}catch(e){const ix=userinfo.indexOf(':');if(ix>0){method=userinfo.slice(0,ix);password=userinfo.slice(ix+1)}}
  }
  return {name,protocol:protocols[scheme],address,port,id,password,method,country:'',sni:u.searchParams.get('sni')||u.searchParams.get('peer')||'',type:u.searchParams.get('type')||u.searchParams.get('network')||'tcp',link:raw};
 }catch(e){return null}
}
function parseJsonOutbounds(data){
 const outbounds=Array.isArray(data)?data:(data.outbounds||data.config?.outbounds||[]);
 const servers=[];
 outbounds.forEach(o=>{
  if(!o)return;
  const proto=String(o.protocol||'').toLowerCase();
  const map={vless:'VLESS',vmess:'VMess',trojan:'Trojan',shadowsocks:'Shadowsocks',socks:'SOCKS',hysteria:'Hysteria2',hysteria2:'Hysteria2'};
  if(!map[proto])return;
  const settings=o.settings||{};
  const nodes=proto==='vless'||proto==='vmess'?(settings.vnext||[]):(settings.servers||[]);
  nodes.forEach(node=>{
   const user=(node.users||[])[0]||{};
   const stream=o.streamSettings||{};
   const tls=stream.tlsSettings||stream.realitySettings||{};
   servers.push({
    name:o.tag||node.address||map[proto],protocol:map[proto],address:node.address||node.server||'',port:Number(node.port||443),
    id:user.id||'',password:user.password||node.password||'',method:node.method||'',
    country:'',type:stream.network||'tcp',sni:tls.serverName||'',json:JSON.stringify(o)
   });
  });
 });
 return servers;
}
function parseImported(raw){
 const text=decodeSubText(raw);
 const lines=text.split(/[\r\n]+/).map(x=>x.trim()).filter(Boolean);
 const links=lines.map(parseUriLine).filter(Boolean);
 if(links.length)return links;
 let data;try{data=JSON.parse(text)}catch(e){throw new Error('Формат не распознан. Нужна ссылка VLESS/VMess/Trojan/SS/SOCKS/Hysteria2 или JSON-конфиг')}
 const servers=parseJsonOutbounds(data);
 if(!servers.length)throw new Error('В JSON не найдены поддерживаемые outbounds: VLESS, VMess, Trojan, Shadowsocks, SOCKS или Hysteria2');
 return servers;
}
const countryCache={};
const COUNTRY_ALIASES={
 nl:['netherlands','holland','nederland','нидерланды','голландия','амстердам','nl'],
 it:['italy','italia','италия','италии','рим','милан','it'],
 kz:['kazakhstan','казахстан','алматы','астана','kz'],
 us:['usa','united states','united states of america','america','сша','соединенные штаты','америка','new york','los angeles','us'],
 at:['austria','österreich','osterreich','австрия','вена','at'],
 de:['germany','deutschland','германия','немецкий','франкфурт','берлин','de'],
 fr:['france','франция','париж','fr'],
 gb:['united kingdom','great britain','england','britain','uk','великобритания','англия','лондон','gb'],
 pl:['poland','polska','польша','варшава','pl'],
 fi:['finland','suomi','финляндия','хельсинки','fi'],
 se:['sweden','sverige','швеция','стокгольм','se'],
 no:['norway','norge','норвегия','осло','no'],
 es:['spain','españa','испания','мадрид','es'],
 pt:['portugal','португалия','лиссабон','pt'],
 ch:['switzerland','schweiz','швейцария','цюрих','ch'],
 be:['belgium','belgië','belgique','бельгия','брюссель','be'],
 cz:['czechia','czech republic','чехия','прага','cz'],
 ro:['romania','румыния','бухарест','ro'],
 bg:['bulgaria','болгария','софия','bg'],
 gr:['greece','hellas','греция','афины','gr'],
 tr:['turkey','türkiye','турция','стамбул','tr'],
 ua:['ukraine','украина','киев','kyiv','ua'],
 ru:['russia','россия','москва','санкт-петербург','ru'],
 jp:['japan','日本','япония','токио','jp'],
 sg:['singapore','сингапур','sg'],
 hk:['hong kong','гонконг','hk'],
 kr:['south korea','korea','корея','сеул','kr'],
 in:['india','индия','мумбаи','дели','in'],
 au:['australia','австралия','сидней','au'],
 ca:['canada','канада','торонто','монреаль','ca'],
 br:['brazil','brasil','бразилия','сан-паулу','br'],
 ar:['argentina','аргентина','буэнос-айрес','ar'],
 mx:['mexico','méxico','мексика','мехико','mx'],
 il:['israel','израиль','тель-авив','il'],
 ae:['uae','united arab emirates','оаэ','объединенные арабские эмираты','дубай','ae'],
 cy:['cyprus','кипр','никосия','cy'],
 lv:['latvia','латвия','рига','lv'],
 lt:['lithuania','литва','вильнюс','lt'],
 ee:['estonia','эстония','таллин','ee'],
 md:['moldova','молдова','кишинев','md'],
 rs:['serbia','сербия','белград','rs'],
 hu:['hungary','венгрия','будапешт','hu'],
 sk:['slovakia','словакия','братислава','sk'],
 ie:['ireland','ирландия','дублин','ie'],
 is:['iceland','исландия','рейкьявик','is'],
 th:['thailand','таиланд','бангкок','th'],
 id:['indonesia','индонезия','джакарта','id'],
 my:['malaysia','малайзия','куала-лумпур','my'],
 vn:['vietnam','вьетнам','ханой','vn'],
 ph:['philippines','филиппины','манила','ph'],
 za:['south africa','юар','южная африка','za'],
 cl:['chile','чили','сантьяго','cl'],
 co:['colombia','колумбия','богота','co'],
 pe:['peru','перу','лима','pe'],
 nz:['new zealand','новая зеландия','окленд','nz']
};
const COUNTRY_NAMES={nl:'Нидерланды',it:'Италия',kz:'Казахстан',us:'США',at:'Австрия',de:'Германия',fr:'Франция',gb:'Великобритания',pl:'Польша',fi:'Финляндия',se:'Швеция',no:'Норвегия',es:'Испания',pt:'Португалия',ch:'Швейцария',be:'Бельгия',cz:'Чехия',ro:'Румыния',bg:'Болгария',gr:'Греция',tr:'Турция',ua:'Украина',ru:'Россия',jp:'Япония',sg:'Сингапур',hk:'Гонконг',kr:'Южная Корея',in:'Индия',au:'Австралия',ca:'Канада',br:'Бразилия',ar:'Аргентина',mx:'Мексика',il:'Израиль',ae:'ОАЭ',cy:'Кипр',lv:'Латвия',lt:'Литва',ee:'Эстония',md:'Молдова',rs:'Сербия',hu:'Венгрия',sk:'Словакия',ie:'Ирландия',is:'Исландия',th:'Таиланд',id:'Индонезия',my:'Малайзия',vn:'Вьетнам',ph:'Филиппины',za:'ЮАР',cl:'Чили',co:'Колумбия',pe:'Перу',nz:'Новая Зеландия'};
function inferCountryFromName(server){
 const text=[server.name,server.tag,server.address,server.remark].filter(Boolean).join(' ').toLowerCase();
 for(const [code,aliases] of Object.entries(COUNTRY_ALIASES)){
  for(const alias of aliases){
   const escaped=alias.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
   if(new RegExp('(^|[^a-zа-яё0-9])'+escaped+'([^a-zа-яё0-9]|$)','i').test(text)){
    return (COUNTRY_NAMES[code]||alias)+' ('+code.toUpperCase()+')';
   }
  }
 }
 return '';
}
async function detectServerCountry(host){
 if(!host)return '';
 if(countryCache[host])return countryCache[host];
 let ip=host.trim();
 try{
  if(!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)){
   const dns=await fetch('https://dns.google/resolve?name='+encodeURIComponent(ip)+'&type=A');
   if(!dns.ok)throw new Error('DNS lookup failed');
   const data=await dns.json();
   ip=data.Answer?.find(a=>a.type===1)?.data||'';
  }
  if(!ip)return '';
  const providers=[
   async()=>{const r=await fetch('https://ipwho.is/'+encodeURIComponent(ip));if(!r.ok)throw 0;const d=await r.json();return d.success?{name:d.country,code:d.country_code}:null},
   async()=>{const r=await fetch('https://ipapi.co/'+encodeURIComponent(ip)+'/json/');if(!r.ok)throw 0;const d=await r.json();return d.country_name&&d.country?{name:d.country_name,code:d.country}:null},
   async()=>{const r=await fetch('https://ip-api.com/json/'+encodeURIComponent(ip)+'?fields=status,country,countryCode');if(!r.ok)throw 0;const d=await r.json();return d.status==='success'?{name:d.country,code:d.countryCode}:null}
  ];
  for(const provider of providers){
   try{
    const result=await provider();
    if(result?.name){
     const country=result.name+(result.code?' ('+result.code+')':'');
     countryCache[host]=country;
     return country;
    }
   }catch(error){console.warn('A geo provider failed for',host,error)}
  }
  return '';
 }catch(error){console.warn('Country lookup failed for',host,error);return ''}
}
function detectCountries(){
 subscriptions.forEach(async sub=>{
  let changed=false;
  for(const server of sub.servers){
   if(!server.country&&server.address){
    let country=await detectServerCountry(server.address);
    if(!country)country=inferCountryFromName(server);
    if(country){server.country=country;server.countrySource=countryCache[server.address]?'ip':'name';changed=true}
   }
  }
  if(changed){saveStore();renderSubscriptions()}
 });
}
function countryFlag(country){
 const text=String(country||'').trim();
 const m=text.match(/\(([A-Z]{2})\)/);
 let code=m?m[1].toLowerCase():'';
 if(!code){
  const lower=text.toLowerCase();
  for(const [key,aliases] of Object.entries(COUNTRY_ALIASES)){
   if(aliases.some(alias=>lower.includes(alias))){code=key;break}
  }
 }
 if(!code)return '🌐';
 return String.fromCodePoint(...[...code.toUpperCase()].map(c=>127397+c.charCodeAt(0)));
}
function updateSelectedCard(name,flag,ping,count,caption){document.getElementById('active-server-name').textContent=name;document.getElementById('selected-server-flag').textContent=flag;document.getElementById('selected-server-ping').textContent=ping||'— мс';document.getElementById('selected-server-count').textContent=count||'1 сервер';document.getElementById('selected-server-caption').textContent=caption||'Выбранный сервер'}
function selectImported(si,vi){selectedImported={si,vi};const server=subscriptions[si].servers[vi];const country=server.country||'Страна не определена';updateSelectedCard(countryName(country),countryFlag(country),server.pingMs?server.pingMs+' мс':'— мс','1 сервер',server.name||server.address||'Выбранный сервер');document.querySelectorAll('.country-server').forEach(el=>el.classList.toggle('chosen',el.dataset.key===si+'-'+vi));document.querySelectorAll('.imported-server').forEach(el=>el.classList.toggle('chosen',el.dataset.key===si+'-'+vi));document.getElementById('connect').textContent='⚡ Подключиться';notify('Выбран сервер: '+(server.name||server.address)+' · '+country)}
function countryCode(country){
 const m=String(country||'').match(/\(([A-Z]{2})\)/);return m?m[1].toLowerCase():'';
}

function countryName(country){return String(country||'').replace(/\s*\([A-Z]{2}\)\s*$/,'')||'Неизвестная страна'}
const countryPositions={NL:[52.13,5.29],IT:[41.87,12.56],KZ:[48.02,66.92],US:[39.5,-98.35],AT:[47.6,14.1],DE:[51.16,10.45],FR:[46.2,2.2],GB:[55.37,-3.43],PL:[51.9,19.1],FI:[64,26],SE:[60.1,18.6],NO:[60.47,8.47],ES:[40.46,-3.75],PT:[39.4,-8.2],CH:[46.8,8.2],BE:[50.5,4.47],CZ:[49.8,15.47],RO:[45.94,24.96],BG:[42.7,25.48],GR:[39.07,21.82],TR:[38.96,35.24],UA:[48.38,31.16],RU:[61.5,105.3],CA:[56.13,-106.3],BR:[-14.2,-51.9],JP:[36.2,138.25],SG:[1.35,103.8],HK:[22.3,114.2],IN:[20.59,78.96],AU:[-25.27,133.77],AE:[23.42,53.85],IL:[31.04,34.85],IS:[64.96,-19.02],IE:[53.14,-7.69],LU:[49.81,6.13]};
const demoPlaces=[
 {id:'demo-nl',name:'Нидерланды',flag:'🇳🇱',lat:52.13,lng:5.29},
 {id:'demo-at',name:'Австрия',flag:'🇦🇹',lat:47.6,lng:14.1},
 {id:'demo-it',name:'Италия',flag:'🇮🇹',lat:41.87,lng:12.56},
 {id:'demo-kz',name:'Казахстан',flag:'🇰🇿',lat:48.02,lng:66.92}
];
function updateGlobeServers(){
 if(!globe)return;
 const grouped=new Map();
 subscriptions.forEach((sub,si)=>sub.servers.forEach((server,vi)=>{
  const code=countryCode(server.country).toUpperCase(),pos=countryPositions[code];
  if(!pos)return;
  if(!grouped.has(code))grouped.set(code,{id:code,name:countryName(server.country),flag:countryFlag(server.country),lat:pos[0],lng:pos[1],si,vi,count:0});
  grouped.get(code).count++;
 }));
 const real=[...grouped.values()].map(x=>({...x,name:x.name+' · '+x.count}));
 const data=[...demoPlaces.map(x=>({...x,si:-1,vi:-1,demo:true})),...real];
 globe.pointsData(data).htmlElementsData(data);
}
function renderCountryList(){
 const host=document.getElementById('country-list');if(!host)return;
 const groups=new Map();
 demoPlaces.forEach(p=>groups.set('demo-'+p.id,{country:p.name,servers:[{server:{name:p.name+' · демо',address:'Демонстрационный сервер',port:'—',pingMs:null},si:-1,vi:-1}],demo:true,position:p}));
 subscriptions.forEach((sub,si)=>sub.servers.forEach((server,vi)=>{
  const code=countryCode(server.country),key=code||'unknown';
  if(!groups.has(key))groups.set(key,{country:server.country||'Страна не определена',servers:[]});
  groups.get(key).servers.push({server,si,vi});
 }));
 const list=[...groups.entries()].sort((a,b)=>countryName(a[1].country).localeCompare(countryName(b[1].country),'ru'));
 const countEl=document.getElementById('country-count');if(countEl)countEl.textContent=list.filter(([key])=>key!=='unknown').length+' СТРАН';
 if(!list.length){host.innerHTML='<div class="empty-subs">Сначала добавь подписку с серверами.</div>';return}
 host.innerHTML='';
 list.forEach(([key,group])=>{
  const card=document.createElement('article');card.className='country-card';
  const head=document.createElement('button');head.type='button';head.className='country-row';head.setAttribute('aria-expanded','false');
  const flag=document.createElement('span');flag.className='country-flag';flag.textContent=group.demo&&group.position?group.position.flag:countryFlag(group.country);
  const name=document.createElement('span');name.className='country-name';name.textContent=countryName(group.country);
  const known=group.servers.map(x=>Number(x.server.pingMs)).filter(x=>Number.isFinite(x)&&x>0);
  const ping=document.createElement('span');ping.className='country-ping';ping.textContent=known.length?Math.min(...known)+' мс':'— мс';
  const count=document.createElement('span');count.className='country-total';count.textContent=group.servers.length;
  head.append(flag,name,ping,count);card.append(head);
  const details=document.createElement('div');details.className='country-details';details.hidden=true;
  group.servers.forEach(({server,si,vi})=>{
   const row=document.createElement('button');row.type='button';row.className='country-server'+(selectedImported&&selectedImported.si===si&&selectedImported.vi===vi?' chosen':'');row.dataset.key=si+'-'+vi;
   const info=document.createElement('span');info.className='country-server-info';
   const nm=document.createElement('strong');nm.textContent=server.name||server.address||((server.protocol||'')+' сервер');
   const meta=document.createElement('small');meta.textContent=si<0?'Демонстрационный пример · сервер не подключается':(subscriptions[si]?.name||'Подписка')+' · '+(server.address||'адрес неизвестен')+':'+(server.port||443);
   info.append(nm,meta);
   const p=document.createElement('span');p.className='country-server-ping';p.textContent=server.pingMs?server.pingMs+' мс':'— мс';
   row.append(info,p);row.addEventListener('click',()=>{if(si<0){notify('Демонстрационный сервер — подключение недоступно');return}selectImported(si,vi)});details.append(row);
  });
  head.addEventListener('click',()=>{
   selectedCountryKey=key;
   const opening=details.hidden;
   host.querySelectorAll('.country-details').forEach(el=>el.hidden=true);
   host.querySelectorAll('.country-row').forEach(el=>el.setAttribute('aria-expanded','false'));
   details.hidden=!opening;head.setAttribute('aria-expanded',String(opening));
  });
  card.append(details);host.append(card);
 });
 updateGlobeServers();
}
function renderSubscriptions(){
 if(!subList)return;
 renderCountryList();
 document.getElementById('sub-count').textContent=subscriptions.length+' ПОДПИСОК';
 if(!subscriptions.length){subList.innerHTML='<div class="empty-subs">Пока нет подписок. Добавь ссылку или VLESS JSON.</div>';return}
 subList.innerHTML='';
 subscriptions.forEach((sub,si)=>{
  const card=document.createElement('article');card.className='subscription-card';
  const head=document.createElement('div');head.className='subscription-head';
  const title=document.createElement('div');title.className='subscription-name';title.textContent=sub.name||'Моя подписка';
  const count=document.createElement('span');count.className='subscription-count';count.textContent=sub.servers.length+' серверов';
  head.append(title,count);card.append(head);
  sub.servers.forEach((server,vi)=>{
   const row=document.createElement('div');row.className='imported-server'+(selectedImported&&selectedImported.si===si&&selectedImported.vi===vi?' chosen':'');row.dataset.key=si+'-'+vi;row.tabIndex=0;row.setAttribute('role','button');row.addEventListener('click',()=>selectImported(si,vi));
   const info=document.createElement('div');info.className='imported-info';
   const nm=document.createElement('div');nm.className='imported-name';nm.textContent=countryFlag(server.country)+'  '+(server.name||server.address||((server.protocol||'')+' сервер'));
   const meta=document.createElement('div');meta.className='imported-meta';meta.textContent=(server.address||'Адрес неизвестен')+':'+(server.port||443)+' · '+(server.protocol||'Unknown')+(server.country?' · '+server.country:' · Страна определяется…');
   info.append(nm,meta);
   const ping=document.createElement('span');ping.className='imported-ping';ping.textContent='— мс';
   const test=document.createElement('button');test.className='tiny-action';test.textContent='Пинг';test.addEventListener('click',e=>{e.stopPropagation();notify('Для реального VLESS-пинга нужен серверный TCP-тест или VPN-клиент.')});
   row.append(info,ping,test);card.append(row);
  });
  const actions=document.createElement('div');actions.className='subscription-actions';
  if(sub.url){const upd=document.createElement('button');upd.className='secondary-button';upd.textContent='↻ Обновить';upd.addEventListener('click',()=>refreshSubscription(si,upd));actions.append(upd)}
  const del=document.createElement('button');del.className='secondary-button danger-button';del.textContent='Удалить';del.addEventListener('click',()=>{subscriptions.splice(si,1);saveStore();renderSubscriptions();notify('Подписка удалена')});actions.append(del);
  card.append(actions);subList.append(card);
 });
}
async function fetchSubscriptionText(url){
 const response=await fetch(url,{cache:'no-store'});
 if(!response.ok)throw new Error('HTTP '+response.status);
 return response.text();
}
async function importSubscription(){
 const url=document.getElementById('sub-url').value.trim();
 const pasted=document.getElementById('sub-json').value.trim();
 if(!url&&!pasted){notify('Вставь ссылку или конфиг');return}
 let raw=pasted,sourceUrl='';
 if(url){
  if(url.startsWith('vless://'))raw=url;
  else{
   sourceUrl=url;
   try{raw=await fetchSubscriptionText(url)}
   catch(e){
    if(!pasted)throw new Error('Браузер не разрешил загрузить эту ссылку (CORS). Вставь содержимое подписки вручную.');
   }
  }
 }
 const servers=parseImported(raw);
 const name=sourceUrl?new URL(sourceUrl).hostname:(servers.length===1?servers[0].name:'Импортированная подписка');
 subscriptions.push({id:Date.now(),name,url:sourceUrl,servers,updatedAt:Date.now()});
 saveStore();renderSubscriptions();detectCountries();importPanel.hidden=true;document.getElementById('sub-url').value='';document.getElementById('sub-json').value='';
 notify('Добавлено серверов: '+servers.length);
}
async function refreshSubscription(index,button){
 const sub=subscriptions[index];if(!sub?.url)return;
 button.disabled=true;button.textContent='Обновление…';
 try{
  const servers=parseImported(await fetchSubscriptionText(sub.url));if(!servers.length)throw new Error('Подписка пуста');
  sub.servers=servers;sub.updatedAt=Date.now();saveStore();renderSubscriptions();detectCountries();notify('Подписка обновлена: '+servers.length+' серверов');
 }catch(e){notify('Не удалось обновить: '+e.message)}
 finally{button.disabled=false;button.textContent='↻ Обновить'}
}

const settingsButton=document.getElementById('settings-button');
const plusButton=document.getElementById('plus-button');
const settingsMenu=document.getElementById('settings-menu');
const plusMenu=document.getElementById('plus-menu');
const closeMenus=()=>{settingsMenu.hidden=true;plusMenu.hidden=true};
settingsButton.addEventListener('click',()=>{const open=settingsMenu.hidden;closeMenus();settingsMenu.hidden=!open});
plusButton.addEventListener('click',()=>{const open=plusMenu.hidden;closeMenus();plusMenu.hidden=!open});
document.getElementById('settings-close').addEventListener('click',()=>settingsMenu.hidden=true);
document.querySelectorAll('.settings-tab').forEach(tab=>tab.addEventListener('click',()=>{
 document.querySelectorAll('.settings-tab').forEach(x=>x.classList.toggle('active',x===tab));
 document.querySelectorAll('.settings-content').forEach(x=>x.hidden=x.dataset.content!==tab.dataset.tab);
}));
const SETTINGS_KEY='cosmox.settings.v1';
const defaultSettings={autoConnect:false,reconnect:true,rememberServer:true,dnsMode:'system',customDns:'',dnsLeak:true,tunnelMode:'vpn',defaultRoute:'proxy',privateRoute:'direct',routeRules:'',customRoute:'direct',pingUrl:'https://www.gstatic.com/generate_204',pingInterval:'30',errorNotifications:true,manualUpdates:true,subInterval:'0'};
let savedSettings={};try{savedSettings=JSON.parse(localStorage.getItem(SETTINGS_KEY)||'{}')}catch(e){}
const settings={...defaultSettings,...savedSettings};
function applySettings(){
 document.querySelectorAll('[data-setting]').forEach(el=>{
  const key=el.dataset.setting;if(!(key in settings))return;
  if(el.type==='checkbox')el.checked=!!settings[key];else el.value=settings[key];
 });
 document.getElementById('custom-dns').hidden=settings.dnsMode!=='custom';
}
function saveSettings(){localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings))}
document.querySelectorAll('[data-setting]').forEach(el=>el.addEventListener('change',()=>{
 settings[el.dataset.setting]=el.type==='checkbox'?el.checked:el.value;
 saveSettings();
 if(el.id==='dns-mode')document.getElementById('custom-dns').hidden=el.value!=='custom';
 notify('Настройка сохранена');
}));
document.getElementById('autorotate-toggle').addEventListener('change',e=>{if(globe)globe.controls().autoRotate=e.target.checked});
document.getElementById('flags-toggle').addEventListener('change',e=>{document.querySelectorAll('.server-map-label').forEach(el=>{const inner=el.querySelector('.server-map-label-inner');if(inner)inner.style.display=e.target.checked?'':'none'})});
document.getElementById('about-button').addEventListener('click',()=>{closeMenus();notify('CosmoX · 3D VPN-клиент')});
document.getElementById('reset-settings').addEventListener('click',()=>{
 Object.assign(settings,defaultSettings);saveSettings();applySettings();
 document.getElementById('autorotate-toggle').checked=true;if(globe)globe.controls().autoRotate=true;
 document.getElementById('flags-toggle').checked=true;
 notify('Настройки сброшены');
});
applySettings();
function openImport(mode){
 closeMenus();importPanel.hidden=false;
 const url=document.getElementById('sub-url'),raw=document.getElementById('sub-json');
 if(mode==='url'){url.focus();url.scrollIntoView({behavior:'smooth',block:'center'});}
 else{raw.focus();raw.scrollIntoView({behavior:'smooth',block:'center'});}
}
document.getElementById('url-import').addEventListener('click',()=>openImport('url'));
document.getElementById('manual-import').addEventListener('click',()=>openImport('manual'));
document.getElementById('clipboard-import').addEventListener('click',async()=>{
 closeMenus();
 try{
  const clip=await navigator.clipboard.readText();
  if(!clip.trim())throw new Error('Буфер обмена пуст');
  document.getElementById('sub-json').value=clip;
  openImport('manual');
  notify('Данные вставлены из буфера');
 }catch(e){openImport('manual');notify('Не удалось прочитать буфер. Вставь текст вручную.')}
});
document.getElementById('qr-import').addEventListener('click',()=>{closeMenus();document.getElementById('qr-file').click()});
document.getElementById('qr-file').addEventListener('change',async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try{
  if(!('BarcodeDetector' in window))throw new Error('Сканирование QR не поддерживается этим браузером');
  const detector=new BarcodeDetector({formats:['qr_code']});
  const bitmap=await createImageBitmap(file);
  const codes=await detector.detect(bitmap);bitmap.close();
  if(!codes.length)throw new Error('QR-код не найден на изображении');
  document.getElementById('sub-json').value=codes[0].rawValue;
  openImport('manual');notify('QR-код распознан');
 }catch(err){notify(err.message||'Не удалось прочитать QR-код')}
 e.target.value='';
});
document.addEventListener('click',e=>{
 if(!e.target.closest('.top-actions')&&!e.target.closest('.action-menu')&&!e.target.closest('.settings-panel'))closeMenus();
});

document.getElementById('open-import')?.addEventListener('click',()=>{importPanel.hidden=!importPanel.hidden});
document.getElementById('cancel-import')?.addEventListener('click',()=>{importPanel.hidden=true});
document.getElementById('save-import')?.addEventListener('click',async()=>{const b=document.getElementById('save-import');b.disabled=true;try{await importSubscription()}catch(e){notify(e.message)}finally{b.disabled=false}});
renderSubscriptions();
detectCountries();
if(subscriptions.length&&subscriptions[0].servers.length){selectImported(0,0)}else{updateSelectedCard('Выбери сервер','🌐','— мс','0 серверов','Добавь подписку или выбери сервер')}

loadGlobeDependencies().then(start).catch(error=>{
 console.error('CosmoX globe initialization:',error);
 drawFallbackGlobe();
 notify('Запущен автономный режим глобуса');
});

function drawFallbackGlobe(){
 const host=document.getElementById('globe');
 if(!host)return;
 host.innerHTML='';
 const canvas=document.createElement('canvas');
 canvas.setAttribute('aria-label','Интерактивный глобус CosmoX');
 canvas.style.cssText='display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab';
 host.appendChild(canvas);
 const ctx=canvas.getContext('2d');
 let rotation=25,tilt=-8,dragging=false,lastX=0,lastY=0,lastTime=0,raf=0;
 const land=[
 [[-168,70],[-140,60],[-125,50],[-130,42],[-118,32],[-108,23],[-97,18],[-83,9],[-78,25],[-80,36],[-67,48],[-55,52],[-60,62],[-90,72],[-120,74]],
 [[-82,12],[-70,8],[-60,-5],[-50,-5],[-42,-22],[-52,-40],[-68,-55],[-76,-35]],
 [[-10,72],[25,70],[45,60],[65,55],[90,58],[115,50],[140,52],[160,60],[178,52],[160,40],[145,35],[130,20],[110,5],[95,8],[80,22],[65,25],[50,35],[35,30],[25,38],[10,36],[-5,42],[-15,55]],
 [[-17,35],[5,37],[32,30],[50,10],[42,-12],[30,-34],[15,-35],[0,-25],[-10,0]],
 [[112,-11],[130,-12],[150,-20],[153,-35],[135,-40],[115,-30]],
 [[-25,65],[-15,60],[-18,50],[-28,55]]
 ];
 const resize=()=>{const rect=host.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(rect.width*dpr));canvas.height=Math.max(1,Math.round(rect.height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0)};
 const project=(lon,lat,cx,cy,r)=>{
  const L=(lon+rotation)*Math.PI/180,B=lat*Math.PI/180,T=tilt*Math.PI/180;
  const x=Math.cos(B)*Math.sin(L),y=Math.sin(B)*Math.cos(T)-Math.cos(B)*Math.cos(L)*Math.sin(T),z=Math.sin(B)*Math.sin(T)+Math.cos(B)*Math.cos(L)*Math.cos(T);
  return {x:cx+r*x,y:cy-r*y,z};
 };
 function frame(){
  const w=canvas.clientWidth,h=canvas.clientHeight,cx=w/2,cy=h/2,r=Math.min(w,h)*.445;
  ctx.clearRect(0,0,w,h);
  const glow=ctx.createRadialGradient(cx,cy,r*.7,cx,cy,r*1.35);glow.addColorStop(0,'#83ff4b22');glow.addColorStop(1,'#83ff4b00');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  const sphere=ctx.createRadialGradient(cx-r*.35,cy-r*.4,r*.05,cx,cy,r*1.1);sphere.addColorStop(0,'#78cfc0');sphere.addColorStop(.65,'#398f82');sphere.addColorStop(1,'#123b37');
  ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fillStyle=sphere;ctx.fill();ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();
  ctx.strokeStyle='rgba(190,255,219,.20)';ctx.lineWidth=.7;
  for(let lat=-60;lat<=60;lat+=30){ctx.beginPath();let started=false;for(let lon=-180;lon<=180;lon+=3){const p=project(lon,lat,cx,cy,r);if(p.z>0){if(!started){ctx.moveTo(p.x,p.y);started=true}else ctx.lineTo(p.x,p.y)}else started=false}ctx.stroke()}
  for(let lon=-150;lon<=180;lon+=30){ctx.beginPath();let started=false;for(let lat=-90;lat<=90;lat+=2){const p=project(lon,lat,cx,cy,r);if(p.z>0){if(!started){ctx.moveTo(p.x,p.y);started=true}else ctx.lineTo(p.x,p.y)}else started=false}ctx.stroke()}
  land.forEach(poly=>{ctx.beginPath();let started=false;for(let i=0;i<poly.length;i++){const p=project(poly[i][0],poly[i][1],cx,cy,r);if(p.z>0){if(!started){ctx.moveTo(p.x,p.y);started=true}else ctx.lineTo(p.x,p.y)}else started=false}ctx.closePath();ctx.fillStyle='#c2d99a';ctx.fill();ctx.strokeStyle='#e3edbd';ctx.lineWidth=.8;ctx.stroke()});
  ctx.restore();
  ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle='#a5ff7caa';ctx.lineWidth=1.3;ctx.stroke();
  if(!dragging)rotation+=.035;
  raf=requestAnimationFrame(frame);
 }
 resize();window.addEventListener('resize',resize);
 canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;lastTime=Date.now();canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'});
 canvas.addEventListener('pointermove',e=>{if(!dragging)return;rotation+=(e.clientX-lastX)*.45;tilt=Math.max(-65,Math.min(65,tilt+(e.clientY-lastY)*.35));lastX=e.clientX;lastY=e.clientY});
 const release=()=>{dragging=false;canvas.style.cursor='grab'};
 canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
 cancelAnimationFrame(raf);frame();
}

function loadScript(url){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src=url;script.async=true;
  script.onload=()=>resolve();
  script.onerror=()=>reject(new Error('Не загрузился '+url));
  document.head.appendChild(script);
 });
}
async function loadWithFallback(urls,check){
 if(check())return;
 let lastError;
 for(const url of urls){
  try{await loadScript(url);if(check())return}catch(error){lastError=error}
 }
 throw lastError||new Error('Библиотека недоступна');
}
async function loadGlobeDependencies(){
 await loadWithFallback([
  'https://cdn.jsdelivr.net/npm/globe.gl@2.45.0/dist/globe.gl.min.js',
  'https://unpkg.com/globe.gl@2.45.0'
 ],()=>typeof window.Globe==='function');
 await loadWithFallback([
  'https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/d3/7.9.0/d3.min.js'
 ],()=>!!(window.d3&&window.d3.geoEquirectangular));
 await loadWithFallback([
  'https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js',
  'https://unpkg.com/topojson-client@3'
 ],()=>!!window.topojson);
}