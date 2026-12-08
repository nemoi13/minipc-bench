(() => {
  const payload=document.querySelector('#directory-data');
  if (!payload) return;
  const {list,metrics,mode}=JSON.parse(payload.textContent);
  const $=id=>document.getElementById(id);
  const t=(ru,en)=>document.documentElement.lang==='ru'?ru:en;
  const params=new URLSearchParams(location.search);
  const byId=new Map(list.map(d=>[d.slug,d]));
  let saved=[];
  try { saved=JSON.parse(localStorage.getItem('mpb-cmp')||'[]'); } catch {}
  const requested=params.has('ids')?params.get('ids').split(','):Array.isArray(saved)?saved:[];
  if(params.get('cmp')) requested.push(params.get('cmp'));
  const selected=new Set(requested.filter(id=>byId.has(id)));
  function remember(){
    try{localStorage.setItem('mpb-cmp',JSON.stringify([...selected]));}catch{}
  }
  function node(tag,value){
    const el=document.createElement(tag);
    if(value!=null) el.textContent=value;
    return el;
  }
  function link(label,target){
    const el=node('a',label); el.href=target; return el;
  }
  const fmt=v=>v==null||v===''?'—':typeof v==='boolean'?(v?t('Да','Yes'):t('Нет','No')):typeof v==='number'?v.toLocaleString(document.documentElement.lang):v;
  function thumbnail(d){
    const img=node('img');
    img.src=d.image;
    img.alt=d.placeholder?t('Иллюстрация категории','Category illustration'):d.name;
    img.loading='lazy';
    img.className='model-thumb';
    return img;
  }
  function measurement(d,key) {
    const cell=node('td');
    const val=d.bench[key];
    if(val==null){cell.textContent='—';return cell;}
    const url=d.sources?.[key];
    cell.append(url?link(fmt(val),url):node('b',fmt(val)));
    const note=d.contexts?.[key];
    if(note)cell.append(node('small',note));
    if(d.kinds?.[key]==='ext')cell.append(node('small',t('Внешний тест','External test')));
    return cell;
  }
  if(mode==='compare'){
    const ids=[...selected], target=$('side-by-side');
    if(ids.length<2){target.append(node('p',t('Выберите хотя бы две модели в каталоге.','Select at least two models in the catalog.')));return;}
    const table=node('table'); table.className='model-grid comparison-grid';
    const head=table.createTHead().insertRow();head.append(node('th',t('Параметр','Specification')));
    ids.forEach(id=>{const d=byId.get(id),cell=node('th');cell.append(thumbnail(d),link(d.name+(d.demo?' · DEMO':''),d.url));head.append(cell);});
    const body=table.createTBody();
    const measured=metrics.filter(m=>ids.some(id=>byId.get(id).bench[m.key]!=null));
    if(!measured.length){
      const cell=body.insertRow().insertCell();
      cell.colSpan=ids.length+1;
      cell.textContent=t('Для выбранных моделей результаты бенчмарков пока не добавлены.','Benchmark results have yet to be added for these models.');
    }
    measured.forEach(m=>{const row=body.insertRow();row.append(node('th',m.name+' · '+m.unit));ids.forEach(id=>row.append(measurement(byId.get(id),m.key)));});
    const fields=[['nasOs',t('Штатная ОС','Standard OS')],['cpu','CPU'],['gpu','GPU'],['ram','RAM, GB'],['ramType',t('Тип ОЗУ','Memory type')],['ramMax',t('Предел ОЗУ, ГБ','Maximum RAM, GB')],['ecc', 'ECC'],['ports',t('Интерфейсы','Interfaces')],['soldered',t('Распаянная память','Soldered memory')],['storage',t('Накопитель','Storage')],['ssd',t('Слоты M.2 для SSD','M.2 SSD slots')],['bays',t('Отсеки SATA','SATA bays')],['lan',t('Сеть','Network')],['lanG','GbE'],['usb4','USB4'],['oculink','OCuLink'],['tdp','TDP, W'],['temp','CPU, °C']];
    fields.filter(([key])=>ids.some(id=>byId.get(id)[key]!=null && byId.get(id)[key]!=='' )).forEach(([key,label])=>{const row=body.insertRow();row.append(node('th',label));ids.forEach(id=>row.append(node('td',fmt(byId.get(id)[key]))));});
    const sourceRow=body.insertRow();
    sourceRow.append(node('th',t('Источники','Sources')));
    ids.forEach(id=>{
      const d=byId.get(id), cell=node('td');
      if(d.specs)cell.append(link(t('Характеристики','Specifications'),d.specs));
      for(const r of d.reviews || []){
        if(r.url===d.specs)continue;
        if(cell.childNodes.length)cell.append(node('br'));
        cell.append(link(t('Обзор','Review'),r.url));
      }
      if(!cell.childNodes.length)cell.textContent='—';
      sourceRow.append(cell);
    });
    if(ids.some(id=>byId.get(id).cpuRef!=null)){
      const row=body.insertRow();
      row.append(node('th',t('Справочно · средний CPU Mark процессора','Reference · average CPU Mark for processor')));
      ids.forEach(id=>{const d=byId.get(id),cell=node('td');cell.append(d.cpuRefUrl?link(fmt(d.cpuRef),d.cpuRefUrl):node('span',fmt(d.cpuRef)));row.append(cell);});
    }
    target.append(table);return;
  }
  const nas=mode==='nas';
  const das=mode==='das';
  if(['mini','das'].includes(mode)){$('form-factor').value=mode;$('form-factor').disabled=true;}
  if(params.has('cmp'))remember();
  const compareBase=$('open-compare').getAttribute('href');
  function controls(){
    $('selected-label').textContent=t('Выбрано моделей: ','Selected models: ')+selected.size;
    const action=$('open-compare');
    if(selected.size>=2)action.href=compareBase+'?ids='+encodeURIComponent([...selected].join(','));
    else action.removeAttribute('href');
    action.setAttribute('aria-disabled',String(selected.size<2));
    $('reset-choice').disabled=!selected.size;
  }
  function matchesNas(d){
    const bays=$('nas-bays').value, m2=$('nas-m2').value, cpu=$('nas-cpu').value, os=$('nas-os').value;
    return (!bays || d.bays===Number(bays)) && (!m2 || (m2==='yes' ? d.ssd>0 : d.ssd===Number(m2)))
      && (!cpu || cpu===d.cpu) && (!os || (os==='unknown' ? !d.nasOs : os===d.nasOs));
  }
  function draw(){
    const key=$('metric')?.value, m=metrics.find(entry=>entry.key===key);
    const term=$('model-query').value.trim().toLowerCase(),ram=Number($('min-ram').value)||0;
    const devices=list.filter(d=>
      (!d.demo||$('show-demo')?.checked)&&(nas ? d.type==='nas' : (!$('form-factor').value||d.type===$('form-factor').value))&&
      (!$('maker').value||d.brand===$('maker').value)&&(!ram||d.ram>=ram)&&
      (!nas || (matchesNas(d))) &&
      [d.name,d.brand,d.cpu,d.gpu].join(' ').toLowerCase().includes(term));
    devices.sort((a,b)=>(b.bench[key]??-1)-(a.bench[key]??-1)||a.name.localeCompare(b.name));
    const hdr=node('tr');
    [t('Выбор','Select'),t('Модель','Model'),...(nas?[t('Отсеки SATA','SATA bays'),'M.2','CPU','RAM',t('Штатная ОС','Standard OS'),t('Сеть','Network')]:das?[t('Накопители','Drives'),'M.2',t('Отсеки SATA','SATA bays'),t('Подключение','Connection')]:['CPU',nas?t('Накопители','Drives'):'GPU',nas?t('Сеть','Network'):'RAM',m?m.name+' · '+m.unit:nas?'RAM':t('Сеть','Network')])].forEach(s=>hdr.append(node('th',s)));
    $('model-head').replaceChildren(hdr);
    const rows=devices.map(d=>{
      const row=node('tr'),cell=node('td'),box=node('input');
      box.type='checkbox';box.checked=selected.has(d.slug);box.setAttribute('aria-label',d.name);
      box.onchange=()=>{if(box.checked)selected.add(d.slug);else selected.delete(d.slug);remember();controls();};
      cell.append(box);row.append(cell);
      const model=node('td');model.append(thumbnail(d),link(d.name,d.url),node('small',d.demo?'DEMO':d.type==='mini'?t('Мини-ПК','Mini PC'):d.type.toUpperCase()));
      const ramLabel=d.ram==null?fmt(d.ramType):fmt(d.ram)+' GB';
      if(nas){
        const memory=[d.ram==null?'':fmt(d.ram)+' GB',d.ramType].filter(Boolean).join(' ');
        row.append(model,...[d.bays,d.ssd,d.cpu,memory,d.nasOs||t('Нет данных','Unknown'),d.lan].map(v=>node('td',fmt(v))));
        return row;
      }
      if(das){row.append(model,...[d.storage,d.ssd,d.bays,d.ports].map(v=>node('td',fmt(v))));return row;}
      row.append(model,node('td',fmt(d.cpu)),node('td',fmt(nas?d.storage:d.gpu)),
        node('td',nas?fmt(d.lan||d.lanG):ramLabel),m?measurement(d,key):node('td',nas?ramLabel:fmt(d.lan)));
      return row;
    });
    $('matches').textContent=t('Моделей: ','Models: ')+rows.length;
    if(m)$('matches').textContent+=t(' · с результатом: ',' · with a score: ')+devices.filter(d=>d.bench[key]!=null).length;
    if(!rows.length){const tr=node('tr'),td=node('td',t('Подходящих моделей пока нет.','No matching models yet.'));td.colSpan=hdr.children.length;tr.append(td);rows.push(tr);}
    $('model-list').replaceChildren(...rows);controls();
  }
  ['model-query','form-factor','maker','min-ram','metric','show-demo','nas-bays','nas-m2','nas-cpu','nas-os'].forEach(id=>$(id)?.addEventListener('input',draw));
  $('reset-choice').onclick=()=>{selected.clear();remember();draw();};
  draw();
})();
