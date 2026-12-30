// Prueba · App «Producción diaria» con PLANEACIÓN EXTERNA y ESPECIAL + filtro «Tipo de fabricación» (Playwright).
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const fs = require('fs'), path = require('path');
const DIR = '/home/claude/torre-de-control/web/torre_de_control_v2', VIEJA = '/home/claude/respaldos/planeacion/app.html';
const CHART = '/tmp/chartjs/package/dist/chart.umd.js';
let ok = 0, mal = 0; const chk = (c, m) => { if (c) { ok++; console.log('  ✔ ' + m); } else { mal++; console.log('  ✘ ' + m); } };
const f = (d, m, y) => ('0' + d).slice(-2) + '/' + ('0' + m).slice(-2) + '/' + y;
function datos(conPlan) {
  const P = [], add = (op, d, o) => P.push(Object.assign({ fecha: f(d, 12, 2026), op, subId: op + '_1', sub: 'Sub 1', proyecto: 'Proyecto ' + op, cliente: 'C', comercial: 'Ana', linea: 'LINEA', planta: 'BOGOTÁ',
    real: 0, plan: 0, ext: 0, esp: 0 }, o, conPlan ? {} : { planExt: undefined, planEsp: undefined }));
  // 4600 (10.000 kg): las tres categorías planeadas y fabricadas (externa y especial también con plan futuro)
  add('4600', 1, { real: 1000, plan: 1000, ext: 500, planExt: 400 }); add('4600', 2, { real: 1000, plan: 1000, ext: 500, esp: 500, planExt: 400 });
  add('4600', 3, { real: 2000, plan: 1000, ext: 1000, esp: 1000, planExt: 400, planEsp: 500 });
  add('4600', 8, { planEsp: 500 }); add('4600', 10, { planExt: 1000 });
  // 4601 (3.000 kg): fabricación especial sin planeación especial
  add('4601', 2, { plan: 500, esp: 2000 }); add('4601', 3, { plan: 500, esp: 1000 });
  // 4602 (2.000 kg): solo interna · 4603 (5.000 kg): solo planeación externa, sin fabricación
  add('4602', 1, { real: 800, plan: 800 }); add('4602', 4, { real: 900, plan: 800 });
  add('4603', 3, { planExt: 600 });
  const T = [['4600', 10000], ['4601', 3000], ['4602', 2000], ['4603', 5000]].map(([op, kg]) => ({ op, area: 'PRODUCCION', subEstructura: 'Sub 1', pesoKgSub: kg, tarea: 'Kg Fabricados', sede: 'BOGOTÁ' }));
  return { P: P.filter(r => conPlan || r.real || r.plan || r.ext || r.esp), T };
}
(async () => {
  const b = await chromium.launch(), errs = [];
  const abrir = async (archivo, conPlan) => {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    p.on('pageerror', e => errs.push(path.basename(archivo) + ': ' + e.message));
    await p.clock.setFixedTime(new Date('2026-12-05T12:00:00-05:00'));
    await p.route('**/*', r => { const u = r.request().url();
      if (u.includes('chart.umd')) return r.fulfill({ path: CHART, contentType: 'application/javascript' });
      if (u.startsWith('file://')) return r.continue();
      return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });
    const tmp = path.join(DIR, '_prueba_' + path.basename(archivo)); fs.writeFileSync(tmp, fs.readFileSync(archivo, 'utf8'));
    await p.goto('file://' + tmp); await p.waitForTimeout(800);
    const { P, T } = datos(conPlan);
    await p.evaluate(([P, T]) => { state.produccion = P; state.tareas = T; state.tareasTodas = T; state.ops = []; currentOP = 'all'; currentSub = 'all';
      try { document.getElementById('loadingOverlay').style.display = 'none'; } catch (e) {}
      showPage('produccion', document.querySelector('.nav-item')); prodMesesSel = ['2026-12']; renderProduccion(); }, [P, T]);
    fs.unlinkSync(tmp);
    return p;
  };
  const leer = (p, tipo) => p.evaluate(tipo => {
    const sel = document.getElementById('prodTipo'); if (sel && tipo) { sel.value = tipo; renderProduccion(); }
    const t = i => (document.getElementById(i) || {}).textContent, ch = charts.chartProdDiaria;
    return { real: t('prodKgReal'), realDesc: t('prodKgRealDesc'), plan: t('prodKgPlan'), cumpl: t('prodCumpl'), cumplDesc: t('prodCumplDesc'), prom: t('prodProm'), proy: t('prodProy'), pend: t('prodKgPend'),
      int: t('prodKgInt'), intD: t('prodIntDesc'), ext: t('prodKgExt'), extD: t('prodExtDesc'), esp: t('prodKgEsp'), espD: t('prodEspDesc'),
      ds: ch.data.datasets.map(d => ({ l: d.label, st: d.stack, d: d.data.slice(0, 10), bg: d.backgroundColor })),
      th: [...document.querySelectorAll('#prodTablaHead th')].map(x => x.textContent),
      filas: [...document.querySelectorAll('#prodTablaBody tr')].map(tr => [...tr.children].map(td => td.textContent)),
      sem: charts.chartProdSemanal.data.datasets[1].data, top: document.getElementById('prodTopOps').textContent };
  }, tipo);
  console.log('Datos sin planeación externa / especial (como hoy): mismos indicadores que la versión anterior');
  const v = await leer(await abrir(VIEJA, false)), n0 = await leer(await abrir(path.join(DIR, 'app.html'), false));
  chk(['real', 'plan', 'cumpl', 'prom', 'proy', 'pend', 'int', 'ext', 'esp'].every(k => v[k] === n0[k]), 'KG fabricados, planeados, cumplimiento, promedio, proyección, pendientes y kg por categoría iguales: ' + n0.real + ' · ' + n0.plan + ' · ' + n0.cumpl);
  chk(JSON.stringify(v.sem) === JSON.stringify(n0.sem), 'planeado semanal igual');
  console.log('\nCon planeación en las tres categorías (hoy = 5/12)');
  const p = await abrir(path.join(DIR, 'app.html'), true), n = await leer(p);
  chk(/12[.,]200 kg/.test(n.real) && /9[.,]400 kg/.test(n.plan), 'total fabricado 12.200 · total planeado 9.400 (interna 5.600 + externa 2.800 + especial 1.000)');
  chk(n.cumpl === '154%' && /\+4[.,]300 kg vs plan a la fecha/.test(n.cumplDesc), 'cumplimiento general a la fecha 154 % (12.200 / 7.900: no cuenta lo planeado para días futuros)');
  chk(/5[.,]700 kg/.test(n.int) && /plan 5[.,]600 kg · cumpl\. 102%/.test(n.intD), 'interna: real 5.700 · plan 5.600 · cumplimiento 102 %');
  chk(/2[.,]000 kg/.test(n.ext) && /plan 2[.,]800 kg · cumpl\. 111%/.test(n.extD), 'externa: real 2.000 · plan 2.800 · cumplimiento a la fecha 111 % (2.000 / 1.800)');
  chk(/4[.,]500 kg/.test(n.esp) && /plan 1[.,]000 kg · cumpl\. 900%/.test(n.espD), 'especial: real 4.500 · plan 1.000 · 900 % (se conserva > 100 %)');
  chk(/7[.,]800 kg/.test(n.pend), 'pendientes = peso − lo fabricado (lo planeado no cuenta): ' + n.pend);
  const L = n.ds.map(d => d.l + ':' + d.st).join(',');
  chk(L.startsWith('Interna:real,Externa:real,Especial:real,Plan interna:plan,Plan externa:plan,Plan especial:plan'), 'gráfica: columna Real apilada (3 categorías) y columna Planeado apilada (3 planeaciones)');
  const ds = l => n.ds.find(d => d.l === l);
  chk(JSON.stringify(ds('Plan externa').d) === JSON.stringify([400, 400, 1000, 0, 0, 0, 0, 0, 0, 1000]) && JSON.stringify(ds('Plan especial').d.slice(0, 8)) === JSON.stringify([0, 0, 500, 0, 0, 0, 0, 500]), 'planeación externa y especial por día');
  chk(ds('Plan externa').bg === 'rgba(79,155,232,.35)' && ds('Plan especial').bg === 'rgba(181,126,220,.38)' && ds('Externa').bg === '#4f9be8' && ds('Especial').bg === '#b57edc', 'colores: azul (externa) y morado (especial), su planeación en tono claro');
  chk(n.th.join('|').includes('Interna real / plan|Externa real / plan|Especial real / plan|Total real / plan|Diferencia|Acum. total|Peso sub.|Avance'), 'tabla: una columna por categoría (real / plan · cumplimiento) + total, sin sobrecargar');
  const fl = op => n.filas.find(r => r[0] === op);
  chk(/4[.,]000 \/ 3[.,]000102%|4[.,]000 \/ 3[.,]000133%/.test(fl('4600')[4]) && /2[.,]000 \/ 2[.,]200167%/.test(fl('4600')[5]) && /1[.,]500 \/ 1[.,]000300%/.test(fl('4600')[6]),
    '4600: interna 4.000/3.000 · externa 2.000/2.200 (167 % a la fecha) · especial 1.500/1.000 (300 % a la fecha) · ' + fl('4600').slice(4, 7).join(' | '));
  chk(/7[.,]500/.test(fl('4600')[9]) && /75%/.test(fl('4600')[11]), '4600: acumulado 7.500 y avance 75 % (lo planeado no suma)');
  chk(/3[.,]000 \/ 0sin plan a la fecha/.test(fl('4601')[6]), 'fabricación sin planeación (4601): «sin plan a la fecha», sin dividir entre 0');
  chk(fl('4603') && /0 \/ 6000%/.test(fl('4603')[5]) && fl('4603')[9] === '0', 'planeación sin fabricación (4603): 0 / 600 → 0 %, acumulado 0');
  console.log('\nFiltro «Tipo de fabricación»');
  const x = await leer(p, 'ext');
  chk(/2[.,]000 kg/.test(x.real) && /2[.,]800 kg/.test(x.plan) && x.cumpl === '111%', 'Producción externa: fabricado 2.000 · planeado 2.800 · cumplimiento a la fecha 111 %');
  chk(x.ds.map(d => d.l).join() === 'Externa,Plan externa,Acum. real,Acum. plan', 'gráfica: solo externa real vs plan');
  chk(x.filas.map(r => r[0]).sort().join() === '4600,4603' && x.th.join('|').includes('Externa real / plan|Diferencia') && !x.th.join().includes('Total real'), 'tabla: solo O.P con externa y solo su columna');
  chk(/OP 4600/.test(x.top) && !/OP 4602/.test(x.top), 'OP con más kilos: solo externa');
  const e = await leer(p, 'esp');
  chk(/4[.,]500 kg/.test(e.real) && /1[.,]000 kg/.test(e.plan) && e.cumpl === '900%' && e.filas.length === 2, 'Fabricación especial: 4.500 / 1.000 · 900 % · 2 filas');
  const i = await leer(p, 'int');
  chk(/5[.,]700 kg/.test(i.real) && /5[.,]600 kg/.test(i.plan) && i.cumpl === '102%' && i.ds[0].l === 'Interna', 'Producción interna: 5.700 / 5.600 · 102 %');
  const a = await leer(p, 'all');
  chk(a.real === n.real && a.cumpl === n.cumpl, 'Todas las categorías vuelve al total');
  console.log('\nOtros filtros, varios meses y paginador');
  const r1 = await p.evaluate(() => { currentOP = '4603'; renderProduccion(); const o = [document.getElementById('prodKgExt').textContent, document.getElementById('prodExtDesc').textContent, document.querySelectorAll('#prodTablaBody tr').length]; currentOP = 'all'; renderProduccion(); return o; });
  chk(r1[0] === '—' && /plan 600 kg · cumpl\. 0%/.test(r1[1]) && r1[2] === 1, 'filtro de O.P (4603): externa sin real, plan 600, 0 %');
  const r2 = await p.evaluate(() => { state.produccion.push(Object.assign({}, state.produccion[0], { fecha: '20/11/2027'.replace('2027', '2026'), real: 0, plan: 0, ext: 300, esp: 0, planExt: 250, planEsp: 0 }));
    prodMesesSel = ['2026-11', '2026-12']; document.getElementById('prodTipo').value = 'ext'; renderProduccion(); return [document.getElementById('prodKgReal').textContent, document.getElementById('prodKgPlan').textContent]; });
  chk(/2[.,]300 kg/.test(r2[0]) && /3[.,]050 kg/.test(r2[1]), 'varios meses (nov + dic), externa: real 2.300 · plan 3.050');
  const r3 = await p.evaluate(() => { document.getElementById('prodPageSize').value = '20'; goToProdPage(1); return document.getElementById('prodCount').textContent; });
  chk(/Mostrando 1–2 de 2/.test(r3), 'paginador: ' + r3);
  chk(!errs.length, 'sin errores en la página' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log('\n→ ' + ok + ' ok / ' + mal + ' fallas');
})();
