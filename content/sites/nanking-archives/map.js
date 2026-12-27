const panel=$('#terrain'),frame=$('#maparea'),canvas=$('#paper'),ctx=canvas.getContext('2d'),pinBox=$('#pins');
let extent='urban';
let center=[8200,3800],s=.45,full=.45,W=0,H=0,dpr,streetMode=false,userPos=null,db=null,raf=0;

function initMap(){
 fetch('streets.json').then(r=>r.json()).then(data=>{
  db={metro:data.metro};
  db.yangtze=data.yangtze.map(rings=>{
   const path=new Path2D();
   for(const line of rings){path.moveTo(line[0],line[1]);for(let i=2;i<line.length;i+=2)path.lineTo(line[i],line[i+1]);path.closePath()}
   return {path,l:-16000,r:25000,t:-13000,b:22000}
  });
  delete data.yangtze;
  for(let [key,list] of Object.entries(data))if(key!=='metro'){
   const road=key.startsWith('r')&&key!=='river';
   db[key]=list.map(entry=>{
    let a=road?entry[1]:entry,l=1e6,r=-1e6,t=1e6,b=-1e6,d=0;
    const path=new Path2D();
    for(let j=0;j<a.length;j+=2){
     let x=a[j],y=a[j+1];
     l=Math.min(l,x);r=Math.max(x,r);t=Math.min(t,y);b=Math.max(b,y);
     if(j){d+=Math.hypot(x-a[j-2],y-a[j-1]);path.lineTo(x,y)}else path.moveTo(x,y)
    }
    return {path,l,r,t,b,a,d,name:road?entry[0]:''}
   })
  }
  schedule()
 }).catch(()=>notify('街道数据加载失败，请刷新页面重试'));
 new ResizeObserver(()=>resize(false)).observe(frame);
 resize()
}

