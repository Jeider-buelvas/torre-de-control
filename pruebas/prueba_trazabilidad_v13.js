process.env.TZ='America/Bogota';
const {Spreadsheet,entorno,cargar}=require('./gsim_rep.js');const fs=require('fs');
const ok=(c,m)=>{console.log((c?'  ✔ ':'  ✘ FALLA ')+m); if(!c) process.exitCode=1;};
const AS='/home/claude/torre-de-control/apps-script/';
// Prueba de la v1.3.1: usa las copias de esa versión. La v1.4 (Fase 1) se prueba en prueba_fase1.js
const TRAZ_SRC=fs.readFileSync('/home/claude/respaldos/TRAZABILIDAD_v1.3.1.gs','utf8');
const R='/home/claude/respaldos/';const TRAZ_OLD=fs.readFileSync(R+'TRAZABILIDAD_v1.2.gs','utf8');const P_OLD=R+'traz_v12_prod_baq/Código.js',GB_OLD=R+'BOTONES_GALVANIZADO_v1.0.gs',LB_OLD=R+'BOTONES_LOGISTICA_v1.0.gs';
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
  const F=cargar(ruta,env,['sincronizarDiarioACronograma'],ruta===P_OLD?TRAZ_OLD:TRAZ_SRC);F.sincronizarDiarioACronograma();return env;}
function boton(ss,archivos,ruta,fn){const env=entorno(archivos,ss,{});env.G.LockService=lock;const F=cargar(ruta,env,[fn],/_v1\.0\.gs$/.test(ruta)?TRAZ_OLD:TRAZ_SRC);F[fn]();return env;}
const P49=AS+'produccion-v2/PRODUCCION_V2.gs';
const cel=(ss,h,r,c)=>{const x=ss.getSheetByName(h).getRange(r,c).getValue();return x;};
const hoja=(ss,n)=>ss.getSheetByName(n);
const filaTraz=(ss,h,op,n)=>{const sh=hoja(ss,h);for(let r=2;r<=sh.getLastRow();r++)if(String(sh.getRange(r,1).getValue())===op&&sh.getRange(r,2).getValue()===n)return sh.getRange(r,1,1,14).getValues()[0];return null;};


const GB='/home/claude/respaldos/BOTONES_GALVANIZADO_v1.1.gs',LB='/home/claude/respaldos/BOTONES_LOGISTICA_v1.1.gs';
const sg=hoja(G,'Cronograma'),sl=hoja(L,'Cronograma');
const enc=(sh,c)=>String(sh.getRange(5,c).getValue());
const val=(sh,r,c)=>{const v=sh.getRange(r,c).getValue();return typeof v==='number'?Math.round(v*100)/100:fd(v);};
const filaV=(sh,r,c0,n)=>{const o=[];for(let c=c0;c<c0+n;c++)o.push(val(sh,r,c));return o.join();};

console.log('— 0. Estado actual (v1.2 publicada): 8 columnas en Galvanizado y 6 en Logística, con datos digitados');
correrProduccion(BAQ,'BARRANQUILLA',P_OLD);correrProduccion(BOG,'BOGOTÁ',P_OLD);
boton(G,{[IDS.G]:G,[IDS.L]:L},GB_OLD,'sincronizarFechasProduccion');
sg.getRange(8,42).setValue(D(17));sg.getRange(8,43).setValue(D(22));sg.getRange(8,44).setValue(4000);
sg.getRange(10,42).setValue(D(5));sg.getRange(10,44).setValue(1000);
boton(G,{[IDS.G]:G,[IDS.L]:L},GB_OLD,'sincronizarFechasProduccion');boton(L,{[IDS.L]:L,[IDS.G]:G},LB_OLD,'sincronizarFechasGalvanizado');
ok(enc(sg,45)==='%_ENTREGA_A_LOGISTICA'&&enc(sl,43)==='%_ENTREGA_GALVANIZADO'&&filaV(sl,9,38,6)==='07/11,15/11,17/11,22/11,4000,1','Punto de partida como en los archivos reales: Galvanizado AL…AS, Logística AL…AQ');

