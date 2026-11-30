const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const fs=require('fs');const D=JSON.parse(fs.readFileSync('/home/claude/trabajo/sim/api_plantas.json','utf8'));
const ok=(c,m)=>{console.log((c?'✔':'✘ FALLA')+' '+m);if(!c)process.exitCode=1;};
// Producción sintética: O.P. 4500 (4.000 kg: 2.500 en noviembre y 1.500 en diciembre) y otras O.P. en oct–dic
const P=[];const f=(d,m,y)=>('0'+d).slice(-2)+'/'+('0'+m).slice(-2)+'/'+y;
const add=(op,sub,planta,linea,y,m,dias,plan,real)=>dias.forEach((d,i)=>P.push({fecha:f(d,m,y),op,subId:op+'_1',sub,proyecto:'Proyecto '+op,cliente:'C',comercial:'Angel Romo',linea,real:real?real[i]:0,plan,planta}));
add('4500','Torre','BOGOTÁ','LINEA',2026,11,[17,18,19,20,21,23,24,25,26,27],250,[200,260,250,0,300,250,240,250,260,0]);   // 2.500 plan nov
add('4500','Torre','BOGOTÁ','LINEA',2026,12,[1,2,3,4,5,7],250,null);                                                   // 1.500 plan dic
add('4501','Vigas','BARRANQUILLA','LOTE',2026,10,[20,21,22,23,24],400,[380,420,400,390,410]);
add('4501','Vigas','BARRANQUILLA','LOTE',2026,11,[3,4,5,6],400,[400,350,300,420]);
add('4502','Cerchas','BOGOTÁ','LINEA',2026,12,[9,10,11],600,null);
const PROD=D.produccion.concat(P);
const TAR=D.tareas.concat([{op:'4500',nombreOP:'Proyecto 4500',area:'PRODUCCION',subEstructura:'Torre',tarea:'Kg Fabricados',estado:'En Proceso',pesoKgSub:4000,kgTotal:4000,cliente:'C',comercial:'Angel Romo'}]);
(async()=>{const b=await chromium.launch();const errs=[];
 const abrir=async(arch)=>{const p=await b.newPage({viewport:{width:1440,height:900}});p.on('pageerror',e=>errs.push(arch+': '+e.message));
  await p.clock.setFixedTime(new Date('2026-11-30T12:00:00-05:00'));
  await p.route('**/*',r=>{const u=r.request().url();if(u.includes('chart.umd'))return r.fulfill({path:'/home/claude/trabajo/sim/node_modules/chart.js/dist/chart.umd.js',contentType:'application/javascript'});
   if(u.startsWith('http://127.0.0.1:8130'))return r.continue();return r.abort();});
  await p.goto('http://127.0.0.1:8130/app/'+arch);await p.waitForTimeout(900);
  await p.evaluate(([D,PROD,TAR])=>{try{localStorage.clear();}catch(e){}state.ops=JSON.parse(JSON.stringify(D.ops));state.areas=D.areas;state.curva=D.curva||[];state.produccion=PROD;state.historial=[];state.entregas=null;state.bitacora=[];
    state.tareas=normalizarDatosGrupo(JSON.parse(JSON.stringify(TAR)));state.tareasTodas=state.tareas;populateFilters();renderAll();showPage('produccion');var lo=document.getElementById('loadingOverlay');if(lo)lo.style.display='none';},[D,PROD,TAR]);
  await p.waitForTimeout(300);return p;};
 const leer=p=>p.evaluate(()=>{const ch=n=>charts[n]?{l:charts[n].data.labels,d:charts[n].data.datasets.map(x=>x.data)}:null;
   return {kpi:['prodKgReal','prodKgRealDesc','prodKgPlan','prodCumpl','prodCumplDesc','prodProm','prodPromDesc','prodProy','prodProyDesc'].map(i=>document.getElementById(i).textContent),
    diaria:ch('chartProdDiaria'),semanal:ch('chartProdSemanal'),top:document.getElementById('prodTopOps').innerHTML.replace(/<div class="area-bar">.*?<\/div><\/div>/g,''),tabla:document.getElementById('prodTablaBody').innerHTML};});
 const elegir=async(p,mes,dos)=>{await p.evaluate(([m,d])=>{prodMesSel=m;prodMes2='';poblarFiltrosProd();document.getElementById('prodMes').value=m;renderProduccion();if(d){document.getElementById('prodMes2').value=d;renderProduccion();}},[mes,dos||'']);await p.waitForTimeout(150);};
 const vieja=await abrir('app_old.html'),nueva=await abrir('app_manual.html');
 console.log('— Un solo mes: igual que antes');
 for(const mes of ['2026-10','2026-11','2026-12','2027-01']){await elegir(vieja,mes);await elegir(nueva,mes);const a=await leer(vieja),c=await leer(nueva);
   ok(JSON.stringify(a)===JSON.stringify(c),mes+': indicadores, gráficas, O.P. con más kilos y tabla idénticos a la versión anterior');}
 await elegir(nueva,'2026-11');const ops=await nueva.evaluate(()=>[...document.getElementById('prodMes2').options].map(o=>o.textContent));
 ok(JSON.stringify(ops)===JSON.stringify(['Solo este mes','+ Diciembre 2026','+ Octubre 2026']),'Selector junto al mes (noviembre): '+ops.join(' · '));
 console.log('— Noviembre + diciembre');
 await elegir(nueva,'2026-11','sig');let r=await leer(nueva);
 const sum=(fn,m)=>PROD.filter(x=>x.fecha.slice(3)===m&&fn(x)).reduce((a,x)=>a+x.plan,0);
 const planNov=sum(()=>1,'11/2026'),planDic=sum(()=>1,'12/2026'),realNov=PROD.filter(x=>x.fecha.slice(3)==='11/2026').reduce((a,x)=>a+x.real,0);
 const kg=v=>Number(String(v).replace(/[^\d]/g,''));
 ok(kg(r.kpi[2])===planNov+planDic,'KG Planeados del periodo = noviembre ('+planNov+') + diciembre ('+planDic+') = '+r.kpi[2]);
 await elegir(vieja,'2026-11');const vNov=await leer(vieja);
 await elegir(vieja,'2026-12');const vDic=await leer(vieja);const kN=kg(vNov.kpi[0]),kD=kg(vDic.kpi[0]),pN=kg(vNov.kpi[2]);
 ok(kg(r.kpi[0])===kN+kD,'KG Reales del periodo = noviembre ('+vNov.kpi[0]+') + diciembre ('+vDic.kpi[0]+') = '+r.kpi[0]);
 const planHasta=PROD.filter(x=>{const [d,m,y]=x.fecha.split('/').map(Number);return new Date(y,m-1,d)<=new Date(2026,10,30);}).filter(x=>/^(11)\/2026$/.test(x.fecha.slice(3))).reduce((a,x)=>a+x.plan,0);
 ok(r.kpi[3]===Math.round((kN+kD)/pN*100)+'%','Cumplimiento a la fecha = reales del periodo ÷ planeado hasta hoy (todo noviembre; diciembre aún no cuenta): '+r.kpi[3]);
 const lbl=await nueva.evaluate(()=>[document.getElementById('prodKgPlanLbl').textContent,document.getElementById('prodTopTitle').textContent,document.getElementById('prodThPlan').textContent]);
 ok(lbl.join('|')==='KG Planeados del periodo|OP con más kilos en el periodo|Plan periodo','Textos dicen "periodo"');
 ok(r.diaria.l.length===61&&r.diaria.l[0]==='01/11 D'&&r.diaria.l[30]==='01/12 M','Gráfica diaria: 61 días seguidos con fecha dd/mm');
 ok(r.semanal.l.some(x=>/nov$/.test(x))&&r.semanal.l.some(x=>/dic$/.test(x))&&r.semanal.d[1].reduce((a,v)=>a+v,0)===planNov+planDic,'Semanal: semanas de cada mes, plan total '+(planNov+planDic));
 // O.P. 4500 sola: 4.000 kg, sin duplicar
 await nueva.evaluate(()=>{currentOP='4500';renderProduccion();});r=await leer(nueva);
 ok(kg(r.kpi[2])===4000,'O.P. 4500 (2.500 nov + 1.500 dic): KG Planeados del periodo = '+r.kpi[2]);
 const filas=(await nueva.evaluate(()=>[...document.querySelectorAll('#prodTablaBody tr')].map(t=>[...t.cells].map(c=>c.textContent))));
 ok(filas.length===1&&kg(filas[0][4])===4000&&kg(filas[0][9])===4000,'Tabla: una sola fila para 4500 con plan 4.000 (peso 4.000), sin duplicar');
 ok(kg(r.kpi[0])===2010&&r.kpi[3]==='80%','4500: real 2.010 de 2.500 planeados a la fecha → cumplimiento '+r.kpi[3]);
 await elegir(nueva,'2026-11','');r=await leer(nueva);ok(kg(r.kpi[2])===2500,'Volver a "Solo este mes" (noviembre) → 2.500 kg');
 await nueva.evaluate(()=>{currentOP='all';});
 // + anterior desde diciembre = + siguiente desde noviembre
 await elegir(nueva,'2026-11','sig');const x1=await leer(nueva);await elegir(nueva,'2026-12','ant');const x2=await leer(nueva);
 ok(JSON.stringify(x1)===JSON.stringify(x2),'Diciembre "+ Noviembre" da exactamente lo mismo que Noviembre "+ Diciembre"');
 await elegir(nueva,'2026-10','sig');r=await leer(nueva);
 const planOctNov=sum(()=>1,'10/2026')+planNov;ok(kg(r.kpi[2])===planOctNov,'Octubre + noviembre (los dos pasados/actual) = '+r.kpi[2]);
 // filtro de planta sigue aplicando
 await nueva.evaluate(()=>{elegirPlanta('BARRANQUILLA');});await elegir(nueva,'2026-11','sig');r=await leer(nueva);
 ok(kg(r.kpi[2])===sum(x=>x.planta==='BARRANQUILLA','11/2026')+sum(x=>x.planta==='BARRANQUILLA','12/2026'),'Filtro de planta (Barranquilla) se respeta con dos meses');
 console.log('errores:',errs);await b.close();})();
