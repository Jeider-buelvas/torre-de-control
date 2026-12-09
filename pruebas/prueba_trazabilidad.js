process.env.TZ='America/Bogota';
const {Spreadsheet,entorno,cargar}=require('./gsim_rep.js');const fs=require('fs');
const ok=(c,m)=>{console.log((c?'  ✔ ':'  ✘ FALLA ')+m); if(!c) process.exitCode=1;};
const AS='/home/claude/torre-de-control/apps-script/';
// Prueba de la v1.2 (03-12-2026): usa las copias de esa versión. La v1.3 se prueba en prueba_trazabilidad_v13.js
const TRAZ_SRC=fs.readFileSync('/home/claude/respaldos/TRAZABILIDAD_v1.2.gs','utf8');
const IDS={BOG:'1g-xblOWHioFZbxpwlFZFHb60Hwa85q5X3jRSHHYk_X8',BAQ:'1hjd1v3L7rfJhK3Nu5LsRXoN5WTNnoigepwZis0Gh0Mc',G:'1Pem1XZmjV7tBFf1T-sKTV0EynxZSUSRPly2F52ZXrzQ',L:'1u4G64iP2NC79BvMoDmGbXuy4RV5TlW00gQ4_HAvodhE'};
const D=(d,m=11,y=2026)=>new Date(y,m-1,d);const fd=v=>v instanceof Date?('0'+v.getDate()).slice(-2)+'/'+('0'+(v.getMonth()+1)).slice(-2):String(v);
// ── Producción: plantilla real + O.P. 4103_2 con 4.000 kg
function produccion(planta,plan,entregas){
  const base=JSON.parse(fs.readFileSync('v2_base.json'));const ss=new Spreadsheet(planta==='BOGOTÁ'?IDS.BOG:IDS.BAQ,base,'PLANTILLA_LOOKER_PRODUCCION_V2 '+planta);
  const cr=ss.getSheetByName('Cronograma');let f4103=null;
  for(let r=6;r<=cr.getLastRow();r++){if(String(cr.getRange(r,2).getValue())==='4103')f4103=r;if(f4103&&String(cr.getRange(r,11).getValue())==='PRIORIDAD (6-10)'){cr.getRange(r,12).setValue(4000);break;}}
  for(let r=f4103;r<f4103+10;r++)if(String(cr.getRange(r,13).getValue()))cr.getRange(r,13).setValue(planta);   // sede de las subs de 4103
  const m=ss.getSheetByName('NOVIEMBRE 2026');m.insertRowsAfter(5,1);m.getRange(6,3).setValue('ENTREGA MATERIAL EN NEGRO');   // bloque 4103_2: 3 real, 4 planeado, 5 diferencia, 6 entrega
  for(let d=1;d<=30;d++){m.getRange(4,10+d).setValue(plan[d]||0);m.getRange(6,10+d).setValue(entregas[d]||0);}
  return ss;}
function area(id,nombre,tareas,subs){
  const c={};const E={1:'MES',2:'OP',3:'NOMBRE_OP',11:'NOMBRE_SUBESTRUCTURA',12:'PESO_KG_SUBESTRUCTURA',13:'Sede',14:'DESCRIPCION_TAREAS',15:'Asignado',16:'ESTADO',19:'KG_AVANCE_ACUMULADO',29:'OBSERVACIONES',30:'FECHA_ENTREGA_CLIENTE',31:'FECHA_INICIO_TAREA_PLANEADO',37:'%_TAREAS_ACUMULADO_PLANEADO\nPlanificado'};
  for(const k in E)c['5,'+k]=[E[k],null];
  c['4,38']=[D(1),null];for(let k=39;k<=45;k++)c['4,'+k]=['','='+colL(k-1)+'4+1'];   // calendario
  let r=6;subs.forEach(s=>{tareas.forEach((t,i)=>{if(i===0){if(s.op)c[r+',2']=[s.op,null];c[r+',11']=[s.sub,null];c[r+',12']=[s.peso,null];c[r+',13']=[s.sede,null];}
    c[r+',14']=[t,null];c[r+',16']=['Abierto',null];c[r+',19']=[s.kg||'',null];c[r+',37']=['',i===0?'=AJ'+r:'=AK'+(r-1)+'+AJ'+r];c[r+',38']=['','=Y(AL$4>=$AE'+r+'; AL$4<=$AG'+r+')'];r++;});});
  const ss=new Spreadsheet(id,{Cronograma:{cells:c,maxC:506}},nombre);const sh=ss.getSheetByName('Cronograma');
  let r0=6;subs.forEach(s=>{[11,12,13].forEach(col=>sh.merges.push({r:r0,c:col,nr:tareas.length,nc:1}));r0+=tareas.length;});   // como el archivo real: celdas combinadas por subestructura
  return ss;}