console.log('— 1. Producción digita KG EMITIDOS A FABRICACION (columna H) y sincroniza con la versión nueva');
hoja(BAQ,'NOVIEMBRE 2026').getRange(3,8).setValue(3000);hoja(BOG,'NOVIEMBRE 2026').getRange(3,8).setValue(1500);
const insG0=sg.columnasInsertadas.length,insL0=sl.columnasInsertadas.length;
const eB=correrProduccion(BAQ,'BARRANQUILLA',P49);correrProduccion(BOG,'BOGOTÁ',P49);
const tB=filaTraz(G,'TRAZ_PRODUCCION_BARRANQUILLA','4103',2),tO=filaTraz(G,'TRAZ_PRODUCCION_BOGOTA','4103',2);
ok(tB[13]===3000&&tO[13]===1500&&filaTraz(G,'TRAZ_PRODUCCION_BARRANQUILLA','4103',1)[13]==='','Resumen de Producción: 4103_2 Barranquilla 3.000 kg emitidos, Bogotá 1.500 (plantas separadas); PRIORIDAD (1-5) sin dato queda vacía, no en 0');
ok(sg.columnasInsertadas.length===insG0&&sl.columnasInsertadas.length===insL0,'La sincronización automática NO inserta columnas (eso lo hace el botón de cada área)');
ok(filaV(sg,8,38,3)==='07/11,15/11,4000'&&val(sg,8,44)===4000&&filaV(sl,9,38,6)==='07/11,15/11,17/11,22/11,4000,1','Mientras nadie presiona los botones, las columnas que ya existen se siguen llenando igual que antes');

{const A=produccion('BARRANQUILLA',planBAQ,entBAQ),B=produccion('BARRANQUILLA',planBAQ,entBAQ);A.getSheetByName('NOVIEMBRE 2026').getRange(3,8).setValue(3000);B.getSheetByName('NOVIEMBRE 2026').getRange(3,8).setValue(3000);
 const ga=area(IDS.G,'ga',['Recepción Material','Galvanizado'],SUBS),la=area(IDS.L,'la',['Recepción de material','Embalaje','Cargue'],SUBS),gb=area(IDS.G,'gb',['Recepción Material','Galvanizado'],SUBS),lb=area(IDS.L,'lb',['Recepción de material','Embalaje','Cargue'],SUBS);
 const corre=(ss,g,l,ruta,src)=>{const env=entorno({[IDS.BAQ]:ss,[IDS.G]:g,[IDS.L]:l},ss,{docProps:{PLANTA:'BARRANQUILLA'}});env.G.LockService=lock;env.G.SpreadsheetApp.flush=()=>{};cargar(ruta,env,['sincronizarDiarioACronograma'],src).sincronizarDiarioACronograma();};
 corre(A,ga,la,P_OLD,TRAZ_OLD);corre(B,gb,lb,P49,TRAZ_SRC);
 const ft=sh=>JSON.stringify([...sh.cells.entries()].map(([k,x])=>[k,x.v instanceof Date?+x.v:x.v,x.f]).sort());
 ok(ft(A.getSheetByName('Cronograma'))===ft(B.getSheetByName('Cronograma'))&&ft(A.getSheetByName('NOVIEMBRE 2026'))===ft(B.getSheetByName('NOVIEMBRE 2026')),'Producción v4.10: su Cronograma (kg fabricados, entrega en negro, estados) y la hoja mensual quedan idénticos a v4.9: solo se agrega el dato para trazabilidad');}

