// The phone is an interactive illustration; only the final step opens a file picker.
const guide = $('#guide');
const target = (label, style='') => `<button class="tap ${style}" tabindex="-1">${label}</button>`;
const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const arrow=icon('M9 5l7 7-7 7');
const line = (label,selected=false,prefix='') => {
  const content=`${prefix}<span>${label}</span>${arrow}`;
  return selected?target(content,'setting'):`<div class="setting">${content}</div>`;
};
const heading = title => `<div class="heading">${icon('M15 5l-7 7 7 7')}${title}</div>`;
const person='<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0z"/></svg>';
const identity = `<div class="avatar">♪</div><b>@you</b>
  <div class="metrics"><span>149<br>Подписки</span><span>380<br>Подписчики</span><span>2 086<br>Лайки</span></div>
  <div class="tiles">${'<i></i>'.repeat(6)}</div>`;
const menuIcon=icon('M3 5h18M3 12h18M3 19h18');
const profile = menu => `<div class="profileHead">${person} <b>Твой профиль</b> ${menu?target(menuIcon,'burger'):`<span class="burger">${menuIcon}</span>`}</div>${identity}`;
const tabs = (download=false) => `${heading('Скачать ваши данные')}
  <div class="tabs"><span class="${download?'':'active'}">Запросить данные</span><span class="${download?'active':''}">Скачать данные</span></div>`;
const requestPage = (selected,overlay=false) => `${tabs()}<div class="fileIcon">${icon('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4')}</div>
  <b>Копия твоих данных</b><div class="settings">
  ${line('Все данные')}${line(`Формат файла <i>${selected?'JSON':'TXT'}</i>`,!selected&&!overlay)}</div>
  ${selected?target('Запросить данные','red'):'<div class="red">Запросить данные</div>'}`;
const lessons = [
  ['Открой свой профиль','В приложении TikTok нажми «Профиль» справа внизу. На макете можно нажимать на подсвеченные кнопки.',
    `<div class="feed"><b>Подписки　 Рекомендации</b><div class="reactions">♥<br>●<br>↗</div><strong>♪</strong><span>@you<br>#мой2026</span></div>
     <div class="dock"><span><svg viewBox="0 0 24 24"><path d="M3 10 12 3 21 10V21H3Z"/></svg>Главная</span><span>${person}Друзья</span><b>+</b><span><svg viewBox="0 0 24 24"><path d="M3 4H21V18H15L12 21 9 18H3Z"/></svg>Входящие</span>${target(person+'Профиль')}</div>`],
  ['Открой меню','Нажми на три полоски ☰ в правом верхнем углу профиля.',
    profile(true)],
  ['Перейди в настройки','В меню снизу выбери «Настройки и конфиденциальность». Если пункта не видно, прокрути меню вниз.',
    `${profile(false)}<div class="sheet">${line('TikTok Studio',false,icon('M3 4h18v16H3zM10 9l5 3-5 3z'))}${line('Баланс',false,icon('M3 5h18v14H3zM21 10h-6v4h6'))}${line('Настройки и конфиденциальность',true,icon('M3 6h18M3 12h18M3 18h18M7 4v4m9 2v4m-7 2v4'))}</div>`],
  ['Выбери «Аккаунт»','Найди «Аккаунт» в верхней части списка настроек и нажми на него.',
    `${heading('Настройки и конфиденциальность')}<div class="settings">${line('Аккаунт',true,person)}${line('Конфиденциальность',false,icon('M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3'))}${line('Безопасность и разрешения',false,icon('M12 2l9 4q0 12-9 16Q3 18 3 6z'))}${line('Поделиться профилем',false,icon('M4 18Q4 6 14 8V3l8 8-8 8v-5q-7 0-10 4'))}</div><div class="settings">${line('Уведомления')}${line('Экранное время')}</div>`],
  ['Найди раздел с данными','В меню аккаунта нажми «Скачать ваши данные». Здесь ты сначала отправишь запрос, а позже заберёшь файл.',
    `${heading('Аккаунт')}<div class="settings">${line('Данные аккаунта')}${line('Пароль')}${line('Ключ доступа')}${line('Скачать ваши данные',true)}${line('Деактивировать или удалить аккаунт')}</div>`],
  ['Укажи состав выгрузки','Выбери все данные или включи историю активности. Затем нажми на формат файла. Сейчас там может стоять TXT.',
    requestPage(false)],
  ['Выбери JSON','JSON — это файл, из которого сайт умеет читать статистику. Отметь JSON вместо TXT и подтверди выбор, если приложение попросит.',
    `${requestPage(false,true)}<div class="sheet"><b>Формат файла</b><div class="setting">TXT<i>○</i></div>${target('JSON<i>◉</i>','setting')}</div>`],
  ['Отправь запрос','Проверь, что выбран JSON, и нажми «Запросить данные». Подготовка может занять несколько дней. TikTok пришлёт уведомление в приложении.',
    requestPage(true)],
  ['Вернись за файлом','После уведомления снова открой «Аккаунт» → «Скачать ваши данные». Перейди на вкладку «Скачать данные», чтобы проверить статус.',
    `${heading('Скачать ваши данные')}<div class="tabs"><span>Запросить данные</span>${target('Скачать данные')}</div><div class="fileIcon">✓</div><b>Запрос отправлен</b>`],
  ['Скачай архив','Когда файл будет готов, нажми «Скачать». Он доступен 4 дня. Если видишь статус обработки, дождись уведомления.',
    `${tabs(true)}<div class="settings">${line('Все данные · JSON')}<p>Готово к скачиванию</p>${target('Скачать','red')}</div>`],
  ['Распакуй ZIP','Открой «Файлы» → «Загрузки» на телефоне. На iPhone коснись ZIP. На Android открой архив и выбери «Извлечь». Если файл уже в формате JSON, сразу переходи дальше.',
    `${heading('Загрузки')}<div class="files"><div>‹ Обзор <span>•••</span></div><b>Загрузки</b><small>⌕　Поиск</small>${target('<i>ZIP</i>TikTok.zip','document')}</div>`],
  ['Загрузи JSON сюда','Нажми «Выбрать JSON» и открой распакованную папку. Выбери файл с окончанием .json, например user_data_tiktok.json. Название может отличаться.',
    `${heading('TikTok')}<div class="files"><div>‹ Загрузки <span>•••</span></div><b>TikTok</b><small>⌕　Поиск</small>${target('<i>{ }</i>user_data_tiktok.json','document')}</div>`]
];

