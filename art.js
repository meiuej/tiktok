// Only the two edge strips are painted. The centre never receives a pixel.
const strips = [...document.querySelectorAll('#flow canvas')];
const shades = [
  ['#09090b','#21174b','#8755ee','#a7d8ff','#54801c','#ceffdf','#ffcc5e'],
  ['#09090b','#410a33','#fd3676','#ffabbb','#862b98','#ffe9cf','#ff813d'],
  ['#09090b','#132760','#3977ff','#7cf2ff','#01677b','#d3ffdd','#bcfa50'],
  ['#09090b','#36104e','#b433ff','#ffb3ed','#3f41bd','#bbfff9','#2bffd9'],
  ['#09090b','#153d38','#31d997','#e6ff85','#ba6023','#fff4ba','#ff5596']
].map(palette=>palette.map(hex=>hex.slice(1).match(/../g).map(c=>parseInt(c,16))));
const blend=(a,b,t)=>a+(b-a)*t;
function gradient(phase){
  const i=Math.floor(phase);
  const first=shades[i%shades.length], second=shades[(i+1)%shades.length];
  const colors=first.map((rgb,j)=>rgb.map((v,k)=>blend(v,second[j][k],phase-i)));
  const table=new Uint8ClampedArray(256*3);
  const stops=[0,25,60,101,135,182,255];
  let j=0;
  for(let n=0;n<256;n++){
    if(n>stops[j+1]) j++;
    const mix=(n-stops[j])/(stops[j+1]-stops[j]);
    for(let k=0;k<3;k++) table[n*3+k]=blend(colors[j][k],colors[j+1][k],mix);
  }
  return table;
}
function surface(canvas,w,h){
  canvas.width=w;
  canvas.height=h;
  const ctx=canvas.getContext('2d',{alpha:false});
  const pixels=ctx.createImageData(w,h);
  const noise=new Int8Array(w*h);
  for(let i=0;i<noise.length;i++) noise[i]=Math.random()*22-11;
  return {ctx,pixels,noise};
}
function paint({ctx,pixels,noise},side,phase,colors){
  const {width:w,height:h,data}=pixels;
  const t=phase*1.61+side*3.4;
  const blobs=[
    [.04,.49+.18*Math.cos(t),.46,.21],
    [.27+.12*Math.sin(t),.48+.23*Math.sin(t+.5),.31,.153],
    [.46+.16*Math.cos(t+.6),.5+.25*Math.sin(t+1.4),.225,.112],
    [.68+.07*Math.sin(t),.49+.25*Math.cos(t+1.1),.124,.069],
    [.35+.14*Math.cos(t),.5+.26*Math.cos(t+3),.119,.061]
  ];
  // Precompute horizontal distances once per column, vertical ones once per row.
  const distances=blobs.map(([x,,r])=>Float32Array.from({length:w},(_,i)=>((i/w-x)/r)**2));
  const [a,b,c,d,e]=distances;
  const vertical=new Float32Array(5);
  for(let y=0;y<h;y++){
    const v=y/h;
    for(let j=0;j<5;j++) vertical[j]=((v-blobs[j][1])/blobs[j][3])**2+.12;
    const warp=.055*Math.sin(v*17+t)+.022*Math.cos(v*37-t);
    for(let x=0;x<w;x++){
      const u=x/w;
      const ix=Math.max(0,Math.min(w-1,Math.round(x+w*warp)));
      const field=1/(a[ix]+vertical[0])+1/(b[ix]+vertical[1])+1/(c[ix]+vertical[2])
        +1/(d[ix]+vertical[3])+1/(e[ix]+vertical[4]);
      const level=Math.min(255,Math.max(0,(field-1.04)*126));
      const pos=y*w+x, k=Math.floor(level)*3;
      const fade=Math.min(1,(1-u)*7,v*9,(1-v)*9);
      const grain=noise[pos]*Math.min(1,level/60);
      data[4*pos]=blend(9,colors[k]+grain,fade);
      data[4*pos+1]=blend(9,colors[k+1]+grain,fade);
      data[4*pos+2]=blend(11,colors[k+2]+grain,fade);
      data[4*pos+3]=255;
    }
  }
  ctx.putImageData(pixels,0,0);
}
let frame,phase=0;
function stopDrops(){
  cancelAnimationFrame(frame);
  phase=0;
}
function moveDrops(goal,instant){
  cancelAnimationFrame(frame);
  const start=performance.now(),from=phase;
  const planes=strips.map(canvas=>surface(canvas,Math.min(220,canvas.clientWidth),Math.min(490,canvas.clientHeight)));
  let last=-Infinity;
  function tick(now){
    const p=instant?1:Math.min(1,Math.max(0,(now-start)/990));
    if(p<1) frame=requestAnimationFrame(tick);
    if(p<1 && now-last<30) return;
    last=now;
    phase=blend(from,goal,p*p*(3-2*p));
    const colors=gradient(phase);
    planes.forEach((plane,side)=>paint(plane,side,phase,colors));
  }
  tick(start);
}