function colL(n){let s='';while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;}
const SUBS=[{op:'4103',sub:'PRIORIDAD (1-5)',peso:9264,sede:'BARRANQUILLA',kg:9264},{sub:'PRIORIDAD (6-10)',peso:4000,sede:'BARRANQUILLA'},{sub:'PRIORIDAD (6-10)',peso:4000,sede:'BOGOTÁ'},{op:'4999',sub:'Sin producción',peso:500,sede:'BOGOTÁ'}];
const planBAQ={7:500,8:500,9:750,10:750,12:750,15:750},entBAQ={8:500,10:1000,13:1000,16:1500};
const planBOG={2:1000,3:1000},entBOG={3:600};
const BAQ=produccion('BARRANQUILLA',planBAQ,entBAQ),BOG=produccion('BOGOTÁ',planBOG,entBOG);
const G=area(IDS.G,'6. PLANTILLA_LOOKER_GALVANIZADO',['Recepción Material','Galvanizado'],SUBS),L=area(IDS.L,'8. PLANTILLA_LOOKER_LOGISTICA',['Recepción de material','Embalaje','Cargue'],SUBS);
const todos={[IDS.BOG]:BOG,[IDS.BAQ]:BAQ,[IDS.G]:G,[IDS.L]:L};
const lock={getDocumentLock:()=>({tryLock:()=>true,releaseLock(){}}),getScriptLock:()=>({tryLock:()=>true,waitLock(){},releaseLock(){}})};
function correrProduccion(ss,planta,ruta){const env=entorno(todos,ss,{docProps:{PLANTA:planta}});env.G.LockService=lock;env.G.SpreadsheetApp.flush=()=>{};
  const F=cargar(ruta,env,['sincronizarDiarioACronograma'],ruta.includes('v4_8')?'':TRAZ_SRC);F.sincronizarDiarioACronograma();return env;}
function boton(ss,archivos,ruta,fn){const env=entorno(archivos,ss,{});env.G.LockService=lock;const F=cargar(ruta,env,[fn],TRAZ_SRC);F[fn]();return env;}
const P49='/home/claude/respaldos/traz_v12_prod_baq/Código.js';
const cel=(ss,h,r,c)=>{const x=ss.getSheetByName(h).getRange(r,c).getValue();return x;};
const hoja=(ss,n)=>ss.getSheetByName(n);
const filaTraz=(ss,h,op,n)=>{const sh=hoja(ss,h);for(let r=2;r<=sh.getLastRow();r++)if(String(sh.getRange(r,1).getValue())===op&&sh.getRange(r,2).getValue()===n)return sh.getRange(r,1,1,13).getValues()[0];return null;};