console.log('— 2. Galvanizado: «🔄 Sincronizar fechas de Producción» agrega solo KG_EMITIDOS_A_FABRICACION');
let eg=boton(G,{[IDS.G]:G,[IDS.L]:L},GB,'sincronizarFechasProduccion');
ok(/Completar trazabilidad/.test(eg.alertas[0])&&/KG_EMITIDOS_A_FABRICACION/.test(eg.alertas[0])&&!/KG_RECIBIDOS/.test(eg.alertas[0].split('\n').filter(x=>x.startsWith('•')).join()),'Pide confirmación y dice exactamente qué columna agrega: «'+eg.alertas[0].split('|')[0].trim()+'»');
const G9=['FECHA_INICIO_PRODUCCION_PREVISTA','FECHA_FIN_PRODUCCION_PREVISTA','KG_EMITIDOS_A_FABRICACION','KG_RECIBIDOS_EN_NEGRO','%_RECEPCION_EN_NEGRO','FECHA_INICIO_ENTREGA_LOGISTICA','FECHA_FIN_ENTREGA_LOGISTICA','KG_ENTREGADOS_A_LOGISTICA','%_ENTREGA_A_LOGISTICA'];
ok(G9.every((h,i)=>enc(sg,38+i)===h)&&enc(sg,37).startsWith('%_TAREAS'),'Bloque de Producción en Galvanizado: fecha inicio · fecha fin · KG EMITIDOS · kg en negro · % recepción (AL…AP); entrega a Logística en AQ…AT');
ok(sg.columnasInsertadas.length===insG0+1,'Se insertó 1 sola columna');
ok(filaV(sg,8,38,4)==='07/11,15/11,3000,4000'&&filaV(sg,10,38,4)==='02/11,Pendiente,1500,600'&&filaV(sg,6,38,4)===',,,0','4103_2: Barranquilla 3.000 kg emitidos · Bogotá 1.500 · PRIORIDAD (1-5) vacío (sin dato en H)');
ok(val(sg,8,43)==='17/11'&&val(sg,8,44)==='22/11'&&val(sg,8,45)===4000&&val(sg,10,43)==='05/11'&&val(sg,10,45)===1000,'Lo que digitó Galvanizado (entregas a Logística) se conserva y solo se corre una columna');
ok(sg.getRange(8,42).getFormula()==='=IF($L8="";"";IFERROR(N(AO8)/$L8;""))'&&sg.getRange(8,46).getFormula()==='=IF($L8="";"";IFERROR(N(AS8)/$L8;""))','El % de recepción sigue siendo kg en negro ÷ peso (KG EMITIDOS no entra en la fórmula); el % de entrega a Logística igual');
ok(sg.getRange(4,47).getValue() instanceof Date&&sg.getRange(4,48).getFormula()==='=AU4+1','El calendario se corre una columna (empieza en AU) con sus fórmulas bien');
const P=global.PROTECCIONES.filter(p=>p.desc.startsWith('TRAZABILIDAD'));
ok(P.some(p=>p.a1.startsWith('AN6')&&p.aviso),'KG_EMITIDOS_A_FABRICACION queda protegida con aviso, como las demás automáticas');
ok(global.FORMATOS_CELDA['Cronograma!8,40']==='#,##0 "kg"'&&global.FONDOS['Cronograma']['5,40']==='#1f4e79','Formato kg y encabezado azul como el resto del bloque de Producción');
const comb=(sh,c)=>sh.merges.filter(m=>m.c===c).map(m=>m.r+'+'+m.nr).sort().join();
ok(comb(sg,40)===comb(sg,39)&&comb(sg,40)!=='','Celdas combinadas por subestructura igual que las demás: '+comb(sg,40));
const bG=(global.BORDES||[]).filter(b=>b.a1==='AL8:AT9'&&b.estilo==='SOLID_MEDIUM');
ok(bG.length>0,'Bordes por bloque sobre las 9 columnas (AL8:AT9)');
const foto=sh=>JSON.stringify([...sh.cells.entries()].map(([k,x])=>[k,x.v instanceof Date?+x.v:x.v,x.f]).sort());
const fG=foto(sg);eg=boton(G,{[IDS.G]:G,[IDS.L]:L},GB,'sincronizarFechasProduccion');boton(G,{[IDS.G]:G,[IDS.L]:L},GB,'sincronizarFechasProduccion');
ok(foto(sg)===fG&&sg.columnasInsertadas.length===insG0+1&&!/Completar/.test(eg.alertas[0]),'Presionar otra vez: no inserta nada más ni cambia datos');

