const $ = selector => document.querySelector(selector);
const burst = Array.from({length:48}, (_,i)=>{
  const angle = Math.PI*i/24, radius = i%2 ? 43 : 50;
  return `${50+radius*Math.cos(angle)}% ${50+radius*Math.sin(angle)}%`;
});
document.documentElement.style.setProperty('--burst',`polygon(${burst})`);
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
$('#privacy').onclick = () => $('#info').showModal();
document.querySelectorAll('.close').forEach(button => button.onclick = () => button.parentElement.close());
$('#upload').onclick = $('#choose').onclick = () => {
  $('#guide').close();
  $('#file').click();
};

const categories = [
  ['Просмотры', /^(watchhistory|videobrowsinghistory|videoviewinghistory|viewinghistory|историяпросмотров)$/],
  ['Лайки', /^(likelist|likedvideos|likes|списоклайков|понравившиесявидео)$/],
  ['В избранном', /^(favou?ritevideos|favou?ritevideolist|избранныевидео)$/],
  ['Комментарии', /^(comments|commentslist|commenthistory|комментарии)$/],
  ['Поделились видео', /^(sharehistory|sharelist|историяпубликацийссылок)$/],
  ['Поисковые запросы', /^(searchhistory|searches|историяпоиска)$/],
  ['Новые подписки', /^(followinglist|following|подписки)$/]
];
function analyze(data){
  const counts = {}, days = {}, hours = {};
  function visit(node, category, depth){
    if(!node || typeof node !== 'object' || depth>10) return;
    if(Array.isArray(node)){
      if(!category) return;
      for(const row of node){
        const date = row?.Date ?? row?.date ?? row?.Time ?? row?.DateTime ?? row?.['Дата'];
        const match = /^(\d{4}-\d\d-\d\d)(?:[ T](\d\d):)?/.exec(date);
        if(!match || !Number.isFinite(Date.parse(match[1]))) continue;
        counts[category] ??= 0;
        const [,day,hour] = match;
        if(!day.startsWith('2026-')) continue;
        counts[category]++;
        if(category==='Просмотры'){
          days[day] = (days[day]||0)+1;
          if(Number(hour)<24) hours[hour] = (hours[hour]||0)+1;
        }
      }
      return;
    }
    for(const [key,value] of Object.entries(node)){
      const clean = key.toLowerCase().replace(/[\s_-]/g,'');
      const found = categories.find(([,pattern])=>pattern.test(clean));
      visit(value,found?.[0] || category,depth+1);
    }
  }
  visit(data,null,0);
  const username=data?.Profile?.['Profile Information']?.ProfileMap?.Username;
  return {counts,days,hours,username:typeof username==='string'?username.replace(/^@/,'').slice(0,24):''};
}

async function load(file){
  if(!file) return;
  const status = $('#status');
  if(!/\.json$/i.test(file.name)){
    status.textContent='Выбери JSON-файл. Если у тебя ZIP, сначала распакуй архив.';
    return;
  }
  status.textContent='Собираем итоги…';
  try{
    const stats = analyze(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));
    if(!Object.keys(stats.counts).length){
      status.textContent='Не нашли историю активности TikTok. Проверь, что выбрана полная выгрузка JSON.';
    }else if(!Object.values(stats.counts).some(Boolean)){
      status.textContent='В этой выгрузке нет активности за 2026 год.';
    }else start(stats);
  }catch{
    status.textContent='Не удалось прочитать файл. Проверь формат JSON и попробуй ещё раз.';
  }
}
$('#file').onchange = e => {
  load(e.target.files[0]);
  e.target.value='';
};
document.ondragover = e => {
  e.preventDefault();
  if(!$('#home').hidden) document.body.classList.add('drag');
};
document.ondragleave = e => { if(!e.relatedTarget) document.body.classList.remove('drag') };
document.ondrop = e => {
  e.preventDefault();
  document.body.classList.remove('drag');
  if(!$('#home').hidden) load(e.dataTransfer.files[0]);
};

