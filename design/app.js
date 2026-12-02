(function(){\nfunction iconSvg(name){return '<svg class="ui-icon" aria-hidden="true"><use href="#i-'+name+'"></use></svg>'}\nfunction iconLabel(name,label){return iconSvg(name)+'<span>'+label+'</span>'}
const toast=document.getElementById('toast');
// Set your deployed Cloudflare Worker URL here.
let selected='nl',connected=false,globe=null,selectedImported=null,selectedDemo=null,demoConnected=false;
const places={nl:{name:'Нидерланды',flag:'🇳🇱',lat:52.13,lng:5.29},it:{name:'Италия',flag:'🇮🇹',lat:41.87,lng:12.56},kz:{name:'Казахстан',flag:'🇰🇿',lat:48.02,lng:66.92},us:{name:'США',flag:'🇺🇸',lat:39.5,lng:-98.35},at:{name:'Австрия',flag:'🇦🇹',lat:47.6,lng:14.1}};
function notify(s){toast.textContent=s;toast.classList.add('show');clearTimeout(window._cosmoToast);window._cosmoToast=setTimeout(()=>toast.classList.remove('show'),2200)}
function focusPlanet(lat,lng,flag){const earth=document.querySelector('.globe');const badge=document.getElementById('planet-country-flag');const dot=document.getElementById('planet-selected-dot');const latitude=Math.max(-85,Math.min(85,Number(lat)||0));const y=Math.max(4,Math.min(96,(90-latitude)/180*100));if(badge){badge.textContent=flag||'';badge.hidden=!flag;badge.style.top=y.toFixed(2)+'%';badge.style.transform=y<19?'translate(-50%, 12px)':'translate(-50%, calc(-100% - 12px))';}if(dot){dot.hidden=!flag;dot.style.top=y.toFixed(2)+'%';}if(earth){const lon=Math.max(-180,Math.min(180,Number(lng)||0));const x=50+lon/180*100;earth.style.animation='none';earth.style.backgroundSize='100% 100%,100% 100%,200% 100%';earth.style.backgroundPosition='center,center,'+x.toFixed(2)+'% 50%';}if(globe){const controls=globe.controls();controls.autoRotate=false;globe.pointOfView({lat:Number(lat)||0,lng:Number(lng)||0,altitude:1.8},1400)}}
function setDemoConnected(value){demoConnected=value;connected=value;document.querySelector('.globe-wrap')?.classList.toggle('demo-connected',value);const button=document.getElementById('connect');if(value){button.textContent='✓ Отключить демо';document.getElementById('selected-server-caption').textContent='Демо-соединение активно'}else{button.textContent=selectedDemo?'⚡ Подключить демо':'⚡ Подключиться';if(selectedDemo)document.getElementById('selected-server-caption').textContent='Демонстрационный сервер'}}
function selectDemo(place){closeCountryPicker();selectedDemo=place;selectedImported=null;updateSelectedCard(place.name,place.flag,'— мс','ДЕМО','Демонстрационный сервер');if(demoConnected)setDemoConnected(false);else document.getElementById('connect').textContent='⚡ Подключить демо';focusPlanet(place.lat,place.lng,place.flag);notify('Выбран демо-сервер: '+place.name)}
function choose(id){if(!places[id])return;selected=id;selectedImported=null;document.getElementById('connect').textContent=(connected?'✓ Подключено · ':'⚡ Подключить · ')+places[id].name;focusPlanet(places[id].lat,places[id].lng,places[id].flag)}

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
 .htmlElement(d=>{const el=document.createElement('div');el.className='server-map-label';el.dataset.lat=d.lat;el.dataset.lng=d.lng;el.dataset.serverId=d.id;el.setAttribute('role','button');el.setAttribute('aria-label','Выбрать сервер: '+d.name);el.style.pointerEvents='auto';el.style.cursor='pointer';el.addEventListener('click',e=>{e.stopPropagation();if(d.demo){selectDemo(d);return}selectImported(d.si,d.vi);globe.pointOfView({lat:d.lat,lng:d.lng,altitude:1.8},800)});const inner=document.createElement('span');inner.className='server-map-label-inner';inner.textContent=d.flag||'🌐';inner.setAttribute('aria-label',d.name);el.appendChild(inner);return el;})
 .onPointClick(p=>{if(p.demo){selectDemo(p);return}selectImported(p.si,p.vi);globe.pointOfView({lat:p.lat,lng:p.lng,altitude:1.8},800)});
 globe.width(host.clientWidth).height(host.clientHeight);
 // Возвращаем прежнюю рабочую текстуру Blue Marble от three-globe.
 globe.globeImageUrl('https://unpkg.com/three-globe@2.41.12/example/img/earth-blue-marble.jpg')
  .bumpImageUrl('https://unpkg.com/three-globe@2.41.12/example/img/earth-topology.png')
  .showGraticules(true);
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
document.getElementById('servers-select').addEventListener('click',()=>{const list=document.getElementById('country-list');if(list.hidden){renderCountryList();list.hidden=false;document.body.classList.add('country-picker-open')}else closeCountryPicker();});
document.getElementById('connect').addEventListener('click',()=>{
 if(selectedDemo){if(demoConnected){setDemoConnected(false);notify('Демо-режим отключён');return}setDemoConnected(true);focusPlanet(selectedDemo.lat,selectedDemo.lng,selectedDemo.flag);notify('Демо включено. Это визуальная проверка — VPN-трафик не перенаправляется.');return}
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
  const pool=subscriptions.flatMap((sub,si)=>sub.servers.map((server,vi)=>({server,si,vi}))).filter(x=>x.server.country||inferCountryFromName(x.server));
  candidate=pool.sort((a,b)=>(Number(a.server.pingMs)||Infinity)-(Number(b.server.pingMs)||Infinity))[0]||null;
 }
 if(!candidate){notify('Сначала добавь подписку с определённой страной');return}
 selectedImported={si:candidate.si,vi:candidate.vi};
 updateSelectedCard(countryName(candidate.server.country||''),countryFlag(candidate.server.country||''),candidate.server.pingMs?candidate.server.pingMs+' мс':'— мс','1 сервер',candidate.server.name||candidate.server.address||'Выбранный сервер');
 renderCountryList();
 const item=candidate.server;
 const position=getServerPosition(item);
 if(position)focusPlanet(position[0],position[1],countryFlag(item.country||inferCountryFromName(item)));
 notify('Сервер выбран: '+(item.name||item.address)+'. Глобус остановлен на стране сервера. Реальное VPN-подключение будет в Android-приложении.');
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
  if(changed){saveStore();renderSubscriptions();if(selectedImported){const current=subscriptions[selectedImported.si]?.servers[selectedImported.vi];const position=current&&getServerPosition(current);if(position)focusPlanet(position[0],position[1],countryFlag(current.country))}}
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
function selectImported(si,vi){closeCountryPicker();selectedDemo=null;if(demoConnected)setDemoConnected(false);selectedImported={si,vi};const server=subscriptions[si].servers[vi];const country=server.country||inferCountryFromName(server)||'Страна не определена';updateSelectedCard(countryName(country),countryFlag(country),server.pingMs?server.pingMs+' мс':'— мс','1 сервер',server.name||server.address||'Выбранный сервер');document.querySelectorAll('.country-server').forEach(el=>el.classList.toggle('chosen',el.dataset.key===si+'-'+vi));document.querySelectorAll('.imported-server').forEach(el=>el.classList.toggle('chosen',el.dataset.key===si+'-'+vi));document.getElementById('connect').textContent='⚡ Подключиться';const position=getServerPosition(server);if(position)focusPlanet(position[0],position[1],countryFlag(country));notify('Выбран сервер: '+(server.name||server.address)+' · '+country)}
function countryCode(country){
 const m=String(country||'').match(/\(([A-Z]{2})\)/);return m?m[1].toLowerCase():'';
}

function countryName(country){return String(country||'').replace(/\s*\([A-Z]{2}\)\s*$/,'')||'Неизвестная страна'}
const countryPositions={NL:[52.13,5.29],IT:[41.87,12.56],KZ:[48.02,66.92],US:[39.5,-98.35],AT:[47.6,14.1],DE:[51.16,10.45],FR:[46.2,2.2],GB:[55.37,-3.43],PL:[51.9,19.1],FI:[64,26],SE:[60.1,18.6],NO:[60.47,8.47],ES:[40.46,-3.75],PT:[39.4,-8.2],CH:[46.8,8.2],BE:[50.5,4.47],CZ:[49.8,15.47],RO:[45.94,24.96],BG:[42.7,25.48],GR:[39.07,21.82],TR:[38.96,35.24],UA:[48.38,31.16],RU:[61.5,105.3],CA:[56.13,-106.3],BR:[-14.2,-51.9],JP:[36.2,138.25],SG:[1.35,103.8],HK:[22.3,114.2],IN:[20.59,78.96],AU:[-25.27,133.77],AE:[23.42,53.85],IL:[31.04,34.85],IS:[64.96,-19.02],IE:[53.14,-7.69],LU:[49.81,6.13]};
function getCountryPosition(country){const raw=String(country||'').trim();const code=countryCode(raw).toUpperCase();if(code&&countryPositions[code])return countryPositions[code];const normalized=countryName(raw).toLowerCase();for(const [key,aliases] of Object.entries(COUNTRY_ALIASES)){if(aliases.some(alias=>normalized===alias.toLowerCase()||normalized.includes(alias.toLowerCase())))return countryPositions[key.toUpperCase()]||null;}return null}
function getServerPosition(server){return getCountryPosition(server?.country)||getCountryPosition(inferCountryFromName(server||{}))}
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
function closeCountryPicker(){const list=document.getElementById('country-list');if(list)list.hidden=true;document.body.classList.remove('country-picker-open');const menu=document.getElementById('plus-menu');if(menu)menu.hidden=true}
function renderCountryList(){
 const host=document.getElementById('country-list');if(!host)return;
 host.innerHTML='';
 const header=document.createElement('div');header.className='country-picker-head';
 const back=document.createElement('button');back.type='button';back.className='country-picker-back';back.setAttribute('aria-label','Назад');back.innerHTML=iconSvg('back');back.addEventListener('click',closeCountryPicker);
 const title=document.createElement('strong');title.textContent='Выбор стран';
 const actions=document.createElement('span');actions.className='country-picker-actions';
 const add=document.createElement('button');add.type='button';add.className='country-picker-add';add.setAttribute('aria-label','Добавить подписку');add.innerHTML=iconSvg('plus');add.addEventListener('click',()=>{const menu=document.getElementById('plus-menu');menu.hidden=!menu.hidden});
 actions.append(add);header.append(back,title,actions);host.append(header);

 const demoCard=document.createElement('article');demoCard.className='country-card subscription-picker-card';
 const demoHead=document.createElement('button');demoHead.type='button';demoHead.className='subscription-picker-head';demoHead.setAttribute('aria-expanded','true');
 const demoArrow=document.createElement('span');demoArrow.className='subscription-picker-arrow';demoArrow.textContent='⌄';
 const demoInfo=document.createElement('span');demoInfo.className='subscription-picker-info';
 const demoName=document.createElement('strong');demoName.textContent='Демо-серверы';
 const demoMeta=document.createElement('small');demoMeta.textContent=demoPlaces.length+' стран · без реального VPN';
 demoInfo.append(demoName,demoMeta);demoHead.append(demoArrow,demoInfo);demoCard.append(demoHead);
 const demoDetails=document.createElement('div');demoDetails.className='subscription-picker-details';
 demoPlaces.forEach(place=>{
  const row=document.createElement('button');row.type='button';row.className='country-server demo-server-row';
  const info=document.createElement('span');info.className='country-server-info';
  const name=document.createElement('strong');name.textContent=place.flag+'  '+place.name;
  const meta=document.createElement('small');meta.textContent='Демонстрационный сервер';
  info.append(name,meta);
  const marker=document.createElement('span');marker.className='country-server-ping';marker.textContent='ДЕМО';
  row.append(info,marker);row.addEventListener('click',()=>{selectDemo(place);closeCountryPicker()});demoDetails.append(row);
 });
 demoHead.addEventListener('click',()=>{demoDetails.hidden=!demoDetails.hidden;demoHead.setAttribute('aria-expanded',String(!demoDetails.hidden));demoArrow.textContent=demoDetails.hidden?'›':'⌄'});
 demoCard.append(demoDetails);host.append(demoCard);

 subscriptions.forEach((sub,si)=>{
  const card=document.createElement('article');card.className='country-card subscription-picker-card';
  const head=document.createElement('button');head.type='button';head.className='subscription-picker-head';head.setAttribute('aria-expanded','false');
  const arrow=document.createElement('span');arrow.className='subscription-picker-arrow';arrow.textContent='›';
  const info=document.createElement('span');info.className='subscription-picker-info';
  const name=document.createElement('strong');name.textContent=sub.name||'Моя подписка';
  const meta=document.createElement('small');meta.textContent=sub.servers.length+' серверов';
  info.append(name,meta);head.append(arrow,info);card.append(head);
  const details=document.createElement('div');details.className='subscription-picker-details';details.hidden=true;
  sub.servers.forEach((server,vi)=>{
   const country=server.country||inferCountryFromName(server)||'Страна не определена';
   const position=getServerPosition(server);
   const row=document.createElement('button');row.type='button';row.className='country-server'+(selectedImported&&selectedImported.si===si&&selectedImported.vi===vi?' chosen':'');row.dataset.key=si+'-'+vi;
   const serverInfo=document.createElement('span');serverInfo.className='country-server-info';
   const countryLabel=document.createElement('strong');countryLabel.textContent=countryFlag(country)+'  '+countryName(country);
   const serverLabel=document.createElement('small');serverLabel.textContent=(server.name||server.address||'Сервер')+' · '+(server.protocol||'VLESS')+(server.address?' · '+server.address:'');
   serverInfo.append(countryLabel,serverLabel);
   const ping=document.createElement('span');ping.className='country-server-ping';ping.textContent=server.pingMs?server.pingMs+' мс':'›';
   row.append(serverInfo,ping);row.addEventListener('click',()=>{selectImported(si,vi);closeCountryPicker()});details.append(row);
  });
  head.addEventListener('click',()=>{
   const opening=details.hidden;
   host.querySelectorAll('.subscription-picker-details').forEach(el=>el.hidden=true);
   host.querySelectorAll('.subscription-picker-head').forEach(el=>el.setAttribute('aria-expanded','false'));
   host.querySelectorAll('.subscription-picker-arrow').forEach(el=>el.textContent='›');
   details.hidden=!opening;head.setAttribute('aria-expanded',String(opening));arrow.textContent=opening?'⌄':'›';
  });
  card.append(details);host.append(card);
 });
 const countEl=document.getElementById('country-count');if(countEl)countEl.textContent='ВЫБОР СТРАН';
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
   const test=document.createElement('button');test.className='tiny-action';test.innerHTML=iconLabel('gauge','Пинг');test.addEventListener('click',e=>{e.stopPropagation();notify('Для реального VLESS-пинга нужен серверный TCP-тест или VPN-клиент.')});
   row.append(info,ping,test);card.append(row);
  });
  const actions=document.createElement('div');actions.className='subscription-actions';
  if(sub.url){const upd=document.createElement('button');upd.className='secondary-button';upd.innerHTML=iconLabel('refresh','Обновить');upd.addEventListener('click',()=>refreshSubscription(si,upd));actions.append(upd)}
  const del=document.createElement('button');del.className='secondary-button danger-button';del.innerHTML=iconLabel('trash','Удалить');del.addEventListener('click',()=>{subscriptions.splice(si,1);saveStore();renderSubscriptions();notify('Подписка удалена')});actions.append(del);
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
 finally{button.disabled=false;button.innerHTML=iconLabel('refresh','Обновить')}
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


// Планета — большая кнопка подключения, использует общую логику выбранного сервера.
document.getElementById('globe-connect-button').addEventListener('click',()=>{
 document.getElementById('connect').click();
});
})();