console.log('— 3. Logística: «🔄 Sincronizar fechas de Galvanizado» agrega las columnas de Producción que le faltan');
let el=boton(L,{[IDS.L]:L,[IDS.G]:G},LB,'sincronizarFechasGalvanizado');
const L9=['FECHA_INICIO_PRODUCCION_PREVISTA','FECHA_FIN_PRODUCCION_PREVISTA','KG_EMITIDOS_A_FABRICACION','KG_RECIBIDOS_EN_NEGRO','%_RECEPCION_EN_NEGRO','FECHA_INICIO_ENTREGA_GALVANIZADO','FECHA_FIN_ENTREGA_GALVANIZADO','KG_ENTREGADOS_POR_GALVANIZADO','%_ENTREGA_GALVANIZADO'];
ok(/Completar/.test(el.alertas[0])&&el.alertas[0].split('\n').filter(x=>x.startsWith('•')).length===3,'Pide confirmación para 3 columnas: KG_EMITIDOS, KG_RECIBIDOS_EN_NEGRO y %_RECEPCION_EN_NEGRO');
ok(L9.every((h,i)=>enc(sl,38+i)===h)&&sl.columnasInsertadas.length===insL0+3,'Mismo bloque de 5 columnas de Producción que Galvanizado (AL…AP) y luego las 4 de Galvanizado (AQ…AT)');
ok(filaV(sl,9,38,9)==='07/11,15/11,3000,4000,1,17/11,22/11,4000,1','Barranquilla: 07/11 · 15/11 · 3.000 emitidos · 4.000 en negro · 100 % 🟢 · entrega Galvanizado 17/11–22/11 · 4.000 kg · 100 %');
ok(filaV(sl,12,38,9)==='02/11,Pendiente,1500,600,0.15,05/11,,1000,0.25','Bogotá: 02/11 · Pendiente · 1.500 emitidos · 600 en negro · 15 % 🟡 · entrega desde 05/11 · 1.000 kg · 25 %');
const pctG=(r,pesoG)=>Math.round(val(sg,r,41)/pesoG*100)/100;
ok(pctG(8,4000)===val(sl,9,42)&&pctG(10,4000)===val(sl,12,42)&&val(sl,6,42)===0,'El % de recepción de Logística es el mismo de Galvanizado (kg en negro ÷ peso de Galvanizado): 100 %, 15 %, 0 %');
ok(sl.cf.filter(x=>x.rangos[0].startsWith('AP6')).length===3&&sl.cf.filter(x=>x.rangos[0].startsWith('AT6')).length===3,'Semáforo con las mismas 3 reglas (rojo 0 · amarillo parcial · verde ≥ 100 %) en %_RECEPCION_EN_NEGRO y en %_ENTREGA_GALVANIZADO');
const reglaG=sg.cf.filter(x=>x.rangos[0].startsWith('AP6')).map(x=>x.f.replace(/AP6/g,'X')+x.bg).sort().join(),reglaL=sl.cf.filter(x=>x.rangos[0].startsWith('AP6')).map(x=>x.f.replace(/AP6/g,'X')+x.bg).sort().join();
ok(reglaG===reglaL,'Los colores del semáforo de recepción son idénticos en Galvanizado y Logística');
const PL=global.PROTECCIONES.filter(p=>p.desc.startsWith('TRAZABILIDAD'));
ok(['AN6','AO6','AP6'].every(a=>PL.some(p=>p.a1.startsWith(a)&&p.aviso)),'Las 3 columnas nuevas de Logística quedan protegidas con aviso (son de consulta)');
const fL=foto(sl);boton(L,{[IDS.L]:L,[IDS.G]:G},LB,'sincronizarFechasGalvanizado');el=boton(L,{[IDS.L]:L},LB,'sincronizarFechasGalvanizado');
ok(foto(sl)===fL&&/última sincronización automática/.test(el.alertas.slice(-1)[0]),'Repetir el botón (con y sin acceso a Galvanizado): mismo resultado, sin columnas nuevas');

console.log('— 4. Cambios en Producción llegan solos a las dos áreas');
hoja(BAQ,'NOVIEMBRE 2026').getRange(3,8).setValue(3600);hoja(BOG,'NOVIEMBRE 2026').getRange(6,10+21).setValue(400);
correrProduccion(BAQ,'BARRANQUILLA',P49);correrProduccion(BOG,'BOGOTÁ',P49);
ok(val(sg,8,40)===3600&&val(sl,9,40)===3600,'Producción cambia H de 3.000 a 3.600: Galvanizado y Logística muestran 3.600 sin presionar botones');
ok(val(sg,10,41)===1000&&val(sl,12,41)===1000&&val(sl,12,42)===0.25,'Bogotá entrega 400 kg más en negro: 1.000 kg y 25 % en las dos áreas');
ok(val(sg,8,45)===4000&&val(sg,8,43)==='17/11','Lo digitado por Galvanizado sigue intacto');
ok(sg.columnasInsertadas.length===insG0+1&&sl.columnasInsertadas.length===insL0+3,'Sin columnas extra');