const format = n => n.toLocaleString('ru-RU');
const peak = map => Object.entries(map).sort((a,b)=>b[1]-a[1])[0];
const plurals=new Intl.PluralRules('ru');
function quantity(n,one,few,many){
  return `${format(n)} ${{one,few,many}[plurals.select(n)]}`;
}
function caption(key,n,counts){
  const likes=counts['Лайки'], saved=counts['В избранном'], shares=counts['Поделились видео'];
  switch(key){
    case 'Лайки':
      return [n>1000?'Сердца оптом':'Попало прямо в сердце',
        `Столько лайков от тебя.`+(saved?` ${likes>saved?'Лайков больше, чем сохранений':'Сохранений не меньше, чем лайков'}. ${likes>saved?'Не всё любимое нужно уносить с собой.':'Коллекционер внутри тебя побеждает.'}`:' Каждое сердечко — маленькое «ещё такого, пожалуйста».')];
    case 'В избранном':
      return [n>=100?'Архивариус ленты':'Спрятано на потом',
        `В избранное попало ${quantity(n,'видео','видео','видео')}. `+(n>=100?`По 10 роликов за вечер — и на пересмотр уйдёт ${quantity(Math.ceil(n/10),'вечер','вечера','вечеров')}.`:'Маленькая капсула времени из любимых роликов.')];
    case 'Комментарии':
      return [shares && n>shares?'Микрофон у тебя':'Голос из комментариев',
        `Твой вклад в обсуждения — ${quantity(n,'комментарий','комментария','комментариев')}. `+(shares && n>shares?'Чаще пишешь под видео, чем отправляешь их друзьям.':n>=100?'Уже хватит на отдельную ленту из твоих реплик.':'Иногда одного сердечка мало.')];
    case 'Поделились видео':
      return [saved && n>saved?'Это надо видеть всем':'«Смотри, это мы»',
        `Столько раз за год в ход пошла кнопка «Поделиться».`+(saved && n>saved?` Отправок на ${format(n-saved)} больше, чем сохранений.`:' У кого-то в чате есть личная лента рекомендаций от тебя.')];
    case 'Поисковые запросы':
      return [n>=300?'Детектив рекомендаций':'А если поискать?',
        `В истории ${quantity(n,'запрос','запроса','запросов')}. `+(n>=300?'Алгоритм предлагает, а расследование ведёшь ты.':'Иногда проще спросить у TikTok.')];
    case 'Новые подписки':
      return [n>=50?'Кастинг в твою ленту':'В кругу своих',
        `За год — ${quantity(n,'новая подписка','новые подписки','новых подписок')}. `+(n>=50?'Для всех этих авторов нужна целая афиша.':'У каждого теперь есть место в твоей ленте.')];
  }
}
let slides=[], index=0, demo=false;
function start({counts,days,hours,username}, sample=false){
  demo=sample;
  slides=[];
  index=0;
  const rows=[];
  function stat(icon,title,value,subtitle){
    slides.push([title,value,subtitle,null,icon]);
  }
  for(const [key] of categories){
    if(!counts[key]) continue;
    const n=counts[key];
    rows.push([key,format(n)]);
    if(key==='Просмотры'){
      const dates=Object.keys(days).sort();
      const average=Math.round(n/dates.length);
      stat(key,username?`@${username}, это твоя лента`:average>=100?'Марафон большого пальца':'Твой год в ленте',format(n),
        `Просмотров за год. Дней с TikTok — ${dates.length}. В среднем за такой день — ${quantity(average,'просмотр','просмотра','просмотров')}.`);
      const [date,total]=peak(days);
      const calendar=new Date(date);
      const day=calendar.toLocaleDateString('ru',{day:'numeric',month:'long',timeZone:'UTC'});
      const weekday=calendar.toLocaleDateString('ru',{weekday:'long',timeZone:'UTC'});
      if(dates.length>1) stat('date',total>average*2?'«Ещё одно и спать»':'Твой рекордный день',day,
        `Это ${weekday}. За день — ${quantity(total,'просмотр','просмотра','просмотров')}. `+(total>average?`На ${format(total-average)} больше твоего среднего.`:'Редкое постоянство!'));
      let run=1,longest=1;
      for(let i=1;i<dates.length;i++){
        run=Date.parse(dates[i])-Date.parse(dates[i-1])===86400000?run+1:1;
        longest=Math.max(longest,run);
      }
      if(longest>=3) stat('streak',longest>=30?'Сериал без выходных':'У тебя серия!',format(longest),
        `Твоя самая длинная серия — ${quantity(longest,'день','дня','дней')} подряд с TikTok. ${longest>=30?'Даже по воскресеньям.':'Каждый день — новый эпизод.'}`);
      if(peak(hours)){
        const [hour,n]=peak(hours);
        const title=hour<5?'Ночная смена':hour<10?'Лента вместо будильника':hour<13?'Утренний эфир':hour<17?'Перерыв на TikTok':hour<21?'Вечерний сеанс':'Сова на связи';
        stat('time',title,hour+':00',`С ${hour}:00 до ${hour}:59 — твой пик: ${quantity(n,'просмотр','просмотра','просмотров')}. Время указано как в выгрузке.`);
      }
    }else{
      const [title,subtitle]=caption(key,n,counts);
      stat(key,title,format(n),subtitle);
    }
  }
  slides.push(['Твой 2026',null,null,rows]);
  $('#status').textContent='';
  $('#home').hidden=true;
  document.body.classList.add('reading');
  $('#story').hidden=false;
  show();
  $('#next').focus({preventScroll:true});
}
const statIcons={
  'Просмотры':'M7 4L20 12 7 20Z',
  'Лайки':'M12 21 3.8 13A5.9 5.9 0 0 1 12 4.6 5.9 5.9 0 0 1 20.2 13Z',
  'В избранном':'M5 21V4Q5 3 6 3H18Q19 3 19 4V21L12 16Z',
  'Комментарии':'M8 19 3 22 4 16A9.7 9 0 1 1 8 19ZM8 10H16M8 14H13',
  'Поделились видео':'M3 19Q3 8 13 8V3L22 11 13 19V14Q6 14 3 19Z',
  'Поисковые запросы':'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15L22 22',
  'Новые подписки':'M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 21a8 7 0 0 1 16 0M19 8v6m-3-3h6',
  date:'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7M8 15L11 18 16 13',
  time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6V12L16 15',
  streak:'M14 2 4 14H11L10 22 20 10H13Z'
};
function show(direction=1){
  cancelDrag();
  moveDrops(index+1,reducedMotion.matches);
  const [title,value,subtitle,rows]=slides[index];
  $('#counter').textContent=`${demo?'ДЕМО · ':''}TIKTOK WRAPPED 2026  /  ${index+1} ИЗ ${slides.length}`;
  $('#steps').replaceChildren(...slides.map((_,i)=>{
    const bar=document.createElement('i');
    if(i<=index) bar.className='filled';
    if(i===index) bar.classList.add('current');
    return bar;
  }));
  const article=$('article');
  article.replaceChildren();
  article.style.setProperty('--direction',direction);
  article.style.setProperty('--accent',['#ffcf61','#bcf4d6','#bca4ff'][index%3]);
  function add(tag,text){
    const element=document.createElement(tag);
    element.textContent=text;
    article.append(element);
    return element;
  }
  if(!rows){
    const badge=add('span','');
    badge.className='stat-icon';
    badge.setAttribute('aria-hidden','true');
    const type=slides[index][4];
    badge.innerHTML=`<svg viewBox="0 0 24 24"><path pathLength="1" d="${statIcons[type]}"/></svg>`;
  }
  add('h2',title);
  if(rows){
    for(const [label,n] of rows){
      const number=document.createElement('b');
      number.textContent=n;
      const row=add('div',label);
      row.style.animationDelay=`${article.children.length*65}ms`;
      row.append(number);
    }
  }else{
    const number=add('strong',value);
    number.style.color='var(--accent)';
    while(number.scrollWidth>article.clientWidth && parseFloat(getComputedStyle(number).fontSize)>22)
      number.style.fontSize=parseFloat(getComputedStyle(number).fontSize)-2+'px';
    add('p',subtitle);
    const total=Number(value.replace(/\s/g,''));
    if(!reducedMotion.matches && total>10){
      const startTime=performance.now();
      number.setAttribute('aria-label',value);
      function count(time){
        if(!number.isConnected) return;
        const t=Math.min(1,Math.max(0,(time-startTime)/850));
        number.textContent=format(Math.round(total*(1-(1-t)**3)));
        if(t<1) requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
    }
  }
  $('#prev').hidden=index===0;
  $('#next').hidden=!!rows;
  for(const id of ['#share','#save','#again']) $(id).hidden=!rows;
  $('#notice').textContent='';
  if(rows){
    prepareCard(rows,demo,index+1);
    if(!reducedMotion.matches) celebrate();
  }
  else clearCard();
  cue(rows?'final':'page');
}
$('#next').onclick=()=>{index=(index+1)%slides.length;show()};
$('#again').onclick=()=>$('#next').click();
$('#prev').onclick=()=>{if(index){index--;show(-1)}};
$('#exit').onclick=()=>{
  document.body.classList.remove('reading');
  stopDrops();
  clearCard();
  slides=[];
  $('article').replaceChildren();
  $('#story').hidden=true;
  $('#home').hidden=false;
  $('#upload').focus({preventScroll:true});
};
document.onkeydown=e=>{
  if($('#story').hidden || $('dialog[open]')) return;
  if(e.key==='ArrowRight') $('#next').click();
  if(e.key==='ArrowLeft') $('#prev').click();
  if(e.key==='Escape') $('#exit').click();
};
function celebrate(){
  const particles=document.createElement('div');
  particles.className='confetti';
  particles.setAttribute('aria-hidden','true');
  document.body.append(particles);
  for(let i=0;i<26;i++){
    const piece=document.createElement('i');
    particles.append(piece);
    const side=i%2?1:-1;
    piece.style.background=['#ffcf61','#bcf4d6','#bca4ff','#ff6595'][i%4];
    piece.style.left=side===1?'0':'100%';
    const x=side*(7+Math.random()*32);
    piece.animate([
      {transform:'translate(0,0)',opacity:0},
      {transform:`translate(${x*.65}vw,-${22+Math.random()*42}vh) rotate(220deg)`,opacity:1,offset:.4},
      {transform:`translate(${x}vw,28vh) rotate(640deg)`,opacity:0}
    ],{duration:1250+Math.random()*500,delay:Math.random()*160,easing:'ease-out'});
  }
  setTimeout(()=>particles.remove(),2000);
}
let drag;
const story=$('main'), panel=$('article');
function cancelDrag(){
  drag=null;
  panel.classList.remove('dragging');
  panel.style.removeProperty('transform');
}
story.onpointerdown=e=>{
  if($('#story').hidden || !e.isPrimary || e.button!==0 || e.target.closest('button')) return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  story.setPointerCapture(e.pointerId);
};
story.onpointermove=e=>{
  if(!drag || drag.id!==e.pointerId) return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dy)>12 && Math.abs(dy)>Math.abs(dx)) return cancelDrag();
  if(!reducedMotion.matches && Math.abs(dx)>6){
    panel.classList.add('dragging');
    const shift=Math.max(-36,Math.min(36,dx*.24));
    panel.style.transform=`translateX(${shift}px) rotate(${shift/24}deg)`;
  }
};
story.onpointercancel=cancelDrag;
story.onpointerup=e=>{
  if(!drag || drag.id!==e.pointerId) return;
  const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
  cancelDrag();
  if(Math.abs(dy)>Math.abs(dx)+8) return;
  const tap=e.pointerType!=='mouse' && Math.abs(dx)<9;
  if(tap && e.clientX>innerWidth*.35 && e.clientX<innerWidth*.65) return;
  if(!tap && Math.abs(dx)<Math.min(54,innerWidth*.12)) return;
  const forward=tap?e.clientX>innerWidth/2:dx<0;
  if(!forward) $('#prev').click();
  else if(index<slides.length-1) $('#next').click();
};
$('#demo').onclick=()=>start({
  username:'demo',
  counts:{'Просмотры':42816,'Лайки':5827,'В избранном':731,'Комментарии':284,'Поделились видео':946,'Поисковые запросы':392,'Новые подписки':112},
  days:Object.fromEntries(Array.from({length:320},(_,i)=>[new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10),i===166?811:i<216?132:131])),
  hours:{22:6384}
},true);