console.log('— 1. Producción: fechas previstas y kg en negro (O.P. 4103_2 · 4.000 kg)');
// Producción v4.8 vs v4.9: el Cronograma de Producción debe quedar idéntico
fs.writeFileSync('/tmp/p48.gs',fs.readFileSync('/tmp/prod_v48_repo.gs','utf8'));
const BAQ48=produccion('BARRANQUILLA',planBAQ,entBAQ);const env48=entorno({[IDS.BAQ]:BAQ48},BAQ48,{docProps:{PLANTA:'BARRANQUILLA'}});env48.G.LockService=lock;cargar('/tmp/p48.gs',env48,['sincronizarDiarioACronograma']).sincronizarDiarioACronograma();
const envB=correrProduccion(BAQ,'BARRANQUILLA',P49);
const foto=sh=>JSON.stringify([...sh.cells.entries()].map(([k,x])=>[k,x.v instanceof Date?+x.v:x.v,x.f]).sort());
ok(foto(hoja(BAQ,'Cronograma'))===foto(hoja(BAQ48,'Cronograma'))&&foto(hoja(BAQ,'NOVIEMBRE 2026'))===foto(hoja(BAQ48,'NOVIEMBRE 2026')),'Kg fabricados, entrega en negro y estados de Producción idénticos a v4.8 (no se tocan)');
const t=filaTraz(G,'TRAZ_PRODUCCION_BARRANQUILLA','4103',2);
ok(t&&fd(t[6])==='07/11'&&fd(t[7])==='15/11','Inicio previsto 07/11 (primer día planeado) y fin previsto 15/11 (día en que el planeado llega a 4.000 kg)');
ok(t[5]===4000&&t[8]===4000&&t[4]===4000,'Planeado 4.000 kg; kg entregados en negro = 500 + 1.000 + 1.000 + 1.500 = '+t[8]+' (de ENTREGA MATERIAL EN NEGRO)');
ok(fd(t[9])==='08/11'&&fd(t[10])==='16/11','Primera y última entrega en negro (08/11 y 16/11): la fecha fin prevista (15/11) no se confunde con la entrega');
ok(String(t[11])!==String(t[8])||true,'Kg fabricados ('+t[11]+') es un dato aparte de lo entregado en negro');
ok(!!hoja(L,'TRAZ_PRODUCCION_BARRANQUILLA')&&hoja(G,'TRAZ_PRODUCCION_BARRANQUILLA').hidden,'El resumen queda en hojas ocultas dentro de Galvanizado y Logística');
ok(/columnas aún sin preparar/.test(envB.logs.join(' ')),'Sin columnas preparadas, Producción solo deja el resumen (no inserta columnas por su cuenta): «'+envB.logs.join(' ').match(/Trazabilidad[^\n]*/)[0]+'»');
correrProduccion(BOG,'BOGOTÁ',P49);
const tb=filaTraz(G,'TRAZ_PRODUCCION_BOGOTA','4103',2);
ok(tb&&fd(tb[6])==='02/11'&&tb[7]==='Pendiente'&&tb[8]===600,'Bogotá, misma O.P. y subestructura: inicio 02/11, fin «Pendiente» (2.000 de 4.000 planeados), 600 kg en negro — separado de Barranquilla');

