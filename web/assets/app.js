'use strict'
const $ = (s, scope=document) => scope.querySelector(s)
const root = document.documentElement.dataset.root
const dialog = $('#finder'), input = $('input',dialog), results = $('.results')
const burger = $('.burger')
function menu(on) {
  burger.setAttribute('aria-expanded',String(on))
  $('#nav').classList.toggle('open',on)
}
burger.onclick=()=>menu(burger.getAttribute('aria-expanded')!=='true')
document.addEventListener('click',e=>{if(!e.target.closest('.topbar'))menu(false)})
function clean(s) {
  return s.toLowerCase().replace(/венус/g,'venus').replace(/юпитер/g,'jupiter').replace(/нептун/g,'neptun').replace(/сигма[ -]?ритейл/g,'сигма ретейл').replace(/1[ -]?с/g,'1с').replace(/ё/g,'е').replace(/1c/g,'1с').replace(/(\d)[,.](?=\d)/g,'$1').replace(/[^а-яa-z0-9]+/g,' ').trim()
}
let index, fetchIndex, active=-1
const compact = s=>clean(s).replaceAll(' ','')
function load(){
  return fetchIndex ||= fetch(root+'search.json').then(res=>{
    if(!res.ok)throw Error(res.status)
    return res.json()
  }).then(list=>index=list.map(item=>({...item,key:compact(item.title),body:compact(item.group+ ' '+item.text)})))
    .catch(()=>{fetchIndex=null;results.textContent='Не удалось загрузить поиск. Повторите попытку.'})
}
function draw(){
  if(!index)return
  const value=clean(input.value),q=compact(value),terms=value.split(' ')
  active=-1
  const targets = [
    [/^(купитьэлектронныеценники|электронныеценникикупить|eslценники|электронныеценникицена)$/, 'catalog/'],
    [/^(электронныеценникидлямагазинов|электронныеценники|цифровыеценники|электронныйценник|какработаютэлектронныеценники|esl)$/, 'docs/how-it-works/'],
    [/^(электронныйценникдлясупермаркета|электронныеценникидлясупермаркета)$/, 'docs/why-esls/'],
    [/^(по|программноеобеспечение)дляэлектронныхценников$/, 'docs/sigma-retail/']
  ]
  const best = targets.find(([pattern])=>pattern.test(q))?.[1]
  const found = !q?index.filter(p=>/\/(how-it-works|1c-integration|venus29|price-check|sigma-retail|mounting)\/$/.test(p.url)):
    index.map(p=>{
      if(best && p.url===root+best)return {p,score:1000}
      if(!terms.every(x=>p.key.includes(x)||p.body.includes(x)))return null
      let score=(p.key===q?150:p.key.startsWith(q)?105:p.key.includes(q)?90:p.body.includes(q)?18:0)
      for(const word of terms)if(p.key.includes(word))score+=15
      if(p.url.endsWith('/1c-integration/')&&q==='1с')score+=200
      return {p,score}
    }).filter(Boolean).sort((a,b)=>b.score-a.score||a.p.title.length-b.p.title.length).map(e=>e.p)
  results.replaceChildren()
  const info=document.createElement('div')
  info.textContent=!value?'Быстрые переходы':found.length?'Найдено страниц — '+found.length:'Ничего не найдено. Попробуйте название серии или артикул.'
  results.append(info)
  for(const item of found){
    const a=document.createElement('a'),subtitle=document.createElement('small')
    a.href=item.url
    subtitle.textContent=item.group
    a.append(subtitle,document.createTextNode(item.title))
    results.append(a)
  }
  results.scrollTop=0
}
async function show(value=''){
  menu(false)
  if(!dialog.open)dialog.showModal()
  input.value=value
  input.focus()
  if(!index)results.textContent='Загрузка…'
  await load()
  draw()
}
document.querySelectorAll('[data-search],[data-query]').forEach(b=>b.onclick=()=>show(b.dataset.query))
const hero=$('.hero-search')
if(hero){
  const field=$('input',hero)
  field.onfocus=()=>void load()
  field.oninput=()=>{if(field.value)show(field.value)}
  hero.onsubmit=e=>{e.preventDefault();show(field.value)}
  dialog.addEventListener('close',()=>{field.value='';field.blur()})
}
dialog.onclick=e=>{if(e.target===dialog||e.target.closest('[data-close]'))dialog.close()}
input.oninput=draw
$('form',dialog).onsubmit=e=>{e.preventDefault(); const el=$('.selected',results)||$('a',results);if(el)location.assign(el.href)}
input.onkeydown=e=>{
  const links=results.querySelectorAll('a')
  if(!links.length||!['ArrowDown','ArrowUp'].includes(e.key))return
  e.preventDefault()
  links[active]?.classList.remove('selected')
  active=e.key==='ArrowUp'?(active<=0?links.length-1:active-1):(active+1)%links.length
  links[active].classList.add('selected')
  links[active].scrollIntoView({block:'nearest'})
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')menu(false)
  if(((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')||(e.key==='/'&&!e.target.matches('input,textarea'))){
    e.preventDefault()
    if(!dialog.open)show()
  }
})
const filter=$('.filter')
if(filter){
  const field=$('input',filter),rows=[...filter.nextElementSibling.querySelectorAll('tbody tr')]
  field.oninput=()=>{
    const terms=clean(field.value).split(' ')
    let n=0
    for(const row of rows){
      row.hidden=!terms.every(t=>compact(row.textContent).includes(t))
      if(!row.hidden)n++
    }
    $('output',filter).textContent=n+' / '+rows.length
  }
  field.oninput()
}
const copy=$('[data-link]')
if(copy){
  copy.onclick=async()=>{
    try{
      await navigator.clipboard.writeText(location.href)
      $('span',copy).textContent='Ссылка скопирована'
      setTimeout(()=>$('span',copy).textContent='Скопировать ссылку',2200)
    }catch{window.prompt('Ссылка на страницу',location.href)}
  }
  $('[data-print]').onclick=()=>window.print()
}
const headings=[...document.querySelectorAll('.prose h2')]
if($('.toc')){
  function update(){
    const current=headings.filter(h=>h.getBoundingClientRect().top<145).at(-1)
    for(const el of document.querySelectorAll('.toc a'))el.classList.toggle('active',current?.id===el.hash.slice(1))
  }
  window.addEventListener('scroll',update,{passive:true})
  update()
}