let audio,timer;
function tone(hz,delay,duration,volume,wave='sine'){
  const t=audio.currentTime+delay;
  const osc=audio.createOscillator(), envelope=audio.createGain();
  osc.type=wave;
  osc.frequency.value=hz;
  envelope.gain.setValueAtTime(0,t);
  envelope.gain.linearRampToValueAtTime(volume,t+.012);
  envelope.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(envelope).connect(audio.destination);
  osc.start(t);
  osc.stop(t+duration);
}
function cue(name){
  if(!audio) return;
  const notes=name==='final'?[392,494,587,784]:name==='tap'?[660]:[392,587];
  notes.forEach((hz,i)=>tone(hz,i*.085,name==='tap'?.14:.57,.054));
}
$('#sound').onclick=()=>{
  if(audio){
    clearInterval(timer);
    audio.close();
    audio=null;
  }else{
    audio=new AudioContext();
    let beat=0;
    function play(){
      const bass=[98,82.41,65.41,73.42][Math.floor(beat/8)%4];
      if(beat%4===0) tone(bass,0,.95,.085);
      if(beat%2===0) tone(62,0,.16,.08);
      const melody=[392,0,494,587,0,494,0,294,330,392,0,494,0,392,294,0];
      const note=melody[beat++%melody.length];
      if(note) tone(note,0,.76,.024,'triangle');
    }
    cue('page');
    play();
    timer=setInterval(play,285);
  }
  $('#sound').setAttribute('aria-pressed',String(!!audio));
  $('#sound').setAttribute('aria-label',audio?'Выключить звук':'Включить звук');
};