function resize(reset=true){
 if(!frame.clientWidth||!frame.clientHeight)return;
 if(frame.clientWidth===W&&frame.clientHeight===H&&!reset)return;
 const all=!W||reset||Math.abs(s-full)<.0001;
 W=frame.clientWidth;H=frame.clientHeight;dpr=Math.min(devicePixelRatio||1,2.5);
 canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 all?fit():schedule()
}
function bound(){center[0]=Math.max(1100,Math.min(40000,center[0]));center[1]=Math.max(-11000,Math.min(19800,center[1]))}
function centerMapAt(x,y){center=[x,y];bound();schedule()}
function zoom(z,x=W/2,y=H/2){
 let ns=Math.min(4,Math.max(Math.min(.015,full*.89),s*z));
 centerMapAt(center[0]+(x-W/2)*(1/s-1/ns),center[1]+(y-H/2)*(1/s-1/ns));s=ns
}
function fit(){
 let group=results.length?results:places;
 const urbana=extent==='urban'&&group.length>12;
 if(urbana)group=group.filter(p=>p.pos[0]<16200&&p.pos[1]<8120&&p.pos[1]>-2800);
 if(!group.length)group=places;
 $('.cityswitch').hidden=results.length<=12;
 for(const b of $$('.cityswitch button'))b.setAttribute('aria-pressed',extent===b.dataset.do);
 let a=group.map(p=>p.pos[0]),b=group.map(p=>p.pos[1]);
 const l=Math.min(...a),r=Math.max(...a),t=Math.min(...b),j=Math.max(...b);
 const pad=W<580?25:43,yy=H<380?32:49;
 full=Math.min(Math.max(120,W-pad*2-27)/Math.max(1,r-l),Math.max(84,H-yy*2)/Math.max(1,j-t),.64);
 if(urbana&&group.length>64)full=Math.max(full,Math.min((W-50)/10300,(H-70)/7260));
 s=full;center=[(l+r)/2+13/s,(t+j)/2+4/s];
 if(urbana&&group.length>64)center=[7970+12/s,3120];
 schedule()
}
function schedule(){if(!raf)raf=requestAnimationFrame(paint)}
function project([x,y]){return [(x-center[0])*s+W*.5,(y-center[1])*s+H*.5]}
let groupPreference=null;
function neighborhood(id){
 const targets=id.split(' ').map(byId);
 modal('finder','<h2>邻近地点 · '+targets.length+' 处</h2><div id="hits">'+targets.map(p=>'<button data-read="'+p.id+'">'+shortPhoto(p)+'<span><b>'+p.name+'</b><small>'+p.address+'</small></span></button>').join('')+'</div><button class="secondary nearzoom" data-nearzoom="'+id+'">'+icon('plus')+'放大这片街区</button>')
}
pinBox.addEventListener('click',e=>{
 if(moved>5&&e.detail!==0)return;
 const group=e.target.closest('[data-nearby]');if(!group)return;
 e.stopPropagation();neighborhood(group.dataset.nearby)
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.do==='closepins'){groupPreference=b.getAttribute('aria-pressed')!=='true';schedule()}
 if(b.dataset.nearzoom){
  const list=b.dataset.nearzoom.split(' ').map(byId);
  dlg.close();const x=list.map(p=>p.pos[0]),y=list.map(p=>p.pos[1]);
  s=Math.min(2.8,Math.max(s*1.9,Math.min((W-105)/Math.max(1,Math.max(...x)-Math.min(...x)),(H-110)/Math.max(1,Math.max(...y)-Math.min(...y)))));
  centerMapAt((Math.min(...x)+Math.max(...x))/2,(Math.min(...y)+Math.max(...y))/2)
 }
});
let built='';
function makePins(){
 const key=results.map(p=>p.id).join(' ');
 if(key===built)return;
 built=key;
 pinBox.innerHTML=results.map(p=>'<button class="pin" data-read="'+p.id+'" aria-label="'+p.name+'" style="--c:'+color(p)+'"><span class="dot"></span><b></b></button>').join('');
 for(const pin of pinBox.children){
  pin.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!pointers.size&&!pin.dataset.nearby)highlight(pin.dataset.read)});
  pin.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')highlight(null)});
  pin.onfocus=()=>{if(!pin.dataset.nearby&&pin.matches(':focus-visible'))highlight(pin.dataset.read)};pin.onblur=()=>highlight(null)
 }
}
function paint(){
 raf=0;if(!W||!H||view!=='map')return;
 makePins();
 const c=ctx,mini=W<600,tight=mini||H<470;
 const obstacles=[],leads=[],points=[];
 const reserve=(x,y,w,h)=>{
  const box=[x-w/2,y-h/2,x+w/2,y+h/2];
  if(box[0]<3||box[1]<3||box[2]>W-3||box[3]>H-3||obstacles.some(b=>box[0]<b[2]&&box[1]<b[3]&&box[2]>b[0]&&box[3]>b[1]))return false;
  obstacles.push(box);return true
 };
 const toolbar=$('.controls'),bar=[toolbar.offsetLeft-6,toolbar.offsetTop-6,toolbar.offsetLeft+toolbar.offsetWidth+6,toolbar.offsetTop+toolbar.offsetHeight+6];
 obstacles.push([0,H-40,240,H],bar,[W-(mini?55:91),0,W,mini?70:104]);
 const allView=Math.abs(s-full)<.00001;
 const dense=results.length>72&&s<.19;
 frame.classList.toggle('dense',dense);
 let sw=$('.cityswitch'),corner=[0,0,sw.offsetWidth+sw.offsetLeft+5,sw.offsetHeight+sw.offsetTop+5];
 obstacles.push(corner);
 const clusters=groupPreference??(W<680||H<445||extent==='overview');
 const mode=$('[data-do=closepins]');mode.setAttribute('aria-pressed',clusters);mode.textContent=clusters?'逐点显示':'合并近邻';
 const m=[10,20,50,100,200,500,1000,2000,3000].filter(x=>x*s<97).at(-1)||10;
 $('#scale').style.width=m*s+'px';$('#scale').textContent=m+' 米'
 const foot=$('.mapfoot');const bx=foot.offsetLeft+foot.offsetWidth+20,by=foot.offsetTop-17;
 obstacles.push([0,by,bx,H]);
 let display=results.map((p,i)=>{let [x,y]=project(p.pos);return{p,x,y,pin:pinBox.children[i]}});
 const visible=d=>d.x>=5&&d.x<=W-5&&d.y>=5&&d.y<=H-5;
 if(clusters)display.sort((a,b)=>Number(visible(b))-Number(visible(a)));
 let singles=[];
 for(const item of display){
  const {pin,p,x,y}=item;
  delete pin.dataset.nearby;
  pin.setAttribute('aria-label',p.name);
  const radius=tight?38:33;
  const close=clusters&&(visible(item)||allView&&extent==='urban'&&results.length>12)&&s<.56&&p!==selected&&p.id!==hovered&&singles.find(d=>d.p!==selected&&d.p.id!==hovered&&Math.hypot(d.x-x,d.y-y)<radius);
  if(close){close.nearby.push(p.id);pin.hidden=true}
  else{item.nearby=[p.id];singles.push(item)}
 }
 display=singles;
 if(clusters)display.sort((a,b)=>b.nearby.length-a.nearby.length);
 let space=tight?(results.length>25&&s<.13?23:28):(s<.13?26:29);
 if(dense)space=Math.min(tight?18:22,Math.max(13,Math.sqrt((W-26)*(H-36)/results.length)*.72));
 if(clusters)space=display.length<80?37:31;
 for(const d of display){
  let {p,x,y,pin}=d;
  let out='';
  if(x<5||x>W-5||y<5||y>H-5){
   if(!(allView&&extent==='urban'&&results.length>12)){pin.hidden=true;continue}
   const dx=x-W/2,dy=y-H/2,k=Math.min((W/2-24)/Math.abs(dx),(H/2-26)/Math.abs(dy));
   out='→↘↓↙←↖↑↗'[(8+Math.round(Math.atan2(dy,dx)*4/Math.PI))%8];
   x=W/2+k*dx;y=H/2+k*dy
  }
  pin.hidden=false;
  let u=x,v=y;
  let ok=false;
  for(let pass=0;pass<4300;pass++){
   let gap=pass>=2400?Math.max(11.6,space*.72):pass>=1250?Math.max(12,space*.85):space;
   let step=pass>=2400?pass-2400:pass>=1250?pass-1250:pass;
   if(pass){let a=pass*2.39996,r=gap*.49*Math.sqrt(step);u=x+Math.sin(a)*r;v=y+Math.cos(a)*r}
   if(u<corner[2]+9&&v<corner[3]+9||u>W-(mini?56:87)&&v<(mini?65:94)||v>by&&u<bx||u<12||u>W-12||v<12||v>H-12||u>bar[0]-7&&v>bar[1]-8&&v<bar[3]+8)continue;
   if(points.every(([px,py])=>(px-u)**2+(py-v)**2>=gap*gap)){ok=true;break;}
  }
  if(!ok){u=Math.max(15,Math.min(W-15,x));v=Math.max(15,Math.min(H-15,y))}
  points.push([u,v]);
  if(!out&&Math.hypot(u-x,v-y)>6&&(!dense||p===selected||hovered===p.id||s>.09))leads.push([x,y,u,v,0]);
  obstacles.push([u-15,v-15,u+15,v+15]);d.u=u;d.v=v;
  pin.style.left=u+'px';pin.style.top=v+'px';
  if(d.nearby.length>1){pin.dataset.nearby=d.nearby.join(' ');pin.setAttribute('aria-label',p.short+'附近 '+d.nearby.length+' 处地点')}
  pin.className='pin'+(d.nearby.length>1?' joined':'')+(out?' out':'')+(selected===p?' chosen':'')+(hovered===p.id?' hot':'');
  pin.querySelector('.dot').innerHTML=d.nearby.length>1?d.nearby.length:out||(done.has(p.id)?icon('check'):'');
 }
 const ranking=['jia','zhou','salon','d45','spy','d76','airclub','qilu','pu','hong','song','rail','anle','pav','shop','wul','pukou','gate','aviator','mao','jiao','iron','hotel'];
 const cluster=tight&&s<.09&&!clusters&&results.length>22;
 const rank=p=>p===selected?-1:ranking.includes(p.id)?ranking.indexOf(p.id):20;
 let count=0,photos=0;
 for(let {pin,p,u,v} of display.sort((a,b)=>rank(a.p)-rank(b.p))){
  if(pin.hidden)continue;
  const label=pin.lastElementChild;
  const fs=mini?12:13;
  let show=false,withPic=false;
  const displayName=pin.dataset.nearby?p.short+'一带':p.short;
  const max=tight?5:Math.min(12,Math.floor(W*H/48500));
  let modes=((s>.23||results.length<12||count<max)&&photos<(tight?3:6))?[true,false]:[false];
  if(count>max+2&&s<.16)modes=[];
  for(const picture of modes){
   let w=fs*displayName.length+(picture?(mini?46:56):16),h=picture?(mini?37:45):(mini?24:26);
   let options=[[0,-1],[0,1],[1,0],[-1,0],[1,-1],[-1,-1],[1,1],[-1,1]];
   let best=Infinity;
   for(let r=(pin.dataset.nearby?24:15);r<=(cluster&&p!==selected?21:rank(p)<6||results.length<14?95:43)&&!show;r+=10)for(let [a,b] of options){
    let dx=a*(w/2+r),dy=b*(h/2+r);
    if(!reserve(u+dx,v+dy,w+7,h+7))continue;
    if(r>15||a*b)leads.push([u,v,u+a*r,v+b*r,1]);
    show=true;withPic=picture;
    label.style.left=dx+'px';label.style.top=dy+'px';
    label.style.width=w+'px';label.style.height=h+'px';
    break
   }
   if(show)break
  }
  if(show){count++;if(withPic)photos++}
  else{label.style.cssText='left:'+Math.max(65-u,Math.min(0,W-u-65))+'px;top:'+(v<48?34:-34)+'px;'}
  label.className=(show?'shown':'hint')+(withPic?' haspic':'');
  let content=(withPic?'<img draggable="false" alt="" src="'+pic(featured(p)[0])+'">':'')+'<span>'+displayName+'</span>';
  if(label.dataset.content!==content){label.innerHTML=content;label.dataset.content=content}
 }
 c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle=streetMode?'#eeeae2':'#ecefe9';c.fillRect(0,0,W,H);
 c.save();c.translate(W/2,H/2);c.scale(s,s);c.translate(-center[0],-center[1]);c.lineCap='round';c.lineJoin='round';
 const l=center[0]-(W*.5+30)/s,r=center[0]+(W*.5+30)/s,t=center[1]-(H*.5+30)/s,b=center[1]+(H*.5+30)/s;
 if(db){
  const vis={};
  for(let name in db)if(name!=='metro')vis[name]=db[name].filter(f=>f.r>=l&&f.l<=r&&f.b>=t&&f.t<=b);
  const fill=(group,color)=>{c.fillStyle=color;vis[group].forEach(f=>c.fill(f.path))};
  const stroke=(name,width,color)=>{c.strokeStyle=color;c.lineWidth=width/s;vis[name].forEach(f=>c.stroke(f.path))};
  fill('block',streetMode?'#e7e4dc':'#e4e7df');fill('mount','#c4d9c3');fill('park',streetMode?'#c6dfba':'#c8ddc8');
  c.fillStyle='#9fc6d5';vis.yangtze.forEach(f=>c.fill(f.path,'evenodd'));
  fill('w','#a3c9da');stroke('canal',Math.max(2,9*s),'#a3c9da');stroke('river',Math.max(5,21*s),'#a0c6d7');
  if(s>.09){
   c.fillStyle=streetMode?'#dad8d1':'#d4d8cf';c.lineWidth=.7/s;c.strokeStyle=streetMode?'#cecdc7':'#c7ccc4';
   for(let f of vis.b){
    if((f.r-f.l+f.b-f.t)*s<6)continue;
    c.fill(f.path);if(s>.32)c.stroke(f.path)
   }
  }
  const sizes=[1.7,2.7,4.7,7,11,13.5].map((n,i)=>Math.min(i<2?6:42,Math.max(n*(s<.08?.32:.54),n*Math.pow(s/.415,.64))));
  for(let i=s<.048?3:s<.102?2:0;i<6;i++)stroke('r'+i,sizes[i]+(i<2?.62:1.65),streetMode?'#d4d2cb':'#cdd3ca');
  for(let i=s<.048?3:s<.102?2:0;i<6;i++)stroke('r'+i,sizes[i],streetMode?'#fefefe':i<2?'#f9fbf8':'#ffffff');
  c.restore();
  const label=(txt,x,y,angle,size,col,bg,bold=false)=>{
   c.save();c.translate(x,y);c.rotate(angle);c.font=(bold?'600 ':'')+size+'px "PingFang SC", sans-serif';c.textAlign='center';c.textBaseline='middle';
   c.lineWidth=3;c.strokeStyle=bg;c.strokeText(txt,0,0);c.fillStyle=col;c.fillText(txt,0,0);c.restore()
  };

  const notes=[[33600,3330,'汤 山','#536b42'],[33500,-8770,'龙 潭','#42606d'],[21700,4200,'麒 麟','#42606d'],[12325,-4080,'栖 霞 区','#42606d'],[6200,10450,'雨 花 台 区','#42606d'],[14000,13000,'江 宁 区','#42606d'],[1260,-880,'长 江','#24576a'],[8660,625,'玄 武 湖','#336e7b'],[13700,1050,'紫 金 山','#536b42'],[6460,3580,'鼓 楼 区','#42606d'],[9200,2770,'玄 武 区','#42606d'],[7810,5860,'秦 淮 区','#42606d'],[3750,5310,'建 邺 区','#42606d']];
  if(s<.27)for(let [nx,ny,name,col] of notes){
   let [x,y]=project([nx,ny]);if(reserve(x,y,74,28))label(name,x,y,0,mini?13:16,col,'#fffbef99',true)
  }
  let drawn=new Set();
  if(s>.085)for(let [name,mx,my] of db.metro){
   let [x,y]=project([mx,my]);if(x<4||y<4||x>W-20||y>H-14||drawn.has(name)||!reserve(x+name.length*6,y,30+name.length*13,22))continue;
   drawn.add(name);c.fillStyle='#637f89';c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.fill();
   c.fillStyle='white';c.font='bold 10px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('M',x,y+.6);label(name,x+13+name.length*6.4,y,0,12.5,'#4f6d76','#faf5e7',true)
  }
  let last={};
  for(let j=5;j>=(s>.54?1:s<.105?4:2);j--){
   const fs=j>3?mini?12:13.5:12;
   for(let f of vis['r'+j]){
    if(!f.name||f.d*s<f.name.length*fs+10||/[a-zA-Z]/.test(f.name))continue;
    let a=f.a;
    for(let frac of [.5,.26,.74,.12,.88]){
     let n=f.d*frac;
     for(let i=2;i<a.length;i+=2){
      let dx=a[i]-a[i-2],dy=a[i+1]-a[i-1],d=Math.hypot(dx,dy);
      if(n>d||!d){n-=d;continue}
      let [x,y]=project([a[i-2]+dx*n/d,a[i-1]+dy*n/d]);
      if(x<20||x>W-30||y<16||y>H-18||(last[f.name]||[]).some(p=>Math.hypot(x-p[0],y-p[1])<390))break;
      let ang=Math.atan2(dy,dx);if(ang>Math.PI*.5)ang-=Math.PI;if(ang< -Math.PI*.5)ang+=Math.PI;
      let len=f.name.length*fs*1.35+10;
      if(!reserve(x,y,Math.abs(Math.cos(ang))*len+18,Math.abs(Math.sin(ang))*len+18))break;
      (last[f.name]||=[]).push([x,y]);
      label(j>3?[...f.name].join(' '):f.name,x,y,ang,fs,j>3?'#516964':'#627272',streetMode?'#fff':'#f6faf7',j>3);break
     }
    }
   }
  }
 }else c.restore();
 c.lineCap='round';c.lineJoin='round';

 for(const [x,y,xx,yy,tie] of leads){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);
  c.strokeStyle=tie?'#fffae9':'#fffdf080';c.lineWidth=tie?3:2.1;c.stroke();
  c.lineWidth=tie?1.15:1;c.strokeStyle=tie?'#344f61':cluster?'#47596048':'#45586799';c.stroke()
 }
 if(userPos){const [x,y]=project(userPos);c.fillStyle='#237bec27';c.beginPath();c.arc(x,y,19,0,7);c.fill();c.fillStyle='#196ad4';c.beginPath();c.arc(x,y,7,0,7);c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke()}

}
let pointers=new Map(), moved=0;
frame.addEventListener('pointerdown',e=>{if(e.button!==0)return;pointers.set(e.pointerId,[e.clientX,e.clientY]);moved=0});
frame.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId))return;
 let p=pointers.get(e.pointerId),dx=e.clientX-p[0],dy=e.clientY-p[1];
 moved+=Math.abs(dx)+Math.abs(dy);if(moved<5)return;
 if(!frame.hasPointerCapture(e.pointerId))frame.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(pointers.size===1)centerMapAt(center[0]-dx/s,center[1]-dy/s);
 else {let q=[...pointers.entries()].find(x=>x[0]!==e.pointerId)[1],box=frame.getBoundingClientRect();
 zoom(Math.hypot(q[0]-e.clientX,q[1]-e.clientY)/Math.max(1,Math.hypot(q[0]-p[0],q[1]-p[1])),(q[0]+e.clientX)/2-box.left,(q[1]+e.clientY)/2-box.top)}
});
for(let k of ['pointerup','pointercancel'])window.addEventListener(k,e=>pointers.delete(e.pointerId));
frame.addEventListener('click',e=>{if(moved>5&&e.detail!==0){e.stopPropagation();return}if(!e.target.closest('button')&&selected){selected=null;schedule()}},true);
frame.addEventListener('wheel',e=>{e.preventDefault();const rect=frame.getBoundingClientRect();zoom(Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.003),e.clientX-rect.left,e.clientY-rect.top)},{passive:false});
frame.addEventListener('dblclick',e=>{if(!e.target.closest('button')){const z=frame.getBoundingClientRect();zoom(1.55,e.clientX-z.left,e.clientY-z.top)}});
frame.addEventListener('keydown',e=>{
 if(['+','=','-'].includes(e.key))zoom(e.key==='-'?.75:1.34);
 if(e.key.startsWith('Arrow')){e.preventDefault();centerMapAt(center[0]+(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0)*65/s,center[1]+(e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0)*65/s)}
});
function locate(){
 if(!navigator.geolocation)return notify('此浏览器不支持定位，可打开地点用高德导航');
 notify('正在获取当前位置…');
 navigator.geolocation.getCurrentPosition(({coords:c})=>{
  const x=(c.longitude-118.7)*94450,y=(32.08-c.latitude)*110900;
  if(x<1100||x>40000||y<-11000||y>19800)return notify('你在地图范围外，可点选地点用高德导航');
  userPos=[x,y];s=Math.max(s,.9);centerMapAt(x,y);notify('蓝点是本次定位，误差约 '+Math.round(c.accuracy)+' 米')
 },()=>notify('未能定位，请允许位置权限或使用高德导航'),{timeout:9000,enableHighAccuracy:true})
}
initMap();
