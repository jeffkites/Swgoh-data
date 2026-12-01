import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const frame=html.match(/<iframe[^>]*id="forecast-frame"[^>]*>/)?.[0];
assert.ok(frame);assert.ok(!/\bsrc=/.test(frame),'Startup selects the official widget URL');
assert.match(frame,/loading="lazy"/);assert.match(frame,/referrerpolicy="no-referrer-when-downgrade"/);
assert.ok(html.includes('Forecast graphs supplied by Seabreeze'));
const section=html.match(/<section[^>]*id="forecasts"[^>]*>([\s\S]*?)<\/section>/)?.[1];
assert.ok(section);assert.ok(!/<details\b|<summary\b/.test(section),'Forecasts must always be visible without a dropdown');
assert.ok(!html.includes('forecast-details'),'Forecast loading must not depend on a disclosure control');
assert.match(section,/id="forecast-source"[^>]*>View on Seabreeze<\/a>/,'The optional external link must clearly name its destination');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1],cut=script.lastIndexOf("$('refresh').onclick=refresh;");
assert.ok(cut>0);
const nodes=new Map(),loads=[];
function node(id){
 if(!nodes.has(id))nodes.set(id,{id,open:false,textContent:'',href:'',style:{},dataset:{},
  setAttribute(key,value){this[key]=value;},addEventListener(){},scrollIntoView(){this.scrolled=true;},
  get src(){return this._src||'';},set src(value){this._src=value;loads.push(value);}});
 return nodes.get(id);
}
const places=['newcastle','norah'].map(id=>Object.assign(node('choose-'+id),{dataset:{forecast:id}}));
const periods=[3,7].map(days=>Object.assign(node('period-'+days),{dataset:{forecastDays:String(days)}}));
const context=vm.createContext({Intl,Date,Set,Map,URLSearchParams,AbortSignal,
 window:{matchMedia:()=>({matches:true})},
 document:{getElementById:node,querySelectorAll:selector=>selector==='[data-forecast]'?places:selector==='[data-forecast-days]'?periods:[]},
 fetch(){throw new Error('Forecast controls must embed the published widget without extracting provider data.');}
});
vm.runInContext(script.slice(0,cut)+';globalThis.forecastTest={setupForecasts,openForecasts,setForecastPlace,setForecastDays};',context);
const app=context.forecastTest;app.setupForecasts();
function assertWidget(location,size){
 const url=new URL(node('forecast-frame').src);
 assert.equal(url.origin,'https://www.seabreeze.com.au');assert.equal(url.pathname,'/weather/shared/panel');
 assert.equal(url.searchParams.get('panel'),'graph');assert.equal(url.searchParams.get('loc'),location);assert.equal(url.searchParams.get('size'),size);assert.equal(url.searchParams.get('rev'),'0');
 assert.equal(node('forecast-source').href,url.href,'The external fallback must retain the official widget URL');
}
assert.equal(loads.length,1,'Startup must load the forecast without any interaction');
assertWidget('newc','m');assert.ok(node('forecast-current').textContent.includes('Newcastle'));
places[1].onclick();assert.equal(loads.length,2);
node('forecast-nav').onclick();assert.equal(loads.length,2,'Forecast navigation must not reload or open an external page');
assertWidget('nora','m');assert.equal(places[1]['aria-pressed'],'true');
assert.ok(node('forecast-frame').title.includes('Norah Head'));
periods[1].onclick();assertWidget('nora','l');assert.equal(periods[1]['aria-pressed'],'true');
places[0].onclick();assertWidget('newc','l');
app.setForecastPlace('untrusted.example');app.setForecastDays(99);assertWidget('newc','l');
const before=loads.length;
app.openForecasts();assertWidget('newc','l');assert.equal(loads.length,before,'Scrolling to the forecast keeps the selection without redundant requests');
assert.equal(node('forecasts').scrolled,true);
node('forecast-reload').onclick();assert.equal(loads.length,before+1);assertWidget('newc','l');
periods[0].onclick();assertWidget('newc','m');assert.ok(node('forecast-current').textContent.includes('3-day'));
console.log('Passed: always-visible forecast loads on startup, official Seabreeze iframe URLs, location and forecast-period selection, internal navigation, explicit reload, preserved selection and external fallback.');
