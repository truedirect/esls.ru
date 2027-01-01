import { readFileSync as read, writeFileSync, mkdirSync, readdirSync, cpSync } from 'node:fs'
import path from 'node:path'
import { marked } from 'marked'

const base = (process.env.PAGES_URL || 'https://truedirect.github.io/esls.ru').replace(/\/$/, '')
const root = new URL(base+'/').pathname
const repo = 'https://github.com/truedirect/esls.ru'
const out = '_site/'
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const plain = s => s.replace(/<[^>]*>/g,' ').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[#|*`]/g,' ').replace(/ +/g,' ').trim()
function write(file, data) {
  mkdirSync(path.dirname(out+file),{recursive:true})
  writeFileSync(out+file,data)
}
const md = {}
for (const file of ['README.md',...['docs','catalog'].flatMap(dir =>
  readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.md')).map(f=>dir+'/'+f))])
  md[file] = read(file,'utf8')
const url = file => root + file.replace(/(^|\/)README\.md$/,'$1').replace(/\.md$/,'/')
const title = file => plain(md[file].split('\n')[0])
const data = Object.keys(md)
const search = []
const sitemap = []
const a = (href,text,cls='') => `<a class="${cls}" href="${esc(href)}">${text}</a>`
const doc = id => 'docs/'+id+'.md'
const cat = k => 'catalog/'+k+'/README.md'
const media = name => root+'assets/'+name
const svg = {}
function icon(name) {
  if (!svg[name]) svg[name] = read('web/icons/'+name+'.svg','utf8').trim().replace('<svg ', '<svg aria-hidden="true" focusable="false" class="tableads-icon" ')
  return svg[name]
}
const go = icon('arrow-right'), right = icon('caret-right'), glass = icon('magnifying-glass')
const groups = [
  ['Основы технологии','book-open',[
    ['how-it-works','Как работают электронные ценники'],
    ['why-esls','Преимущества ESLS для магазина'],
    ['3d-and-savings','Переоценка и экономия'],
    ['sectors','Решения по отраслям'],
    ['production','Производство и заказы OEM']
  ]],
  ['Программы и интеграции','plugs-connected',[
    ['sigma-retail','Возможности «Сигма-ретейл»'],
    ['1c-integration','Интеграция с 1С'],
    ['software-registration','Роспатент и реестр Минцифры']
  ]],
  ['Работа в магазине','toolbox',[
    ['mounting','Подбор крепежа и монтаж'],
    ['product-binding','Привязка ценника к товару'],
    ['price-check','Проверка цен на полке и кассе']
  ]]
]
const articles = groups.flatMap(g=>g[2])
const other = data.filter(f=>f.startsWith('docs/') && !articles.some(([id])=>doc(id)===f))
if (other.length) groups.push(['Другие статьи','books',other.map(f=>[f.slice(5,-3),title(f)])])
const families = [
 ['venus','VENUS','Электронные ценники','venus-42-384.webp'],
 ['jupiter','JUPITER','Полноцветные LCD-экраны','jupiter.png'],
 ['neptun','NEPTUN','Полочные экраны','neptun-960.webp'],
 ['accessories','Аксессуары','Крепёж и системы монтажа','rail.png']
]
const accessories = 'catalog/accessories/'
const sections = data.filter(f=>f.startsWith(accessories)&&f.endsWith('/README.md')&&f!==cat('accessories'))
const list = k=>data.filter(f=>f.startsWith('catalog/'+k+'/')&&!f.endsWith('/README.md'))
const intro = f => {
  const para = md[f].split(/\n\n+/).find(p=>/^[А-Яа-яЁёA-Za-z«0-9*]/.test(p.trim()) && p.length>37)
  const summary = plain(para||title(f)).replace(/\s+/g,' ').trim()
  const model = f.startsWith('catalog/')&&!f.endsWith('README.md') ? title(f).split(' — ')[0] : ''
  const text = model && !summary.startsWith(model) ? title(f) + '. ' + summary : summary
  if(text.length<=180)return text
  const sentence = text.slice(0,180).replace(/[^.!?]*$/,'').trim()
  return sentence.length>=72 ? sentence : text.slice(0,176).replace(/\s+\S*$/,'').replace(/[.,;:]$/,'')+'…'
}
const logo = a(root,`<img src="${media('logo.png')}" alt="ESLS" width="89" height="33"><span>База знаний</span>`,'brand')
const nav = [['','Главная'],['docs/','Статьи'],['catalog/','Каталог'],[accessories,'Аксессуары']]
function header(route) {
  const active = nav.filter(([part])=>route.startsWith(part)).at(-1)[0]
  return `<a class="jump" href="#main">К содержанию</a>
<header class="top"><div class="wrap topbar">${logo}
<nav id="nav" aria-label="Разделы">${nav.map(([part,n])=>`<a href="${root+part}"${part===active?' aria-current="page"':''}>${n}</a>`).join('')}</nav>
<div class="actions">${route?`<button class="find" data-search aria-label="Поиск по базе знаний">${glass}<span>Поиск</span></button>`:''}
${a('https://esls.ru/','esls.ru '+icon('arrow-up-right'),'external')}
<button class="burger" aria-label="Меню" aria-expanded="false" aria-controls="nav">${icon('list')}${icon('x')}</button></div></div></header>`
}
const modal = `<dialog id="finder" aria-label="Поиск по базе знаний"><form class="searchbox" role="search">${glass}<input type="search" placeholder="Статья, модель или артикул" aria-label="Введите запрос" autocomplete="off" maxlength="120"><button type="button" aria-label="Закрыть поиск" data-close>${icon('x')}</button></form>
<div class="results" aria-live="polite"></div></dialog>`
const footer = `<footer><div class="wrap">${logo}<div>${a('mailto:director@esls.ru','director@esls.ru')}${a(root+'sitemap.xml','Карта сайта XML')}${a(repo,'GitHub '+icon('arrow-up-right'))}${a('https://esls.ru/','Сайт ESLS '+icon('arrow-up-right'))}</div></div></footer>${modal}`
function breadcrumbs(route,h) {
  const parts=route.split('/').filter(Boolean)
  const names=['База знаний ESLS']
  for(let i=1;i<parts.length;i++){
    const prefix=parts.slice(0,i).join('/')
    names.push(prefix==='docs'?'Статьи':prefix==='catalog'?'Каталог':prefix===accessories.slice(0,-1)?'Аксессуары':title(prefix+'/README.md'))
  }
  names.push(h)
  return {'@type':'BreadcrumbList',itemListElement:names.map((name,i)=>({
    '@type':'ListItem',position:i+1,name,item:base+'/'+(i?parts.slice(0,i).join('/')+'/':'')
  }))}
}
function page(route,h,desc,content,kind,source='') {
  const canonical = base+'/'+route
  const is404 = route==='404.html'
  if (!is404) sitemap.push(canonical)
  const docTitle = route ? (h.includes('ESLS') ? h : h+' · ESLS') : 'Электронные ценники для магазинов — база знаний ESLS'
  const file = route+(is404?'':'index.html')
  const structured = { '@type':kind==='guide'?'TechArticle':kind==='item'?'WebPage':kind==='home'?'WebSite':'CollectionPage',name:h,url:canonical,description:desc,inLanguage:'ru'}
  if(kind==='item') {
    const img=md[source].match(/<img src="([^"]+)"/)
    if(img) structured.image=img[1]
    // The price shown on a display belongs to the sample goods, not the device.
    const sku=md[source].match(/^\| Артикул \| ([^|]+) \|/m)
    structured.about={'@type':'Thing',name:h.split(' — ')[0]}
    if(sku) structured.about.identifier=plain(sku[1].trim())
    structured.publisher={'@type':'Organization',name:'ESLS',url:'https://esls.ru/'}
  }
  if(kind==='guide') {
    structured.headline=h
    structured.author={'@type':'Organization',name:'ESLS',url:'https://esls.ru/'}
    structured.articleSection=groups.find(([, ,items])=>items.some(([id])=>doc(id)===source))?.[0]
    structured.hasPart=Array.from(content.matchAll(/<h2 id="(part-\d+)">([^<]+)<\/h2>/g),([,id,name])=>({'@type':'WebPageElement',name,url:canonical+'#'+id}))
    if(!structured.hasPart.length)delete structured.hasPart
    structured.publisher={'@type':'Organization',name:'ESLS',url:'https://esls.ru/'}
    structured.mainEntityOfPage=canonical
  }
  const graph=[structured]
  if(route && !is404) graph.push(breadcrumbs(route,h))
  write(file,`<!doctype html>
<html lang="ru" data-root="${root}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${kind==='home'?'<meta name="google-site-verification" content="sBjtWSUWjGpQgpEF4y-giiqVc6pDdChZIq5eYu8G7AA" />':''}
<title>${esc(docTitle)}</title><meta name="description" content="${esc(desc)}">
${is404?'<meta name="robots" content="noindex">':`<link rel="canonical" href="${esc(canonical)}">`}
<meta property="og:locale" content="ru_RU"><meta property="og:site_name" content="База знаний ESLS"><meta property="og:type" content="${kind==='guide'?'article':'website'}">
<meta property="og:title" content="${esc(docTitle)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${esc(structured.image||base+'/assets/venus.png')}"><meta property="og:url" content="${esc(canonical)}">
<meta name="theme-color" content="#092d40"><link rel="icon" href="${media('logo.png')}">
<link rel="preload" href="${media('inter-600.woff')}" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="${media('site.css')}"><script defer src="${media('app.js')}"></script>
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')}</script></head>
<body class="${kind}">${header(route)}<main id="main">${content}</main>${footer}</body></html>`)
  if(!is404)search.push({url:root+route,title:h,group:kind==='item'?(route.startsWith(accessories)?title(cat(route.split('/').slice(1,3).join('/'))):'Каталог'):kind==='guide'?'Статья':'Раздел',
    text:kind==='guide'||kind==='item'?plain(md[source].replace(/^# .*\n/,'')).replace(/\s+/g,' '):desc})
}
function library() {
  return `<div class="topics">${groups.map(([label,i,items])=>`<section><h3>${icon(i)}${label}</h3>${items.map(([id,short])=>a(url(doc(id)),esc(short)+right)).join('')}</section>`).join('')}</div>`
}
const cards = `<div class="cards">${families.map(([k,s,label,img])=>`<a href="${url(cat(k))}" class="card ${k}"><div class="visual"><img alt="" src="${media(img)}"></div><div class="card-caption"><b>${s}</b>${go}</div><span>${label}</span></a>`).join('')}</div>`
const crumbs = links=>`<nav class="crumbs" aria-label="Хлебные крошки">${[a(root,'Главная'),...links].join(right)}</nav>`
// Keep full articles on GitHub and esls.ru. Use the optional store photo on the card.
const blogLinks = readdirSync('blog').filter(name=>name.endsWith('.md')&&name!=='README.md').sort().map(name=>{
  const source=read('blog/'+name,'utf8')
  const heading=source.match(/^# (.+)$/m)?.[1]
  const slug=name.slice(0,-3)
  const original='https://esls.ru/'+slug+'/'
  if(!heading||!/^[a-z0-9][a-z0-9-]*$/.test(slug)||!source.includes(']('+original+')'))throw Error('Check blog article '+name)
  const photo=source.match(/^!\[([^\]\n]+)\]\((https:\/\/esls\.ru\/wp-content\/plugins\/esls-blog\/assets\/store-photos\/[a-z0-9-]+)-1056\.webp\)$/m)
  const thumbnail=photo ? `<img class="blog-photo" loading="lazy" decoding="async" width="576" height="324"
    src="${photo[2]}-576.webp" srcset="${photo[2]}-576.webp 576w, ${photo[2]}-1056.webp 1056w"
    sizes="(max-width: 960px) calc(90vw - 44px), (max-width: 1333px) calc(45vw - 53px), 547px" alt="${esc(photo[1])}">` : ''
  return a(original,thumbnail+'<h3>'+esc(heading)+'</h3><p>Читать на esls.ru</p>')
}).join('')
const home = `<section class="hero"><div class="wrap spotlight"><div class="welcome">
<h1>База знаний ESLS</h1><p>Как выбрать электронные ценники для магазина, подобрать крепёж и передавать цены из 1С на полку.</p>
<form class="hero-search" role="search">${glass}<input type="search" aria-label="Поиск по базе знаний" placeholder="Найти статью, модель или артикул" autocomplete="off" maxlength="120"><button type="submit" aria-label="Найти">${go}</button></form>
<div class="examples">Например ${['VENUS 29','1С','200025'].map(s=>`<button data-query="${s}">${s}</button>`).join('')}</div>
</div><div class="scene" aria-hidden="true"><div class="orbit"></div><div class="tag"><img src="${media('venus.png')}" fetchpriority="high" alt=""></div>${icon('wifi-high')}</div></div></section>
<div class="wrap"><section class="block"><div class="heading"><h2>Каталог оборудования</h2>${a(root+'catalog/','Весь каталог'+go)}</div>${cards}</section>
<section class="block articles"><div class="heading"><h2>Статьи и инструкции</h2>${a(root+'docs/','Все статьи'+go)}</div>${library()}</section>
<section class="block articles"><div class="heading"><h2>Практические примеры для магазина</h2>${a('https://esls.ru/questions/','Поиск по вопросам'+go)}</div>
<p>На участке полки шириной 90 мм ${a('https://esls.ru/price-tags/venus26/','VENUS 26')} занимает 85 мм. Для ${a('https://esls.ru/price-tags/venus29/','VENUS 29')} шириной 91,5 мм не хватит 1,5 мм даже без держателя. ${a('https://esls.ru/questions/kupit/','Как заказать образец для примерки')}</p>
<p>Для ${a('https://esls.ru/retail-media/','рекламы в магазине')} у стены достаточно одного экрана ${a('https://esls.ru/price-tags/jupiter101-1/','JUPITER 101')}. На острове между двумя проходами используйте двусторонний экран ${a('https://esls.ru/price-tags/jupiter101-2/','JUPITER 102')}.</p>
<p>Для пробной установки ${a(root+'catalog/venus/venus29/','сверьте размеры VENUS 29')} с полкой, ${a(root+'docs/sigma-retail/','проверьте цену на двух выкладках')} и ${a(root+'docs/production/','сравните расходы за первый год')}.</p>
<div class="reading">
${a('https://esls.ru/#live-gallery','<h3>С чего начать в магазине у дома</h3><p>Выберите одну полку и посмотрите, как разместить ценники на двух выкладках одного товара.</p>')}
${a('https://esls.ru/questions/supermarket/','<h3>Как выбрать ценник для супермаркета</h3><p>Примерьте десять ценников на полке 80 см и добавьте ещё два для промостойки. Проверьте количество перед отправкой письма.</p>')}
${a(root+'catalog/','<h3>Чем отличаются электронная бумага и ЖК-экран</h3><p>Выберите экран и сравните комплектацию для примерки, пилота и запуска магазина.</p>')}
${a('https://esls.ru/retail-media/#campaign','<h3>Как проверить начало и конец акции на кофе</h3><p>Переключите время показа и сравните объявление со скидкой на ценнике.</p>')}
${a('https://esls.ru/questions/cena/#model-prices','<h3>Сколько стоит один ценник</h3><p>Сравните ориентировочные цены с НДС для VENUS и JUPITER. Для полочной панели NEPTUN запросите расчёт.</p>')}
${a('https://esls.ru/questions/stoimost-vnedreniya/#turnkey','<h3>Что включить в смету под ключ</h3><p>Разделите стоимость оборудования, запуска и поддержки. Проверьте расходы за первый год в учебной смете на 5 000 мест.</p>')}
${a(root+'docs/3d-and-savings/','<h3>Как проверить смену цены</h3><p>Сравните две выкладки кофе и оцените, сколько времени займёт проверка цен на полке.</p>')}
${a('https://esls.ru/pricing/','<h3>Как запросить расчёт</h3><p>Начните с одного отдела или пришлите готовое предложение для сравнения.</p>')}
${a('https://esls.ru/cases/komandor/','<h3>Как выглядят ценники в магазине «Командор»</h3><p>Рассмотрите фотографии полок и запустите короткое видео из торгового зала.</p>')}
${a('https://esls.ru/cases-example/#results','<h3>Как измерить эффект</h3><p>Сравните время и расходы на печать для 100 замен на полке.</p>')}
</div></section>
<section class="block articles"><div class="heading"><h2>Блог ESLS</h2>${a(repo+'/tree/main/blog','Статьи на GitHub'+icon('arrow-up-right'))}</div>
<p>${a('https://esls.ru/blog/','Открыть все статьи на esls.ru'+go)} В блоге можно искать по теме и переходить к моделям и инструкциям.</p>
<nav aria-label="Рубрики блога ESLS"><ul>
<li>${a('https://esls.ru/category/technologies/','Технологии')} — как проверить обмен с 1С, подобрать экран и крепление, сравнить расходы и оценить окупаемость.</li>
<li>${a('https://esls.ru/category/russian-retail/','Российский опыт')} — опыт «Пятёрочки», «Магнита» и «Перекрёстка» и проверка цен в отделе.</li>
<li>${a('https://esls.ru/category/world-retail/','Мировой опыт')} — США, Франция и Сингапур.</li>
</ul></nav>
<div class="reading">${blogLinks}</div></section>
<section class="assist"><div><h2>Подобрать оборудование</h2><p>Пришлите модель ценника, размеры и фото края полки. Для интеграции укажите конфигурацию учётной системы.</p></div>${a('mailto:director@esls.ru','Написать в ESLS'+icon('arrow-up-right'),'action')}</section></div>`
page('','База знаний ESLS','Электронные ценники, экраны, крепёж и программы ESLS. Инструкции для магазина, технические характеристики и интеграция с 1С.',home,'home')
page('docs/','Электронные ценники — инструкции для магазина','Руководства ESLS по выбору оборудования, программному обеспечению, переоценке и работе на полке.',`<div class="wrap">${crumbs(['Статьи'])}<h1>Электронные ценники — инструкции для магазина</h1>${library()}<h2>Все материалы</h2><div class="reading">${groups.flatMap(g=>g[2]).map(([id])=>{const f=doc(id);return a(url(f),`<h3>${esc(title(f))}</h3><p>${esc(intro(f))}</p>`)}).join('')}</div></div>`,'library')

function flow(src) {
  const labels = Object.fromEntries([...src.matchAll(/([A-Z])\["([^"]+)"\]/g)].map(m=>[m[1],esc(m[2])]))
  if (!labels.A || !labels.E) throw Error('Unknown flow')
  const sequence = keys=>keys.map(k=>`<span>${labels[k]}</span>`).join(go)
  return `<figure class="flow"><figcaption>${labels.A}</figcaption><div>${sequence(labels.G?['B','C','D','E']:['B','D','E'])}</div><div>${sequence(labels.G?['F']:['C'])}</div>${labels.G?`<strong>${labels.G}</strong>`:''}</figure>`
}
function render(f) {
  const heads = []
  let src=md[f].replace(/^# .*\n/,'').trim()
  if (/^\[(Каталог ESLS|Аксессуары|Весь каталог|База знаний)\]/.test(src)) src=src.slice(src.indexOf('\n')).trim()
  let html = marked.parse(src)
    .replace(/<a href="([^"]*\.md)(#[^"]*)?"/g,(_,dest,hash)=>{
      if(dest.includes(':'))return `<a href="${dest}${hash||''}"`
      const file=path.posix.normalize(path.posix.join(path.dirname(f),dest))
      if(!(file in md))throw Error(f+' → '+file)
      return `<a href="${url(file)}${hash||''}"`
    })
    .replace(/<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g,(_,s)=>flow(s.replaceAll('&quot;','"')))
    .replace(/<h2>(.*?)<\/h2>/g,(_,s)=>{
      const id='part-'+(heads.length+1)
      heads.push(a('#'+id,s.replace(/<[^>]*>/g,'')))
      return `<h2 id="${id}">${s}</h2>`
    })
    .replaceAll('<table>','<div class="scroll" tabindex="0" role="region" aria-label="Таблица"><table>').replaceAll('</table>','</table></div>')
    .replace(/<p>(<a href="https:\/\/esls\.ru\/[^"]+"><img [^\n]+)<\/p>/g,'<div class="photos">$1</div>')
  if(html.includes('language-mermaid'))throw Error('Diagram not rendered')
  return {html,heads}
}
function side(file,guide) {
  const row = (f,s)=>a(url(f),esc(s),file===f?'here':'')
  const nav = guide ? groups.map(([name,i,items])=>`<b>${name}</b>${items.map(([id,s])=>row(doc(id),s)).join('')}`).join('') :
    `<b>Оборудование</b>${row('catalog/README.md','Все серии')}${families.map(([k,s])=>row(cat(k),s)).join('')}`+
    (file.startsWith(accessories)?`<b>Крепёж</b>${sections.map(f=>row(f,title(f))).join('')}`:
    !file.startsWith('catalog/README')?`<b>Модели</b>${list(file.split('/')[1]).map(f=>row(f,title(f).split(' — ')[0])).join('')}`:'')
  return `<aside class="side"><nav aria-label="В разделе">${nav}</nav></aside>`
}
for(const f of data.filter(f=>f!=='README.md')) {
  const h=title(f), r=url(f).slice(root.length), guide=f.startsWith('docs/'), index=f.endsWith('/README.md')
  const {html,heads}=render(f)
  const links=[]
  if(guide) links.push(a(root+'docs/','Статьи'))
  else {
    links.push(f==='catalog/README.md'?'Каталог':a(root+'catalog/','Каталог'))
    const parts=f.split('/')
    for(let i=2;i<parts.length;i++) {
      const parent=parts.slice(0,i).join('/')+'/README.md'
      const s=i===2?families.find(x=>x[0]===parts[1])?.[1]:title(parent)
      links.push(f===parent?esc(s):a(url(parent),esc(s)))
    }
    if(!index)links.push(esc(h.split(' — ')[0]))
  }
  const tools=`<div class="tools"><button data-link>${icon('link')}<span>Скопировать ссылку</span></button><button data-print>${icon('printer')}Печать</button></div>`
  const filter=f===cat('accessories')?`<label class="filter">${glass}<input type="search" placeholder="Артикул или наименование" aria-label="Фильтр по артикулу или названию"><output></output></label>`:''
  const inner=filter?html.replace(/(<div class="scroll"[^>]*><table>)(?![\s\S]*<table>)/,filter+'$1'):html
  const toc=heads.length>1?`<aside class="toc"><b>На этой странице</b>${heads.join('')}</aside>`:''
  const article=`<div class="wrap">${crumbs(links)}<div class="layout">${side(f,guide)}
  <article><h1>${esc(h)}</h1>${tools}<div class="prose">${inner}</div>
  <div class="end">${a(guide?root+'docs/':url(path.posix.join(path.dirname(index?path.dirname(f):f),'README.md')),icon('arrow-left')+(guide?'Все статьи':'К разделу'))}
  ${a(repo+'/blob/main/'+f,'Открыть в GitHub'+icon('arrow-up-right'))}</div></article>${toc}</div></div>`
  page(r,h,intro(f),article,guide?'guide':index?'list':'item',f)
}
page('404.html','Страница не найдена','Перейдите к поиску по базе знаний ESLS.',`<div class="wrap missing"><p>404</p><h1>Страница не найдена</h1><button class="action" data-search>${glass} Искать в базе знаний</button> ${a(root,'На главную')}</div>`,'missing')
write('search.json',JSON.stringify(search))
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+sitemap.map(u=>'<url><loc>'+esc(u)+'</loc></url>').join('\n')+'</urlset>')
cpSync('web/assets',out+'assets',{recursive:true})
const routes = new Set(search.map(item=>item.url))
if(routes.size!==data.length+1)throw Error('Duplicate route')
const titles = new Set(), descriptions = new Set(), edges = new Map()
const mapped = new Set(sitemap)
if (mapped.size!==routes.size || sitemap.length!==routes.size) throw Error('Duplicate or missing sitemap entries')
const navigation = new Map()
let checked=0
for(const route of routes){
  const markup=read(out+route.slice(root.length)+'index.html','utf8')
  if((markup.match(/<h1>/g)||[]).length!==1||markup.includes('undefined'))throw Error('Invalid page '+route)
  for(const [set,pattern] of [[titles,/<title>(.*?)<\/title>/],[descriptions,/<meta name="description" content="([^"]+)"/]]){
    const value=markup.match(pattern)?.[1]
    if(!value||set.has(value))throw Error('Empty or repeated metadata '+route+' '+value)
    set.add(value)
  }
  if(!markup.includes('rel="canonical" href="'+base+'/'+route.slice(root.length)+'"')||markup.includes('content="noindex"'))throw Error('Invalid canonical or robots '+route)
  if (!mapped.has(base+'/'+route.slice(root.length))) throw Error('Missing sitemap entry '+route)
  const links = new Set()
  for (const [,href] of markup.matchAll(/<a\b[^>]*\shref="([^"]+)"/gi)) {
    const dest = new URL(href.replaceAll('&amp;', '&'), base+'/'+route.slice(root.length))
    if (dest.hostname==='esls.ru' && /^\/(?:3dworld|3d-store)(?:\/|$)/i.test(dest.pathname))
      throw Error('Retired store link on '+route)
    if (dest.origin===new URL(base).origin && routes.has(dest.pathname)) links.add(dest.pathname)
  }
  navigation.set(route,links)
  const body=markup.match(/<div class="prose">([\s\S]*?)<div class="end">/)?.[1]||''
  edges.set(route,new Set([...body.matchAll(/href="([^"]+)"/g)].map(m=>m[1])))
  for(const [,dest] of markup.matchAll(/href="([^"]+)"/g)){
    if(!dest.startsWith('/')||dest.startsWith(root+'assets/'))continue
    if(dest===root+'sitemap.xml')continue
    if(!routes.has(dest.split('#')[0]))throw Error(route+' → '+dest)
    checked++
  }
}
// A route listed only in the sitemap or search index cannot be reached via the HTML menu.
const reachable = new Set([root])
for (const route of reachable) for (const dest of navigation.get(route)) reachable.add(dest)
for (const route of routes) if (!reachable.has(route)) throw Error('Unlinked from home '+route)
console.log(reachable.size+' routes reachable from home and present in sitemap')
const guides = search.filter(p=>p.group==='Статья')
const products = data.filter(f=>f.startsWith('catalog/')&&!f.endsWith('/README.md')).map(url)
function hasProduct(node) {
  if (!node || typeof node!=='object') return false
  const types = [].concat(node['@type'] || [])
  return types.some(t=>/(^|[:/])(Product|ProductGroup|IndividualProduct|ProductModel)\/?$/.test(t)) ||
    Object.values(node).some(hasProduct)
}
for(const product of products){
  const html=read(out+product.slice(root.length)+'index.html','utf8')
  const json=html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1]
  const graph=JSON.parse(json)['@graph']
  const pages=graph.filter(node=>node['@type']==='WebPage')
  if(pages.length!==1||!pages[0].about?.name||hasProduct(graph))
    throw Error('Expected a reference page for '+product)
  if(!guides.some(g=>edges.get(g.url).has(product)&&edges.get(product).has(g.url)))
    throw Error('Missing two-way article link for '+product)
}
console.log(products.length+' product pages with reciprocal links')
console.log(routes.size+' pages, '+checked+' internal links checked')