console.log('— 5. KG EMITIDOS en varios meses: sin duplicar');
const F=cargar(P49,entorno({},null,{}),['emitidoTotal_']);
const M=(...a)=>{const o={};a.forEach((x,i)=>o[24300+i]=x);return o;};
ok(F.emitidoTotal_(M({h:33314,rep:4932,tiene:true},{h:28382,rep:7922,tiene:true}))===33314,'4119: nov 33.314 emitidos (4.932 reportados) → dic 28.382 = arrastre → total 33.314 (sumar daría 61.696)');
ok(F.emitidoTotal_(M({h:6172,rep:3871,tiene:true},{h:2301,rep:0,tiene:true}))===6172,'4106: nov 6.172 → dic 2.301 (arrastre) → total 6.172');
ok(F.emitidoTotal_(M({h:0,rep:0,tiene:true},{h:21910,rep:124,tiene:true}))===21910,'4146_1 (ejemplo del requerimiento): nov 0 → dic 21.910 → 21.910');
ok(F.emitidoTotal_(M({h:14000,rep:6100,tiene:true},{h:11438,rep:2526,tiene:true}))===17538,'3997: nov 14.000 (6.100 reportados, arrastre 7.900) → dic 11.438 = 7.900 + 3.538 nuevos → 17.538');
ok(F.emitidoTotal_(M({h:0,rep:0,tiene:true},{h:0,rep:0,tiene:false}))===0&&F.emitidoTotal_(M({h:0,rep:0,tiene:false}))===null,'H vacía en un mes no cambia el total; sin H en ningún mes → vacío');
ok(F.emitidoTotal_(M({h:17722,rep:3022,tiene:true},{h:10712,rep:1952,tiene:true}))===13734,'4081_2 BAQ: si Producción baja lo emitido (corrección), el total baja: 17.722 → 13.734');
// Integración: la misma O.P. en noviembre y diciembre
const base=JSON.parse(fs.readFileSync('v2_base.json'));base['DICIEMBRE 2026']=JSON.parse(JSON.stringify(base['NOVIEMBRE 2026']));
const BAQ2=new Spreadsheet(IDS.BAQ,base,'PROD BAQ 2 meses');
{const cr=BAQ2.getSheetByName('Cronograma');let f4=null;for(let r=6;r<=cr.getLastRow();r++){if(String(cr.getRange(r,2).getValue())==='4103')f4=r;if(f4&&String(cr.getRange(r,11).getValue())==='PRIORIDAD (6-10)'){cr.getRange(r,12).setValue(4000);break;}}
 for(let r=f4;r<f4+10;r++)if(String(cr.getRange(r,13).getValue()))cr.getRange(r,13).setValue('BARRANQUILLA');}
const nov=BAQ2.getSheetByName('NOVIEMBRE 2026'),dic=BAQ2.getSheetByName('DICIEMBRE 2026');
for(let d=1;d<=30;d++){nov.getRange(3,10+d).setValue(d<=4?250:0);dic.getRange(3,10+d).setValue(0);}
nov.getRange(3,8).setValue(3000);dic.getRange(3,8).setValue(2500);   // nov: 3.000 emitidos, 1.000 fabricados → dic: 2.000 de arrastre + 500 nuevos
const G3=area(IDS.G,'Galv 3',['Recepción Material','Galvanizado'],SUBS),L3=area(IDS.L,'Log 3',['Recepción de material','Embalaje','Cargue'],SUBS);
{const env=entorno({[IDS.BAQ]:BAQ2,[IDS.G]:G3,[IDS.L]:L3},BAQ2,{docProps:{PLANTA:'BARRANQUILLA'}});env.G.LockService=lock;env.G.SpreadsheetApp.flush=()=>{};cargar(P49,env,['sincronizarDiarioACronograma'],TRAZ_SRC).sincronizarDiarioACronograma();}
const t3=filaTraz(G3,'TRAZ_PRODUCCION_BARRANQUILLA','4103',2);
ok(t3[13]===3500,'O.P. en noviembre (3.000 emitidos, 1.000 fabricados) y diciembre (H = 2.500): total 3.500, no 5.500');