let step=0, playing=false, advance;
const displayArea=$('#screen');
function switchScreen(markup,from,to){
  const old=displayArea.lastElementChild;
  const page=document.createElement('div');
  page.className='page';
  page.innerHTML=markup;
  displayArea.replaceChildren(page);
  if(!old || from===to || reducedMotion.matches) return;
  const speed={duration:460,easing:'cubic-bezier(.22,.78,.2,1)'};
  const incoming=page.querySelector('.sheet');
  const outgoing=old.querySelector('.sheet');
  const slide='translateY(103%)';
  if(incoming){
    incoming.animate([{transform:slide},{transform:'none'}],speed);
    return;
  }
  if(outgoing && (to===from-1 || to===7)){
    outgoing.inert=true;
    page.append(outgoing);
    outgoing.animate([{transform:'none'},{transform:slide}],{...speed,duration:320}).onfinish=()=>outgoing.remove();
    return;
  }
  old.inert=true;
  old.classList.add('previous');
  displayArea.prepend(old);
  const back=to<from;
  const dissolve=to===0 || Math.abs(to-from)>1 || [1,8,10].includes(to);
  const front=back&&!dissolve?old:page;
  front.style.zIndex='1';
  (front===old?page:old).style.zIndex='0';
  const end=dissolve?{opacity:0,transform:'scale(.96)'}:
    {transform:`translateX(${back?'100%':'-25%'})`};
  const begin=dissolve?{opacity:0,transform:'scale(1.035)'}:
    {transform:`translateX(${back?'-25%':'100%'})`};
  old.animate([{},end],speed).onfinish=()=>old.remove();
  page.animate([begin,{}],speed);
}
function playback(enabled){
  clearTimeout(advance);
  playing=enabled;
  $('#play').textContent=playing?'Ⅱ  Пауза':step===lessons.length-1?'↻  Повторить':'▶  Автопоказ';
  const active=$('#timeline .current');
  active?.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
  if(playing){
    const duration=Math.max(5000,lessons[step][1].length*61);
    if(!reducedMotion.matches) active.firstChild.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],duration);
    advance=setTimeout(()=>lesson(step+1,true),duration);
  }
}
function lesson(n,auto=false){
  const from=step;
  step=n;
  const [title,copy,screen]=lessons[n];
  const last=n===lessons.length-1;
  $('#position').textContent=`ШАГ ${n+1} ИЗ ${lessons.length}`;
  $('#timeline').replaceChildren(...lessons.map(([name],i)=>{
    const marker=document.createElement('button');
    marker.setAttribute('aria-label',`${i+1}. ${name}`);
    marker.classList.toggle('done',i<=n);
    marker.classList.toggle('current',i===n);
    marker.append(document.createElement('i'));
    marker.onclick=()=>lesson(i);
    return marker;
  }));
  $('#instruction').innerHTML=`<h3>${title}</h3><p>${copy}</p>`;
  switchScreen(screen,from,n);
  $('#back').disabled=n===0;
  $('#forward').hidden=last;
  $('#choose').hidden=!last;
  const tap=displayArea.querySelector('.page:last-child .tap');
  tap.setAttribute('aria-label',last?'Выбрать JSON':'Следующий шаг: '+title);
  tap.onclick=()=>last?$('#choose').click():lesson(n+1);
  playback(auto&&!last);
  cue('tap');
}
$('#help').onclick=()=>{
  guide.showModal();
  lesson(0,!reducedMotion.matches);
};
guide.onclose=()=>{
  playback(false);
  displayArea.replaceChildren();
};
$('#forward').onclick=()=>lesson(step+1);
$('#back').onclick=()=>lesson(step-1);
$('#play').onclick=()=>step===lessons.length-1?lesson(0,true):playback(!playing);
guide.onkeydown=e=>{
  if(e.key==='ArrowRight' && step<lessons.length-1) lesson(step+1);
  if(e.key==='ArrowLeft' && step>0) lesson(step-1);
};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && guide.open) playback(false);
});
