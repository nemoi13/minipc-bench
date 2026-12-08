const text = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const option = (value, label) => '<option value="'+text(value)+'">'+text(label)+'</option>';

export function directory(c, devices, metrics, mode, brand) {
  const t = c.tx;
  const sections = [
    {key:'mini', title:t('Мини-ПК','Mini PCs'), desc:t('Сравните процессоры, графику и результаты бенчмарков.', 'Compare processors, graphics and benchmark scores.')},
    {key:'nas', title:t('Сетевые хранилища NAS','Network storage (NAS)'), desc:t('Подберите NAS по отсекам SATA, слотам M.2, процессору, памяти и штатной ОС.', 'Choose a NAS by SATA bays, M.2 slots, processor, memory and operating system.')},
    {key:'das', title:t('Внешние хранилища DAS','Direct-attached storage (DAS)'), desc:t('Корпуса для накопителей с прямым подключением к компьютеру.', 'Drive enclosures that connect directly to a computer.')}
  ];
  const section = sections.find(entry => entry.key === mode);
  const compare = mode === 'compare';
  const heading = brand ? t('Каталог ','Catalog · ')+brand.name : compare ? t('Сравнение моделей', 'Compare models') : section ? section.title : t('Мини-ПК и NAS', 'Mini PCs and NAS');
  const intro = section ? section.desc : brand ? t('Характеристики и результаты тестов устройств '+brand.name+' в каталоге MiniPC Bench.','Specifications and benchmark results for '+brand.name+' devices in the MiniPC Bench catalog.') : compare ? t('Конфигурации, характеристики и результаты тестов рядом.', 'Configurations, specifications and benchmark results side by side.') : t('Выберите модели, чтобы сопоставить характеристики и результаты тестов.', 'Select models to compare their specifications and benchmark results.');
  if (section) devices = devices.filter(d => d.ff === section.key);
  const list = devices.map(d => ({
    image:d.image ? c.img(d.image) : c.asset(d.ff+'-placeholder.svg'), placeholder:!d.image, slug:d.slug, name:d.name, brand:d.brand, type:d.ff, demo:d.demo,
    cpu:d.cpu, gpu:d.gpu, ram:d.ram, ramType:d.ramType, ramMax:d.ramMax,
    soldered:d.ramSoldered, ssd:d.ssd, storage:d.storage, ports:d.ports, ecc:d.ecc, reviews:d.reviews, usb4:d.usb4, oculink:d.oculink,
    nasOs:d.nasOs==='barebone-no-os'?t('Без ОС (barebone)','No OS (barebone)'):d.nasOs, bays:d.bays, lan:d.lan, lanG:d.lanG, tdp:d.tdp, temp:d.temp, specs:d.specUrl, cpuRef:d.cpuRef, cpuRefUrl:d.cpuRefUrl,
    bench:d.bench, sources:d.sources, kinds:d.src, contexts:d.contexts, url:c.href('device',d.slug)
  }));
  const metricList = metrics.map(m=>({key:m.k, name:t(m.ru,m.en), unit:m.u}));
  const json = JSON.stringify({list,metrics:metricList,mode}).replace(/</g,'\\u003c');
  const pool=devices.filter(d=>!d.demo && (!section || d.ff===mode));
  const coverage=m=>pool.filter(d=>d.bench[m.key]!=null).length;
  const ranked=metricList.filter(m=>coverage(m)>0).sort((a,b)=>coverage(b)-coverage(a));
  const meter = '<label>'+t('Сортировать по тесту','Rank by benchmark')+'<select id="metric">'+ranked.map(m=>option(m.key,m.name+' ('+coverage(m)+')')).join('')+option('',t('Характеристики','Specifications'))+'</select></label>';
  const filters = '<div class="index-tools '+(mode==='das'?'storage-tools':'')+'"><label>'+t('Поиск','Search')+'<input type="search" id="model-query" placeholder="'+(mode==='das'?t('Модель или бренд','Model or brand'):t('Модель, CPU или GPU','Model, CPU or GPU'))+'"></label><label>'+t('Тип','Type')+'<select id="form-factor">'+option('',t('Все устройства','All devices'))+option('mini',t('Мини-ПК','Mini PC'))+option('nas','NAS')+option('das','DAS')+'</select></label><label>'+t('Бренд','Brand')+'<select id="maker">'+option('',t('Все','All'))+[...new Set(devices.filter(d=>!d.demo && (!section || d.ff===mode)).map(d=>d.brand).filter(Boolean))].sort().map(b=>option(b,b)).join('')+'</select></label><label>'+t('ОЗУ от, ГБ','Min RAM, GB')+'<input id="min-ram" type="number" min="0" placeholder="0"></label>'+meter+'</div>';
  const nasModels = list.filter(d=>d.type==='nas' && !d.demo);
  function nasSelect(id,label,entries) {
    return `<label>${label}<select id="${id}">${option('',t('Все','All'))}${entries.map(([v,l])=>option(v,l)).join('')}</select></label>`;
  }
  const values = key => [...new Set(nasModels.map(d=>d[key]).filter(v=>v!=null && v!==''))].sort((a,b)=>String(a).localeCompare(String(b),c.lang,{numeric:true})).map(v=>[v,v]);
  const nasFilters = mode==='nas' ? `<div class="index-tools nas-tools"><label>${t('Поиск','Search')}<input type="search" id="model-query" placeholder="${t('Модель или бренд','Model or brand')}"></label>
    ${nasSelect('maker',t('Бренд','Brand'),values('brand'))}
    ${nasSelect('nas-bays',t('Отсеки SATA','SATA bays'),values('bays'))}
    ${nasSelect('nas-m2',t('Слоты M.2','M.2 slots'),[['yes',t('Есть M.2','Has M.2')],...values('ssd')])}
    ${nasSelect('nas-cpu',t('Процессор','Processor'),values('cpu'))}
    <label>${t('ОЗУ от, ГБ','Min RAM, GB')}<input id="min-ram" type="number" min="0" placeholder="0"></label>
    ${nasSelect('nas-os',t('Штатная ОС','Standard OS'),[...values('nasOs'),['unknown',t('Нет данных','Unknown')]])}</div>` : '';
  const choice = '<div class="pick-bar"><span id="selected-label" aria-live="polite"></span><a id="open-compare" class="btn pri" href="'+c.href('compare')+'">'+t('Сравнить','Compare')+'</a><button class="btn" id="reset-choice">'+t('Очистить выбор','Clear selection')+'</button></div>';
  const contents = compare ? '<a class="btn" href="'+c.href('home')+'">'+t('Выбрать модели','Choose models')+'</a><div id="side-by-side" class="data-scroll"></div>' : (nasFilters || filters)+'<div class="index-options"><span id="matches" aria-live="polite"></span>'+(devices.some(d=>d.demo)?'<label><input type="checkbox" id="show-demo"> '+t('Показать демомодели','Include demo models')+'</label>':'')+(mode==='nas'?'':'<a href="'+c.href('advanced')+'">'+t('Расширенный подбор','Advanced filters')+'</a>')+'</div><div class="data-scroll"><table class="model-grid"><thead id="model-head"></thead><tbody id="model-list"></tbody></table></div>'+choice;
  const home = mode === 'home';
  const results = home ? pool.filter(d => d.ff === 'mini' && d.bench.cb23 > 0)
    .sort((a, b) => b.bench.cb23 - a.bench.cb23).slice(0, 3) : [];
  const chart = results.length ? `<aside class="bench-feature"><h2>Cinebench R23</h2>
    <p>${t('Многоядерный тест · баллы', 'Multi-core test · points')}</p>
    <ol>${results.map(d => `<li><a href="${c.href('device', d.slug)}"><span>${text(d.name)}</span><strong>${d.bench.cb23.toLocaleString(c.lang)}</strong></a>
    <div aria-hidden="true" class="track"><i style="width:${100 * d.bench.cb23 / results[0].bench.cb23}%"></i></div></li>`).join('')}</ol>
    <a class="chart-link" href="${c.href('compare')}?ids=${results.map(d=>d.slug).join(',')}">${t('Сравнить эти модели', 'Compare these models')} →</a></aside>` : '';
  const label = brand ? '<a href="'+c.href('brand',brand.slug)+'">'+t('О бренде','Brand profile')+' · '+text(brand.name)+'</a>' : 'MiniPC Bench';
  const banner = home ? `<header class="bench-cover"><div class="cover-copy"><h1>${t('Мини-ПК и NAS<br><em>в тестах</em>', 'Mini PCs and NAS<br><em>on the bench</em>')}</h1>
    <p>${t('Сравнивайте компактные компьютеры по реальным замерам. В каждой карточке — конфигурация, доступные тесты и ссылки на источники.', 'Compare compact computers using measured performance. Each profile brings together the configuration, available tests and sources.')}</p>
    <a class="cover-button" href="#browse">${t('Подобрать устройство', 'Find a device')} ↓</a></div>${chart}</header>
    <h2 id="browse" class="browse-heading">${t('Какое устройство ищете?', 'Which device are you looking for?')}</h2>` :
    `<header class="section-cover"><p class="eyebrow">${label}</p><h1>${text(heading)}</h1><p class="lead">${text(intro)}</p></header>`;
  if (home || (mode==='catalog' && !brand)) {
    const links = sections.map(entry => {
      const count = pool.filter(d => d.ff === entry.key).length;
      return `<a class="tile category-link" href="${c.href(entry.key)}"><img class="category-art" src="${c.asset(entry.key+'-placeholder.svg')}" alt=""><b>${entry.title}</b><span>${entry.desc}</span><strong>${t('В каталоге', 'In catalog')} · ${count} →</strong></a>`;
    }).join('');
    const legacy = home ? '' : `<script>const id=new URLSearchParams(location.search).get('cmp');const route=new Map(${JSON.stringify(list.map(d=>[d.slug,c.href(d.type)]))});if(route.has(id))location.replace(route.get(id)+'?cmp='+encodeURIComponent(id));</script>`;
    return {title:heading+' | MiniPC Bench',desc:intro,data:legacy,body:`<section class="wrap index-page">${banner}<div class="tiles category-links">${links}</div></section>`};
  }
  return {title:heading+' | MiniPC Bench',desc:intro,body:'<section class="wrap index-page">'+banner+contents+'<noscript>'+t('Для интерактивного сравнения включите JavaScript.','Enable JavaScript for interactive comparisons.')+'</noscript></section>',data:'<script type="application/json" id="directory-data">'+json+'</script><script src="'+c.asset('directory.js')+'?v=thumb1" defer></script>'};
}