console.log('— 6. Instalación nueva (área sin columnas): bloque completo de 9 en cada plantilla');
const G4=area(IDS.G,'Galv 4',['Recepción Material','Galvanizado'],SUBS),L4=area(IDS.L,'Log 4',['Recepción de material','Embalaje','Cargue'],SUBS);
const t4={[IDS.BAQ]:BAQ,[IDS.BOG]:BOG,[IDS.G]:G4,[IDS.L]:L4};
{const env=entorno(t4,BAQ,{docProps:{PLANTA:'BARRANQUILLA'}});env.G.LockService=lock;env.G.SpreadsheetApp.flush=()=>{};cargar(P49,env,['sincronizarDiarioACronograma'],TRAZ_SRC).sincronizarDiarioACronograma();}
const e4=boton(G4,t4,GB,'sincronizarFechasProduccion');boton(L4,t4,LB,'sincronizarFechasGalvanizado');
const s4=hoja(G4,'Cronograma'),l4=hoja(L4,'Cronograma');
ok(G9.every((h,i)=>enc(s4,38+i)===h)&&L9.every((h,i)=>enc(l4,38+i)===h)&&/Se agregarán 9 columnas/.test(e4.alertas[0]),'Galvanizado y Logística nuevas: 9 columnas en el mismo orden');
ok(val(s4,8,40)===3600&&val(l4,9,40)===3600,'Y reciben los kg emitidos igual');

console.log('— 7. Filtro activo (lo que pasó en los archivos reales) y formato revisado en cada bloque (v1.3.1)');
const G5=area(IDS.G,'Galv 5',['Recepción Material','Galvanizado'],SUBS),L5=area(IDS.L,'Log 5',['Recepción de material','Embalaje','Cargue'],SUBS);
const t5={[IDS.BAQ]:BAQ,[IDS.BOG]:BOG,[IDS.G]:G5,[IDS.L]:L5};
const s5=hoja(G5,'Cronograma');s5.filtradas=[11];   // un filtro oculta la fila 11 (2.ª fila de PRIORIDAD (6-10) Bogotá)
{const env=entorno(t5,BAQ,{docProps:{PLANTA:'BARRANQUILLA'}});env.G.LockService=lock;env.G.SpreadsheetApp.flush=()=>{};cargar(P49,env,['sincronizarDiarioACronograma'],TRAZ_SRC).sincronizarDiarioACronograma();}
let e5=boton(G5,t5,GB,'sincronizarFechasProduccion');
const comb5=c=>s5.merges.filter(m=>m.c===c).map(m=>m.r).sort((a,b)=>a-b).join();
ok(comb5(40)==='6,8,12'&&/1 bloque\(s\) no se pudieron combinar porque la hoja tiene un FILTRO/.test(e5.alertas.slice(-1)[0]),'Con un filtro activo: combina todos los bloques que puede (6, 8, 12), y el aviso pide quitar el filtro para el que falta');
ok(global.FORMATOS_CELDA['Cronograma!12,40']==='#,##0 "kg"','El formato kg se aplica igual aunque haya filtro');
s5.filtradas=[];e5=boton(G5,t5,GB,'sincronizarFechasProduccion');
ok(comb5(40)==='6,8,10,12'&&!/FILTRO/.test(e5.alertas.slice(-1)[0]),'Sin el filtro, el siguiente botón combina el bloque que faltaba y ya no avisa');
for(let r=6;r<=13;r++)global.FORMATOS_CELDA['Cronograma!'+r+',40']='d/m/yyyy';   // algo deja la columna con formato de fecha
global.FORMATOS_CELDA['Cronograma!6,40']='#,##0 "kg"';                           // …menos en la fila 6
boton(G5,t5,GB,'sincronizarFechasProduccion');
ok(global.FORMATOS_CELDA['Cronograma!8,40']==='#,##0 "kg"'&&global.FORMATOS_CELDA['Cronograma!10,40']==='#,##0 "kg"','Si alguna subestructura queda con formato de fecha (aunque la fila 6 esté bien), la sincronización lo repara');
