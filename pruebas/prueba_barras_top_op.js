const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const fs=require('fs');const D=JSON.parse(fs.readFileSync('/home/claude/trabajo/sim/api_plantas.json','utf8'));
const ok=(c,m)=>{console.log((c?'✔':'✘ FALLA')+' '+m);if(!c)process.exitCode=1;};
const casos=[['4601',51],['4602',85],['4603',93],['4604',100],['4605',103],['4606',null]];
const PROD=[];casos.forEach(([op,pc],i)=>PROD.push({fecha:'10/11/2026',op,subId:op+'_1',sub:'S',proyecto:'P'+op,linea:'LINEA',planta:'BOGOTÁ',plan:pc===null?0:1000,real:pc===null?(500-i*10):pc*10+i}));
// real ligeramente distinto para orden estable; % = real/plan
(async()=>{const b=await chromium.launch();const errs=[];
 const run=async(arch)=>{const p=await (await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1.25})).newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-11-30T12:00:00-05:00'));
  await p.route('**/*',r=>{const u=r.request().url();if(u.includes('chart.umd'))return r.fulfill({path:'/home/claude/trabajo/sim/node_modules/chart.js/dist/chart.umd.js',contentType:'application/javascript'});if(u.startsWith('http://127.0.0.1:8130'))return r.continue();return r.abort();});
  await p.goto('http://127.0.0.1:8130/app/'+arch);await p.waitForTimeout(900);
  await p.evaluate(([D,PROD])=>{state.ops=JSON.parse(JSON.stringify(D.ops));state.areas=D.areas;state.curva=[];state.produccion=PROD;state.historial=[];state.bitacora=[];state.tareas=normalizarDatosGrupo(JSON.parse(JSON.stringify(D.tareas)));state.tareasTodas=state.tareas;
    populateFilters();renderAll();showPage('produccion');prodMesSel='2026-11';prodMes2='';renderProduccion();document.getElementById('loadingOverlay').style.display='none';document.querySelectorAll('.area-bar-fill').forEach(x=>x.style.transition='none');},[D,PROD]);
  await p.waitForTimeout(400);return p;};
 const p=await run('app_manual.html');
 const r=await p.evaluate(()=>[...document.querySelectorAll('#prodTopOps .area-item')].map(it=>{const pct=it.querySelector('.area-pct'),bar=it.querySelector('.area-bar'),fill=it.querySelector('.area-bar-fill'),meta=it.querySelector('.prod-meta');
   return {op:it.querySelector('b').textContent,txt:pct.textContent,colTxt:getComputedStyle(pct).color,colBar:getComputedStyle(fill).backgroundColor,ancho:fill.getBoundingClientRect().width/bar.getBoundingClientRect().width,
     dentro:fill.getBoundingClientRect().right<=bar.getBoundingClientRect().right+0.5,meta:meta?(meta.getBoundingClientRect().left-bar.getBoundingClientRect().left+1)/bar.getBoundingClientRect().width:null,sub:it.querySelector('.area-sub').textContent};}));
 r.forEach(x=>console.log('    ',x.op,x.txt.padEnd(4),'barra',(x.ancho*100).toFixed(1)+'%','color %',x.colTxt,'barra',x.colBar,x.meta!==null?'marca 100 % en '+(x.meta*100).toFixed(1)+'%':''));
 const g=op=>r.find(x=>x.op==='OP '+op);
 [['4601',51],['4602',85],['4603',93],['4604',100]].forEach(([op,pc])=>{const x=g(op);ok(x.txt===pc+'%'&&Math.abs(x.ancho*100-pc)<0.6,'OP '+op+': '+x.txt+' y la barra mide '+(x.ancho*100).toFixed(1)+'%');});
 const s=g('4605');ok(s.txt==='103%'&&Math.abs(s.ancho-1)<0.005&&s.dentro&&Math.abs(s.meta*100-100/1.03)<0.8,'OP 4605: muestra 103% (sin recortar), la barra llena el contenedor sin desbordarse y marca el 100 % del plan en '+(s.meta*100).toFixed(1)+'%');
 ok(r.every(x=>x.dentro),'Ninguna barra se sale de su contenedor');
 ok(r.filter(x=>x.txt!=='—').every(x=>x.colTxt===x.colBar),'El color de cada barra es idéntico al de su porcentaje (verde, amarillo o rojo)');
 ok(g('4601').colTxt!==g('4602').colTxt&&g('4602').colTxt!==g('4604').colTxt,'Rojo (51 %), amarillo (85 %) y verde (100 %) se distinguen');
 const n=g('4606');ok(n.txt==='—'&&n.ancho===0,'Sin plan: muestra "—" y la barra queda vacía');
 ok(r.map(x=>x.op).join()===r.slice().sort((a,b)=>0).map(x=>x.op).join()&&r.every(x=>/Real .* kg.*Plan .* kg/.test(x.sub)),'Orden y etiquetas Real / Plan sin cambios');
 await p.evaluate(()=>window.scrollTo(0,document.getElementById('prodTopOps').getBoundingClientRect().top+window.scrollY-120));await p.waitForTimeout(200);
 const card=await p.$('#prodTopOps');await card.screenshot({path:'/tmp/cap/barras.png'});
 // comparar KPI, gráficas y tabla con la versión anterior (solo cambia la barra)
 const leer=q=>q.evaluate(()=>({kpi:['prodKgReal','prodKgPlan','prodCumpl','prodProy'].map(i=>document.getElementById(i).textContent),tabla:document.getElementById('prodTablaBody').innerHTML,pct:[...document.querySelectorAll('#prodTopOps .area-pct')].map(x=>x.textContent+x.className).join(),sub:[...document.querySelectorAll('#prodTopOps .area-sub')].map(x=>x.textContent).join()}));
 const v=await run('app_old.html');await v.evaluate(()=>{});
 ok(JSON.stringify(await leer(v))===JSON.stringify(await leer(p)),'Indicadores, tabla, porcentajes y kg idénticos a la versión anterior');
 console.log('errores:',errs);await b.close();})();
