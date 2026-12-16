// Prueba · App «Producción diaria» con producción externa (Playwright). Antes (respaldo) vs ahora.
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const fs = require('fs'), path = require('path');
const DIR = '/home/claude/torre-de-control/web/torre_de_control_v2', VIEJA = '/home/claude/respaldos/externa/app.html';
const CHART = '/tmp/chartjs/package/dist/chart.umd.js';
let ok = 0, mal = 0; const chk = (c, m) => { if (c) { ok++; console.log('  ✔ ' + m); } else { mal++; console.log('  ✘ ' + m); } };
const f = (d, m, y) => ('0' + d).slice(-2) + '/' + ('0' + m).slice(-2) + '/' + y;
function datos(conExt) {
  const P = [];
  const add = (op, n, dias, plan, real, ext) => dias.forEach((d, i) => P.push({ fecha: f(d, 12, 2026), op, subId: op + '_' + n, sub: 'Sub ' + n, proyecto: 'Proyecto ' + op, cliente: 'C', comercial: 'Ana', linea: 'LINEA', real: real[i], plan, planta: 'BOGOTÁ', ext: conExt ? (ext ? ext[i] : 0) : undefined }));
  add('4600', 1, [1, 2, 3], 1000, [1000, 1000, 1000], [500, 500, 1000]);   // 10.000 kg: 3.000 interna + 2.000 externa (dic)
  add('4601', 1, [2, 3], 500, [0, 0], [2000, 1000]);                         // toda afuera
  add('4602', 1, [1, 4], 800, [800, 900], null);                             // toda adentro
  const T = [['4600', 'Sub 1', 10000], ['4601', 'Sub 1', 3000], ['4602', 'Sub 1', 2000]].map(([op, s, kg]) => ({ op, area: 'PRODUCCION', subEstructura: s, pesoKgSub: kg, tarea: 'Kg Fabricados', sede: 'BOGOTÁ' }));
  return { P, T };
}
(async () => {
  const b = await chromium.launch(), errs = [];
  const abrir = async (archivo, conExt) => {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    p.on('pageerror', e => errs.push(path.basename(archivo) + ': ' + e.message));
    await p.clock.setFixedTime(new Date('2026-12-05T12:00:00-05:00'));
    await p.route('**/*', r => { const u = r.request().url();
      if (u.includes('chart.umd')) return r.fulfill({ path: CHART, contentType: 'application/javascript' });
      if (u.startsWith('file://')) return r.continue();
      return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });
    const html = fs.readFileSync(archivo, 'utf8');
    const tmp = path.join(DIR, '_prueba_' + path.basename(archivo)); fs.writeFileSync(tmp, html);
    await p.goto('file://' + tmp); await p.waitForTimeout(800);
    const { P, T } = datos(conExt);
    await p.evaluate(([P, T]) => { state.produccion = P; state.tareas = T; state.tareasTodas = T; state.ops = []; currentOP = 'all'; currentSub = 'all';
      try { document.getElementById('loadingOverlay').style.display = 'none'; } catch (e) {}
      showPage('produccion', document.querySelector('.nav-item')); prodMesesSel = ['2026-12']; renderProduccion(); }, [P, T]);
    fs.unlinkSync(tmp);
    return p;
  };
  const leer = p => p.evaluate(() => {
    const t = i => (document.getElementById(i) || {}).textContent;
    const ch = charts.chartProdDiaria;
    return { real: t('prodKgReal'), realDesc: t('prodKgRealDesc'), plan: t('prodKgPlan'), cumpl: t('prodCumpl'), prom: t('prodProm'), proy: t('prodProy'),
      int: t('prodKgInt'), ext: t('prodKgExt'), pct: t('prodPctExt'), pend: t('prodKgPend'),
      ds: ch.data.datasets.map(d => ({ l: d.label, st: d.stack, d: d.data.slice(0, 5) })), apilado: !!(ch.options.scales.x.stacked && ch.options.scales.y.stacked),
      th: [...document.querySelectorAll('#page-produccion thead th')].map(x => x.textContent),
      filas: [...document.querySelectorAll('#prodTablaBody tr')].map(tr => [...tr.children].map(td => td.textContent)),
      top: document.getElementById('prodTopOps').textContent };
  });
  console.log('Sin producción externa: igual que antes');
  const v = await leer(await abrir(VIEJA, false)), n0 = await leer(await abrir(path.join(DIR, 'app.html'), false));
  chk(v.real === n0.real && v.plan === n0.plan && v.cumpl === n0.cumpl && v.prom === n0.prom && v.proy === n0.proy, 'mismos indicadores (kg, plan, cumplimiento, promedio, proyección): ' + n0.real + ' · ' + n0.cumpl);
  chk(JSON.stringify(v.ds.find(d => d.l === 'Real').d) === JSON.stringify(n0.ds.find(d => d.l === 'Interna').d), 'mismas barras por día');
  chk(v.filas.length === n0.filas.length && v.filas.every((f, i) => { const g = n0.filas[i].slice(); g.splice(6, 1); return JSON.stringify(f) === JSON.stringify(g); }), 'misma tabla (más la columna Externa)');
  console.log('\nCon producción externa');
  const n = await leer(await abrir(path.join(DIR, 'app.html'), true));
  chk(n.int === '4.700 kg' || n.int === '4,700 kg', 'Kg internos: ' + n.int);
  chk(n.ext === '5.000 kg' || n.ext === '5,000 kg', 'Kg externos: ' + n.ext);
  chk(/9[.,]700 kg/.test(n.real) && /interna \+ externa/.test(n.realDesc), 'KG Fabricados del mes = interna + externa: ' + n.real);
  chk(n.pct === '51.5%', 'participación externa: ' + n.pct);
  chk(/5[.,]300 kg/.test(n.pend), 'pendientes por fabricar: (10.000 − 5.000) + (3.000 − 3.000) + (2.000 − 1.700) = ' + n.pend);
  chk(n.apilado && n.ds.find(d => d.l === 'Interna').st === 'real' && n.ds.find(d => d.l === 'Externa').st === 'real' && n.ds.find(d => d.l === 'Planeado').st === 'plan', 'barras apiladas: interna + externa (planeado aparte)');
  chk(JSON.stringify(n.ds.find(d => d.l === 'Externa').d.slice(0, 4)) === JSON.stringify([500, 2500, 2000, 0]), 'barra externa por día: ' + n.ds.find(d => d.l === 'Externa').d.slice(0, 4).join(', '));
  chk(n.th.includes('Externa mes') && n.th.includes('Interna mes'), 'tabla: columnas Interna mes y Externa mes');
  const f01 = n.filas.find(r => r[0] === '4601');
  chk(f01 && /3[.,]000/.test(f01[6]) && f01[5] === '0' && /100%/.test(f01[11]), 'O.P toda afuera: interna 0, externa 3.000, avance 100 %');
  chk(/OP 4600/.test(n.top), 'O.P con más kilos usa el total fabricado');
  chk(!errs.length, 'sin errores en la página' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log('\n→ ' + ok + ' ok / ' + mal + ' fallas');
})();