// Generate locally from aggregate values only. No account data or URLs in the PNG.
let card;
function clearCard(){card=null}
function prepareCard(rows,sample,stage){
  const canvas=document.createElement('canvas');
  canvas.width=1080;
  canvas.height=1920;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#09090b';
  ctx.fillRect(0,0,1080,1920);
  const colors=gradient(stage);
  const edge=surface(document.createElement('canvas'),300,900);
  for(let side=0;side<2;side++){
    paint(edge,side,stage,colors);
    ctx.save();
    ctx.translate(540,side?1920:0);
    ctx.rotate(side?-Math.PI/2:Math.PI/2);
    ctx.drawImage(edge.ctx.canvas,0,-540,375,1080);
    ctx.restore();
  }
  const accent=shades[stage%shades.length][5];
  const ink=`rgb(${accent.join(',')})`;
  ctx.textAlign='center';
  ctx.fillStyle=ink;
  ctx.font='800 34px Manrope';
  ctx.fillText(sample?'ДЕМО  /  2026':'МОЙ 2026',540,427);
  ctx.save();
  ctx.translate(540,585);
  ctx.transform(1,0,-.18,1,0,0);
  ctx.font='130px Anton';
  ctx.fillStyle='#faf9f4';
  ctx.fillText('TIKTOK WRAPPED',0,0,912);
  ctx.restore();
  const gap=Math.min(150,842/rows.length);
  rows.forEach(([label,n],i)=>{
    const y=1080+(i-(rows.length-1)/2)*gap;
    ctx.fillStyle='#faf9f4';
    ctx.textAlign='left';
    ctx.font='600 43px Manrope';
    ctx.fillText(label,92,y,548);
    ctx.textAlign='right';
    ctx.fillStyle=ink;
    ctx.font='800 58px Manrope';
    ctx.fillText(n,988,y,325);
    if(i<rows.length-1){
      ctx.fillStyle='#ffffff38';
      ctx.fillRect(92,y+gap/2-16,896,2);
    }
  });
  const state={};
  card=state;
  const share=document.querySelector('#share'), save=document.querySelector('#save');
  share.disabled=save.disabled=true;
  canvas.toBlob(blob=>{
    if(card!==state) return;
    if(!blob){
      document.querySelector('#notice').textContent='Не удалось создать картинку. Попробуй открыть итоги ещё раз.';
      return;
    }
    state.file=new File([blob],'TikTok-Wrapped-2026.png',{type:'image/png'});
    share.disabled=save.disabled=false;
  },'image/png');
}
document.querySelector('#save').onclick=()=>{
  if(!card?.file) return;
  const link=document.createElement('a');
  link.href=URL.createObjectURL(card.file);
  link.download=card.file.name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
document.querySelector('#share').onclick=async()=>{
  if(!card?.file) return;
  const payload={files:[card.file]};
  const notice=document.querySelector('#notice');
  notice.textContent='';
  try{
    if(navigator.share && navigator.canShare?.(payload)){
      await navigator.share(payload);
      return;
    }
    if(navigator.clipboard?.write && window.ClipboardItem){
      await navigator.clipboard.write([new ClipboardItem({'image/png':card.file})]);
      notice.textContent='Картинка скопирована. Вставь её в чат или публикацию.';
      return;
    }
  }catch(error){
    if(error.name==='AbortError') return;
  }
  notice.textContent='Браузер не поддерживает отправку. Сохрани PNG и отправь его в чат.';
};