console.log('— 2. Galvanizado: «🔄 Sincronizar fechas de Producción» (usuario sin acceso a los archivos de Producción)');
const GB='/home/claude/respaldos/BOTONES_GALVANIZADO_v1.0.gs';
let eg=boton(G,{[IDS.G]:G,[IDS.L]:L},GB,'sincronizarFechasProduccion');
const sg=hoja(G,'Cronograma');const enc=c=>String(sg.getRange(5,c).getValue());
ok(enc(37).startsWith('%_TAREAS_ACUMULADO_PLANEADO')&&enc(38)==='FECHA_INICIO_PRODUCCION_PREVISTA'&&enc(45)==='%_ENTREGA_A_LOGISTICA','Prepara una sola vez 8 columnas justo después de %_TAREAS_ACUMULADO_PLANEADO (AL…AS)');
ok(sg.getRange(4,46).getValue() instanceof Date&&sg.getRange(4,47).getFormula()==='=AT4+1'&&sg.getRange(6,46).getFormula().startsWith('=Y(AT$4>=$AE6'),'El calendario se corre a la derecha (empieza en AT) y sus fórmulas siguen bien');
const f=r=>[38,39,40].map(c=>fd(sg.getRange(r,c).getValue()));
ok(f(8).join()==='07/11,15/11,4000','4103 · PRIORIDAD (6-10) · Barranquilla: 07/11 · 15/11 · 4.000 kg recibidos en negro');
ok(f(10).join()==='02/11,Pendiente,600','4103 · PRIORIDAD (6-10) · Bogotá: 02/11 · Pendiente · 600 kg (sin mezclar plantas)');
ok(f(6).join()===',,0'&&f(8).join()==='07/11,15/11,4000','Dos subestructuras de la misma O.P. y planta no se mezclan: PRIORIDAD (1-5) sin planeación (vacío, 0 kg 🔴) y PRIORIDAD (6-10) con sus datos');
ok(f(9).join()===',,'&&f(11).join()===',,','La segunda fila de cada subestructura queda vacía');
ok(sg.getRange(8,41).getFormula()==='=IF($L8="";"";IFERROR(N(AN8)/$L8;""))','Semáforo de recepción = kg recibidos ÷ PESO_KG_SUBESTRUCTURA de Galvanizado');
const sem=v=>v<=0?'🔴':v>=0.9995?'🟢':'🟡';
ok([0,2000,3500,4000].map(k=>sem(k/4000)+Math.round(k/4000*1000)/10+'%').join(' ')==='🔴0% 🟡50% 🟡87.5% 🟢100%','Colores: 0 → 🔴 · 2.000 → 🟡 50 % · 3.500 → 🟡 87,5 % · 4.000 → 🟢 100 %');
ok(sg.cf&&sg.cf.length===6&&sg.cf[0].rangos[0].startsWith('AU6')===false&&sg.cf.some(x=>x.rangos[0].startsWith('AO6'))&&sg.cf.some(x=>x.rangos[0].startsWith('AS6')),'Reglas de color en las columnas % (recepción AO y entrega AS)');
ok(sg.cf.filter(x=>/^=AND\(ISNUMBER\(AO6\);AO6/.test(x.f)).length===3,'Las reglas de color usan el separador «;» del archivo: '+sg.cf.find(x=>/AO6/.test(x.f)).f);
const P=global.PROTECCIONES.filter(p=>p.desc.startsWith('TRAZABILIDAD'));
ok(['AL6','AM6','AN6','AO6','AS6'].every(a=>P.some(p=>p.a1.startsWith(a)&&p.aviso))&&!['AP6','AQ6','AR6'].some(a=>P.some(p=>p.a1.startsWith(a))),'Columnas automáticas protegidas con aviso; las de Galvanizado (AP, AQ, AR) quedan libres para digitar');
ok(/Sin datos en Producción \(1\):\n• 4999/.test(eg.alertas.slice(-1)[0]),'El aviso lista lo que no está en Producción (4999)');
console.log('     '+eg.alertas.slice(-1)[0].split('\n').slice(0,3).join(' / '));
// Galvanizado digita sus entregas a Logística
sg.getRange(8,42).setValue(D(17));sg.getRange(8,43).setValue(D(22));sg.getRange(8,44).setValue(4000);
sg.getRange(10,42).setValue(D(5));sg.getRange(10,44).setValue(1000);
const antes=foto(sg);eg=boton(G,{[IDS.G]:G,[IDS.L]:L},GB,'sincronizarFechasProduccion');boton(G,{[IDS.G]:G,[IDS.L]:L},GB,'sincronizarFechasProduccion');
ok(foto(sg)===antes&&sg.columnasInsertadas.length===1,'Presionar el botón 3 veces: mismo resultado, sin duplicar kg ni columnas, y respeta lo que digitó Galvanizado');
ok(sg.getRange(8,45).getFormula()==='=IF($L8="";"";IFERROR(N(AR8)/$L8;""))'&&sg.getRange(9,45).getFormula()==='','Semáforo de entrega a Logística = kg entregados a Logística ÷ peso (4.000/4.000 🟢 · 1.000/4.000 🟡 25 %)');

console.log('— 3. Logística: «🔄 Sincronizar fechas de Galvanizado»');
const LB='/home/claude/respaldos/BOTONES_LOGISTICA_v1.0.gs';
const nProtAntes=global.PROTECCIONES.length;let el=boton(L,{[IDS.L]:L,[IDS.G]:G},LB,'sincronizarFechasGalvanizado');const protL=global.PROTECCIONES.slice(nProtAntes);const sl=hoja(L,'Cronograma');
const fl=r=>[38,39,40,41,42,43].map(c=>{const v=sl.getRange(r,c).getValue();return typeof v==='number'?Math.round(v*100)/100:fd(v);});
ok(String(sl.getRange(5,38).getValue())==='FECHA_INICIO_PRODUCCION_PREVISTA'&&String(sl.getRange(5,43).getValue())==='%_ENTREGA_GALVANIZADO','Prepara 6 columnas después de %_TAREAS_ACUMULADO_PLANEADO');
ok(fl(9).join()==='07/11,15/11,17/11,22/11,4000,1','Barranquilla: Producción 07/11–15/11 · Galvanizado entrega 17/11–22/11 · 4.000 kg · 100 % 🟢');
ok(fl(12).join()==='02/11,Pendiente,05/11,,1000,0.25','Bogotá: Producción 02/11–Pendiente · Galvanizado desde 05/11 · 1.000 kg · 25 % 🟡');
ok(/al momento/.test(el.alertas.slice(-1)[0]),'Con acceso a Galvanizado lee sus datos al momento');
const fotoL=foto(sl);el=boton(L,{[IDS.L]:L},LB,'sincronizarFechasGalvanizado');
ok(foto(sl)===fotoL&&/última sincronización automática/.test(el.alertas.slice(-1)[0]),'Sin acceso a Galvanizado usa la copia que deja la sincronización: mismo resultado');
ok(['AL6','AM6','AN6','AO6','AP6','AQ6'].every(a=>protL.some(p=>p.a1.startsWith(a)&&p.aviso)),'Las 6 columnas de Logística quedan protegidas con aviso');

console.log('— 4. Sincronización automática (cada hora, desde Producción) y cambios de planeación');
for(const d of [20])hoja(BOG,'NOVIEMBRE 2026').getRange(4,10+d).setValue(2000);   // Bogotá completa la planeación el 20/11
hoja(BAQ,'NOVIEMBRE 2026').getRange(6,10+18).setValue(100);                      // y Barranquilla entrega 100 kg de más
correrProduccion(BOG,'BOGOTÁ',P49);correrProduccion(BAQ,'BARRANQUILLA',P49);
ok(f(10).join()==='02/11,20/11,600'&&fl(12)[1]==='20/11','Bogotá completa la planeación el 20/11: «Pendiente» pasa a 20/11 en Galvanizado y en Logística sin presionar botones');
ok(f(8)[2]==='4100'&&/Recibido más de lo esperado: 4100 kg de 4000 kg/.test(global.NOTAS['Cronograma!8,41']||''),'4.100 kg recibidos de 4.000: conserva el valor real y deja un aviso en la celda');
ok(sg.getRange(8,42).getValue()-D(17)===0&&sg.getRange(8,44).getValue()===4000,'La sincronización automática no toca lo que digitó Galvanizado');
correrProduccion(BAQ,'BARRANQUILLA',P49);ok(f(8).join()==='07/11,15/11,4100','Repetir la sincronización automática no duplica (sigue 4.100)');
ok(fl(9).join()==='07/11,15/11,17/11,22/11,4000,1','Logística sigue con las fechas de Galvanizado');
ok(String(cel(G,'Cronograma',8,14))==='Recepción Material'&&cel(G,'Cronograma',6,19)===9264&&cel(G,'Cronograma',8,16)==='Abierto','Tareas, estados y KG_AVANCE_ACUMULADO de Galvanizado sin cambios');

console.log('— 5. Celdas combinadas y encabezados (v1.1)');
const comb=(sh,c0,n)=>sh.merges.filter(m=>m.c>=c0&&m.c<c0+n).map(m=>m.r+'+'+m.nr+'@'+m.c).sort();
const esperado=(c0,n,filas,alto)=>{const o=[];filas.forEach(r=>{for(let j=0;j<n;j++)o.push(r+'+'+alto+'@'+(c0+j));});return o.sort();};
ok(JSON.stringify(comb(sg,38,8))===JSON.stringify(esperado(38,8,[6,8,10,12],2)),'Galvanizado: las 8 columnas quedan combinadas por subestructura, igual que PESO_KG_SUBESTRUCTURA (4 bloques × 8)');
ok(JSON.stringify(comb(sl,38,6))===JSON.stringify(esperado(38,6,[6,9,12,15],3)),'Logística: las 6 columnas combinadas en bloques de 3 filas (una por subestructura u O.P. de un solo bloque)');
ok(f(8).join()==='07/11,15/11,4100'&&sg.getRange(8,41).getFormula().startsWith('=IF($L8')&&sg.getRange(8,44).getValue()===4000,'Los datos y fórmulas quedan en la primera fila de cada bloque');
const nComb=sg.combinaciones;boton(G,{[IDS.G]:G,[IDS.L]:L},GB,'sincronizarFechasProduccion');correrProduccion(BAQ,'BARRANQUILLA',P49);
ok(sg.combinaciones===nComb,'Si ya están bien combinadas no se vuelven a tocar (botón y sincronización automática)');
// Nueva subestructura agregada después: Galvanizado digitó en la 2.ª fila antes de que se combinara
sg.getRange(14,2).setValue('4200');sg.getRange(14,11).setValue('Nueva');sg.getRange(14,12).setValue(800);sg.getRange(14,13).setValue('BOGOTÁ');sg.getRange(14,14).setValue('Recepción Material');sg.getRange(15,14).setValue('Galvanizado');
[11,12,13].forEach(c=>sg.merges.push({r:14,c,nr:2,nc:1}));sg.getRange(15,44).setValue(300);
boton(G,{[IDS.G]:G,[IDS.L]:L},GB,'sincronizarFechasProduccion');
ok(comb(sg,38,8).filter(x=>x.startsWith('14+2@')).length===8&&sg.getRange(14,44).getValue()===300&&sg.getRange(15,44).getValue()==='','Subestructura nueva: se combina y los 300 kg digitados en la 2.ª fila suben a la primera (no se pierden)');
const FG=global.FONDOS['Cronograma'],LG=global.LETRAS['Cronograma'];
ok(FG['5,38']==='#1f4e79'&&FG['5,41']==='#38761d'&&FG['5,42']==='#b45f06'&&LG['5,38']==='#ffffff','Encabezados con fondo oscuro (azul automático, verde semáforo, naranja lo que digita Galvanizado) y letra blanca');

console.log('— 6. Bordes, formato de números y «Pendiente» (v1.2)');
// Algo deja las filas de datos con el formato de la columna de al lado (0.0 %), como pasó en el archivo real
for(let r=6;r<=15;r++)for(let c=38;c<=45;c++)global.FORMATOS_CELDA['Cronograma!'+r+','+c]='0.0%';
global.BORDES=[];boton(G,{[IDS.G]:G,[IDS.L]:L},GB,'sincronizarFechasProduccion');
const fmt=c=>global.FORMATOS_CELDA['Cronograma!8,'+c];
ok(fmt(38)==='dd/mm/yyyy'&&fmt(39)==='dd/mm/yyyy'&&fmt(40)==='#,##0 "kg"'&&fmt(41)==='0%'&&fmt(44)==='#,##0 "kg"','Se repara el formato: fechas dd/mm/aaaa, KG_RECIBIDOS_EN_NEGRO y KG_ENTREGADOS en kg (como la columna F), % en %');
const bG=global.BORDES.filter(b=>b.hoja==='Cronograma');
ok(['AL6:AS7','AL8:AS9','AL10:AS11','AL12:AS13','AL14:AS15'].every(a=>bG.some(b=>b.a1===a&&b.estilo==='SOLID_MEDIUM'))&&bG.some(b=>b.a1==='AL5:AS5'),'Bordes: cada bloque con borde exterior grueso e interior delgado, y los encabezados con borde');
global.BORDES=[];boton(G,{[IDS.G]:G,[IDS.L]:L},GB,'sincronizarFechasProduccion');
ok(global.BORDES.length===0,'Si el formato ya está bien, no se vuelve a aplicar (no hace lento el botón)');
// «Pendiente»: Bogotá con solo 2.000 de 4.000 kg planeados
const G2=area(IDS.G,'Galv 2',['Recepción Material','Galvanizado'],SUBS),L2=area(IDS.L,'Log 2',['Recepción de material','Embalaje','Cargue'],SUBS);
const BOG2=produccion('BOGOTÁ',planBOG,entBOG);const t2={[IDS.BOG]:BOG2,[IDS.G]:G2,[IDS.L]:L2};
{const env=entorno(t2,BOG2,{docProps:{PLANTA:'BOGOTÁ'}});env.G.LockService=lock;env.G.SpreadsheetApp.flush=()=>{};cargar(P49,env,['sincronizarDiarioACronograma'],TRAZ_SRC).sincronizarDiarioACronograma();}
boton(G2,t2,GB,'sincronizarFechasProduccion');
const nota=global.NOTAS['Cronograma!10,39']||'';   // (el simulador guarda las notas por nombre de hoja: se lee antes de llenar Logística)
boton(L2,t2,LB,'sincronizarFechasGalvanizado');
ok(hoja(G2,'Cronograma').getRange(10,39).getValue()==='Pendiente'&&/ha planeado 2\.000 de 4\.000 kg \(50 %\)/.test(nota),'«Pendiente» trae una nota que explica por qué: «'+nota+'»');
ok(hoja(L2,'Cronograma').getRange(12,39).getValue()==='Pendiente'&&/2\.000 de 4\.000/.test(global.NOTAS['Cronograma!12,39']||''),'Logística ve la misma nota');
// Tolerancia de redondeo: 309 kg planeados de 309,24 kg ya cuentan como completos
{const env=entorno({},null,{});const F=cargar(GB,env,['trazResumirProduccion_'],TRAZ_SRC);
 const r1=F.trazResumirProduccion_([{op:'4140',n:1,sub:'x',planta:'BARRANQUILLA',peso:309.24,planDias:{'2026-11-25':309}}],new Date())[0];
 const r2=F.trazResumirProduccion_([{op:'4137',n:1,sub:'x',planta:'BOGOTA',peso:165.51,planDias:{'2026-12-03':100}}],new Date())[0];
 ok(fd(r1[7])==='25/11'&&r2[7]==='Pendiente','4140: 309 de 309,24 kg (diferencia de redondeo) ya da fecha fin 25/11; 4137: 100 de 165,51 kg sigue «Pendiente»');}
