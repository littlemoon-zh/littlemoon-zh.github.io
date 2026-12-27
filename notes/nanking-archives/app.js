if(location.hostname.endsWith('.chatgpt.site'))document.documentElement.classList.add('hosted');
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const glyphs={
 users:'M2 20v-2.5a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5V20M9 3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7m6 0a3.5 3.5 0 0 1 0 7m2 3a5 5 0 0 1 5 5v2',
 book:'M3 3Q8 2 12 5Q16 2 21 3V20Q16 19 12 22Q8 19 3 20ZM12 5v17',
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
 road:'M4 20L9 4M20 20 15 4M12 5v3m0 4v2m0 4v2',
 mount:'M2 19l7-12 5 8 3-5 5 9zM7 11l2 1 2-1M16 5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
 library:'M2 9L12 3l10 6H2zM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
 bookmark:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z',
 search:'M17 10.5a6.75 6.75 0 1 0-13.5 0 6.75 6.75 0 1 0 13.5 0ZM15.5 15.5l5 5',
 info:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 11v5m0-9v.4',
 clock:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 6v6l4 2',
 pin:'M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0ZM14.4 10a2.4 2.4 0 1 0-4.8 0 2.4 2.4 0 1 0 4.8 0',

 flip:'M7 4v16m-3-3 3 3 3-3M17 20V4m-3 3 3-3 3 3',
 switch:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
 fit:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
 gps:'M19.5 12a7.5 7.5 0 1 0-15 0 7.5 7.5 0 1 0 15 0ZM12 2v4m0 12v4M2 12h4m12 0h4M14 12a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',close:'M6 6l12 12M18 6 6 18',check:'M4 12l5 5L20 6',
 nav:'M3 10L21 3l-7 18-2.8-8.2L3 10Z',copy:'M8 8h12v13H8zM4 16V3h12',
 list:'M4 6h.2M8 6h12M4 12h.2M8 12h12M4 18h.2M8 18h12',
};
function icon(k){return '<svg viewBox="0 0 24 24" class="icon glyph-'+k+'" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[k]+'"/></svg>'}
$$('i[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('njgov:'+k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem('njgov:'+k,JSON.stringify(v))}catch{notify('浏览器禁用了本地存储，仅本次浏览有效')}};
let saved=new Set(read('saved',[])),done=new Set(read('done',[]));
function notify(msg){$('#toast').hidden=false;$('#toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,3000)}
function star(p){return '<button data-star="'+p.id+'" title="收藏" aria-label="收藏'+p.name+'" aria-pressed="'+saved.has(p.id)+'" class="star">'+icon('bookmark')+'</button>'}
function visit(p){return '<button data-visit="'+p.id+'" class="secondary" aria-pressed="'+done.has(p.id)+'">'+icon('check')+(done.has(p.id)?'已到访':'标记到访')+'</button>'}
const dlg=$('#dialog');
const pic=id=>'img/'+id+'.webp';
const byId=id=>places.find(p=>p.id===id);

const topics=['全部','蒋介石','戴笠','将领公馆','特务机关','党政军务','事件现场','饭店会所'];
const colors=['#23425a','#23425a','#23425a','#216961','#92362e','#315c8b','#a16123','#70517b'];
const color=p=>colors[topics.indexOf(p.tags[0])]||colors[0];
const connections={};
const headlines={};
const featured=p=>p.photos[0];
let view='map',topic='全部',intact=false,selected=null,hovered=null,toastTimer,detailPlace=null,photoIndex=0,results=[],query='',subject='',eventIndex=-1;
const eventPlaces=i=>events[i][3].split(' ').map(byId);
let subset='';
const subsetLabels={'new':'新增地点','houses':'老建筑实景','doors':'门牌考证'};
function matchScope(p,k){
 if(k==='new')return p.fresh;
 if(k==='houses')return p.facade;
 if(k==='doors')return p.refs?.some(r=>getReg(r).door);
 return true
}
function showPart(k){
 subset=k;view='map';subject='';eventIndex=-1;topic='全部';intact=false;closeList();filterMap();
}
function matches(p){
 if(view==='saved')return saved.has(p.id);
 if(view==='map'&&!matchScope(p,subset))return false;
 if(subject&&!p.people.includes(subject))return false;
 return (topic==='全部'||p.tags.includes(topic))&&(!intact||p.building)
}
const markColor=p=>'<i style="--c:'+color(p)+'" class="key"></i>';
const shortPhoto=p=>'<img class="preview '+(featured(p)[2]?'doc':'')+'" src="'+pic(featured(p)[0])+'" alt="" loading="lazy">';
function listEntry(p){
 return '<article data-id="'+p.id+'"><button class="read" data-read="'+p.id+'">'+shortPhoto(p)+'<span class="desc"><span class="eyebrow">'+markColor(p)+p.tags[0]+'<span>·</span>'+p.year+'</span><strong>'+p.name+'</strong><span class="lede">'+p.alias+'</span><small>'+icon('pin')+p.address+'</small></span></button>'+star(p)+'</article>'
}
const profiles=[
 ['周佛海','西流湾的低调俱乐部与军统联络','zhou','zhou'],['汪精卫','战前行政院长、汪伪政权首脑','wang'],['胡琏','国民革命军第十八军军长','d76'],['张灵甫','整编第七十四师师长','d45'],['王芃生','军事委员会国际问题研究所主任','spy'],['冷欣','陆军总司令部副参谋长','d97','w272'],['郑介民','戴笠身后接掌军统','d65','w270'],['俞济时','侍卫工作与军务局人事','d89','w269'],['陈诚','参谋总长，字辞修','d68','w268'],['汤恩伯','陆军将领、战后购入珞珈路住宅','d71'],['邵力子','参与国共谈判、与傅学文办学','d100','w273'],['朱家骅','教育部长、中研院负责人','d94'],['王世杰','教育部长、外交部长','d57b'],['周至柔','空军总司令','d72'],['蒋纬国','蒋介石之子、装甲兵将领','d67'],['宋庆龄','中国民权保障同盟发起人','yangtze'],
 ['蒋介石','国民政府军事委员会委员长','qilu'],['戴笠','复兴社特务处处长、军统负责人','jia','daiPortrait'],['李宗仁','桂系将领、副总统、代总统','li'],['何应钦','军政部长、中国战区受降主官','sur'],['张学良','东北军将领、西安事变当事人','song','jiangzhang'],['白崇禧','桂系将领、国防部长','bai'],['宋希濂','第三十六师师长','gate'],['吴石','军政部要员、情报人员','pu','wu'],['毛人凤','军统主任秘书、保密局负责人','mao','mao'],['徐恩曾','党务调查科主任、中统负责人','qian'],['周镐','军统南京站站长','jiao'],['陈立夫','国民党中央组织部部长','brothers'],['陈果夫','国民党中央组织部要员','brothers','guofu'],['孙科','立法院院长、行政院院长','sunke'],['宋子文','财政部长、行政院院长','song'],['唐生智','南京卫戍军司令长官','rail'],['顾祝同','第三战区司令长官','gu'],['何遂','军事教育家、立法委员','pu'],['尚振声','军统南京区情报人员','shop','shang'],['陈布雷','蒋介石的机要幕僚','chen','chen'],['蒋经国','1948 年为孙科助选','central'],['宋美龄','参与西安事变斡旋','airport'],['薛岳','长沙会战指挥官','xue'],['范汉杰','锦州守军指挥官','fan','fan'],['桂永清','海军总司令','gui'],['陈调元','军事参议院院长','shude','shude'],['钱壮飞','徐恩曾的机要秘书','qian','qianExtra'],['孔祥熙','财政部长、行政院院长','kong']
];
const peopleNames=[...new Set(places.flatMap(p=>p.people))];
function directory(){
 let body=profiles.map(([name,role,ref,img])=>'<button class="profile" data-person="'+name+'"><img loading="lazy" alt="" src="'+pic(img||featured(byId(ref))[0])+'"><span><b>'+name+'</b><small>'+role+'</small><em>'+places.filter(p=>p.people.includes(name)).length+' 处相关地点</em></span></button>').join('');
 return '<div class="collection directory"><h1>人物索引</h1><p>点人名，在地图上看相关的住处、办公地点和事件现场。</p><div class="persons">'+body+'</div><h2>更多相关人物</h2><div class="tags">'+peopleNames.filter(n=>!profiles.some(p=>p[0]===n)).sort((a,b)=>a.localeCompare(b,'zh')).map(tagPerson).join('')+'</div></div>'
}
function tagPerson(name){return '<button data-person="'+name+'">'+name+'</button>'}
function chronicles(){
 return '<div class="collection directory"><h1>事件簿</h1><p>按发生时间查找事件。点地名读现场记录，或把同一事件的地点一起显示在地图上。</p><div class="chronicles">'+events.map((e,i)=>[...e,i]).sort((a,b)=>a[0].localeCompare(b[0],'zh')).map(([date,title,desc,,i])=>{
  let list=eventPlaces(i);
  return '<article class="chronicle"><time>'+date+'</time><button class="scene" data-read="'+list[0].id+'"><img loading="lazy" alt="'+list[0].name+'" src="'+pic(featured(list[0])[0])+'"></button><div><h2>'+title+'</h2><p>'+desc+'</p><div class="related">'+list.map(p=>'<button data-read="'+p.id+'">'+p.short+'</button>').join('')+'</div><button class="eventMap" data-event="'+i+'">'+icon('map')+'地图查看 · '+list.length+' 处</button></div></article>'
 }).join('')+'</div></div>'
}
function updateUrl(id=''){
 const h=id?'site-'+id:view==='register'&&registerFilter==='复查14处'?'follow':view!=='map'?view:subset?subset:subject?'person-'+subject:eventIndex>=0?'event-'+eventIndex:topic!=='全部'?'tag-'+topic:'';
 try{history.replaceState(null,'',location.pathname+location.search+(h?'#'+encodeURIComponent(h):''))}catch{}
}
function render(){
 results=eventIndex>=0?eventPlaces(eventIndex).filter(matches):places.filter(matches);
 if(view==='map'&&subset==='houses'){
  const rank=p=>p.entry?0:p.reviewed?1:2;
  results.sort((a,b)=>rank(a)-rank(b))
 }
 $('#bar').hidden=view!=='map';
 $('#topics').innerHTML=topics.map((k,i)=>'<button data-topic="'+k+'" aria-pressed="'+(subject?subject===k:eventIndex<0&&topic===k&&!(subset&&k==='全部'))+'">'+(i>=3?'<i class="key" style="--c:'+colors[i]+'"></i>':'')+k+'</button>').join('');
 $('#standing').setAttribute('aria-pressed',intact);
 const empty='<div class="empty">'+icon(view==='saved'?'bookmark':'search')+'<h2>'+(view==='saved'?'还没有收藏':'暂时没有符合条件的地点')+'</h2><p>'+(view==='saved'?'点击地点旁的书签即可收藏。':'可点“全部”恢复所有地点。')+'</p><button class="secondary" data-do="home">查看全部地点</button></div>';
 $('#count').textContent=results.length+' 处';
 $('#listname').textContent=subsetLabels[subset]||subject||(eventIndex>=0?events[eventIndex][1]:topic==='全部'?(intact?'老建筑尚存':'全部地点'):topic);
 $('#walk').hidden=view!=='map';$('#catalog').hidden=view==='map';
 $$('#tabs button').forEach(el=>el.setAttribute('aria-current',view===el.dataset.view?'page':'false'));
 if(view==='map'){
  $('#timeline').innerHTML=results.map(listEntry).join('')||empty;
  $('#timeline').scrollTop=0;
  $$('#timeline article').forEach(el=>{el.onmouseenter=()=>highlight(el.dataset.id);el.onmouseleave=()=>highlight(null)})
 }else{
  $('#catalog').innerHTML=view==='register'?directoryPage():view==='people'?directory():view==='events'?chronicles():'<div class="collection directory"><h1>我的收藏<small>'+results.length+' 处</small></h1><div id="saves">'+results.map(listEntry).join('')+'</div>'+(!results.length?empty:'')+'</div>';
  if(view==='register')initRegister();$('#catalog').scrollTop=0
 }
 updateUrl()
}
function filterMap(reset=true){
 selected=null;hovered=null;render();if(view==='map'){resize(reset);fit()}
}
function highlight(id){
 hovered=id;
 $$('#timeline article').forEach(el=>el.classList.toggle('hot',el.dataset.id===id));
 if(view==='map')schedule()
}
function closeList(){
 $('#walk').classList.remove('open');let btn=$('[data-do="toggleList"]');btn.textContent='展开列表';btn.setAttribute('aria-expanded',false)
}
function switchView(v){
 subset='';
 if(v==="map"&&typeof extent!=="undefined")extent="urban";
 eventIndex=-1;subject="";view=v;topic='全部';intact=false;closeList();filterMap();$('#topics').scrollLeft=0
}

function showMap(who='',event=-1,tag='全部',keep=false){
 if(dlg.open)dlg.close();view='map';subject=who;eventIndex=event;topic=tag;if(!keep)intact=false;if(!keep||tag==='全部')subset='';
 closeList();filterMap();$('#topics').scrollLeft=0
}
function go(p){
 dlg.close();if(view!=='map'||!results.includes(p)){showMap()}
 closeList();resize(false);selected=p;hovered=null;
 s=Math.max(.64,s);centerMapAt(...p.pos);
 const el=$('#timeline [data-id="'+p.id+'"]');if(el)$('#timeline').scrollTop=el.offsetTop;
}

function modal(type,html){
 dlg.className=type;dlg.innerHTML='<button autofocus data-do="close" class="dismiss" aria-label="关闭">'+icon('close')+'</button>'+html;
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
}
function link(url,label){
 return '<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+'</a>'
}
function credit(id){
 if(id==='plaque')return '现场照片 · 私人提供';
 if(photoSources[id])return link(photoSources[id][1],photoSources[id][0])+(photoSources[id][2]?' · '+link('https://creativecommons.org/licenses/'+photoSources[id][2]+'/','CC BY 4.0'):'');
 const [author,lic,f]=credits[id]||[];if(!f)return "影像来源待核";
 const commons=link('https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(f.replaceAll(' ','_')),author+' / Wikimedia Commons');
 return commons+' · '+(lic==='PD'?'公有领域':lic==='CC0'?'CC0':link('https://creativecommons.org/licenses/'+lic+'/','CC '+lic.replace('/',' ').toUpperCase()))
}
function gallery(p){
 const [id,title,doc]=p.photos[photoIndex];
 const scan=/^(guoda|paper|mil25|sunhouse|central|build|yangletter|sanyuanmap)/.test(id);
 return '<button data-do="zoom" aria-label="'+(scan?'放大原页':'放大照片')+'" class="hero-photo '+(doc||p.entry||p.scene?'historical':'')+'"><img src="'+pic(id)+'" alt="'+title+'">'+(scan?'<span class="enlarge">放大原页 ＋</span>':'')+'</button>'+
 (p.photos.length>1?'<div class="strip">'+p.photos.map(([ph,txt],i)=>'<button data-photo="'+i+'" aria-label="'+txt+'" aria-pressed="'+(i===photoIndex)+'"><img src="'+pic(ph)+'" alt=""></button>').join('')+'</div>':'')+
 '<div class="caption"><b>'+title+'</b>　'+credit(id)+'</div>'
}
function detail(p,idx=0){
 detailPlace=p;photoIndex=idx;updateUrl(p.id);selected=p;hovered=null;if(view==='map')schedule();
 const relation=[...new Set([...(p.related||[]),...(connections[p.id]||[])])].filter(k=>k!==p.id&&byId(k));
 const articles=[...new Set([p.source,p.more,...(p.extra||[])].filter(Boolean))];
 const label=url=>url.includes('amap.com')?'门牌定位':url.includes('tcmb.')?'馆藏选票':url.includes('wikisource')?'《申报》':url.includes('wlj.')?'文保资料':url.includes('dfz.nanjing')?'地方志':url.includes('dsb.nanjing')?'南京党史':url.includes('nju.edu.cn')?'南京大学':url.includes('19371213.com.cn/lijixiang/')&&url.endsWith('lijixiang/')?'预约参观':url.includes('yht.nanjing')?'南京红色在线':'史料';
 const lookup='https://uri.amap.com/search?keyword='+encodeURIComponent('南京市'+p.address.split(' · ')[0])+'&city='+encodeURIComponent('南京')+'&src=nankingarchives&callnative=1';
 const mapPoint='https://uri.amap.com/marker?position='+p.coord.join(',')+'&name='+encodeURIComponent(p.anchor||p.name)+'&coordinate=gaode&callnative=1&src=nankingarchives';
 const content='<div id="photo">'+gallery(p)+'</div><div class="details"><div class="tags">'+p.tags.map(k=>'<button data-topic="'+k+'">'+k+'</button>').join('')+'</div>'+
 '<div class="titleline"><h2>'+p.name+'</h2>'+star(p)+'</div><button class="address" data-copy="'+p.id+'">'+icon('pin')+p.address+icon('copy')+'</button>'+
 '<div class="meta">'+p.year+'　/　'+p.access+'</div><h3>'+p.alias+'</h3><p>'+p.history+'</p>'+
 (p.chapters||[]).map(([title,txt])=>'<h3>'+title+'</h3><p>'+txt+'</p>').join('')+
 '<section class="spot"><b>现场辨认</b><p>'+p.look+'</p>'+(p.anchor?'<small>'+icon('pin')+'地图标在'+p.anchor+'</small>':'')+'</section>'+
 (p.anchor&&p.fresh?'<div class="rlookup">'+link(lookup,'在高德中查找门牌 ↗')+'</div>':'')+
 (p.people.length?'<div class="related"><b>相关人物</b>'+p.people.map(tagPerson).join('')+'</div>':'')+
 events.map(([date,title,txt,ids],i)=>ids.split(' ').includes(p.id)?'<div class="related"><b>相关事件</b><button data-event="'+i+'">'+title+'</button></div>':'').join('')+
 (relation.length?'<div class="related"><b>相关地点</b>'+relation.map(k=>'<button data-read="'+k+'">'+byId(k).short+'</button>').join('')+'</div>':'')+
 (p.docs?.length?docsList(p.docs):'')+recordLink(p)+'<div class="sources">'+articles.filter(u=>!p.docs?.some(d=>d[1]===u)).map((url,i)=>link(url,label(url)+' '+(i+1))).join('')+'</div></div>'+
 '<div class="actions sticky"><button class="secondary" data-go="'+p.id+'">'+icon('map')+'看位置</button>'+visit(p)+'<a class="primary" rel="noopener" target="_blank" href="'+mapPoint+'">'+icon('pin')+'高德地图</a></div>';
 modal('detail',content)
}
function search(){
 modal('finder','<h2>搜索人物、门牌或事件</h2><label>'+icon('search')+'<input type="search" id="query" placeholder="试试鸡鹅巷、军统或蒋介石"></label><div id="hits"></div>');
 const ip=$('#query');ip.value=query;ip.focus();ip.select();
 function refresh(){
  query=ip.value;
  const q=query.toLowerCase().replace(/\s/g,'');
  const list=places.filter(p=>[p.name,p.alias,p.address,p.short,p.history,p.look,p.tags.join(''),p.people.join(''),events.filter(e=>e[3].split(' ').includes(p.id)).map(e=>e[1]).join(''),(p.chapters||[]).flat().join(''),p.keywords||''].join('').toLowerCase().replace(/\s/g,'').includes(q));
  $('#hits').innerHTML=list.map(p=>'<button data-read="'+p.id+'">'+shortPhoto(p)+'<span><b>'+p.name+'</b><small>'+p.address+' · '+p.alias+'</small></span></button>').join('')||'';
 if(q)$('#hits').insertAdjacentHTML('beforeend','<button class="searchreg" data-findreg>在全部文保名录中继续查找 ↗</button>')
 }
 ip.oninput=refresh;ip.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#hits button')?.click()};refresh()
}
function info(){
 modal('guide','<h2>南京政事地图</h2><p>从 1927 年南京国民政府成立，到 1949 年南京易手，共收录 '+places.length+' 处地点。1937 年底至 1945 年间南京沦陷，国民政府迁往重庆。其间的条目涉及留在南京活动的情报人员、日伪机构及战后接收。</p><h3>怎么读这张地图</h3><p>点图钉读故事，点照片看大图。名录上方选“复查14处”，可以读旧报和通信录。原件的页码从扫描文件首页起算。另可单看新增地点、附老建筑实景的地点、或已考证的门牌。选地图上方的“全部”可以退出这几种筛选。选“人物”或“事件”，可以只看与之相关的地点。“看位置”放大周边道路，“高德地图”打开对应的标记。</p><p>底图采用当代街道。城区视图中，带箭头的圆点表示图外方位，切到全域可看真实分布。地点密集时，圆点会错开。手机上相邻的地点合成带数字的圆点，点开可选具体地址，也可以切到“逐点显示”。门牌变动、旧址已拆或院落不开放时，图钉可能落在街口或公开入口。请留意每条记录里的“现场辨认”。</p><h3>老建筑和影像</h3><p>“老建筑尚存”依据所引资料，包括部分建筑保留的院落。“老建筑实景”进一步选取有建筑或院门实拍的地点，照片年代以图注和来源为准。房屋的保存与开放状况可能变化。住宅、托幼及办公区域请从公共道路观察，军事管理区域请勿进入或拍摄。</p><p>图注区分原址实景、附近街景、历史影像和人物资料。点图下的署名或条目末尾的史料链接，可查阅来源。图片做了尺寸和格式转换。</p><h3>定位与记录</h3><p>新增门牌多定位到所在街段。按图找到街区后，请核对门牌和照片。只在点击定位时读取一次位置。设备坐标可能有偏差。收藏和到访记录保存在当前浏览器内。高德地图采用 GCJ-02 坐标。</p><h3>地图与字体</h3><p>底图来自 '+link('https://download.geofabrik.de/asia/china/jiangsu.html','Geofabrik 江苏数据')+'，© OpenStreetMap 贡献者。<a href="streets.json" download>本地街道数据</a>按 '+link('https://opendatacommons.org/licenses/odbl/1-0/','ODbL')+' 提供。标题使用 <a href="OFL.txt" target="_blank">Noto Serif SC</a>。</p>')
}
function docsList(docs){
 return '<section class="doclist"><h3>影印本与出处</h3>'+docs.map(([txt,url])=>link(url,txt)).join('')+'</section>'
}
function readPage(photo,back){
 const [id,title]=photo;
 modal('reader','<div class="readerbar"><button data-do="'+(back?'back':'closepage')+'">'+(back?'返回详情':'返回名录')+'</button><button data-scale="-1" aria-label="缩小原页">−</button><button data-scale="0">适合宽度</button><button data-scale="1" aria-label="放大原页">＋</button></div><div class="paperpage" tabindex="0"><img src="'+pic(id)+'" alt="'+title+'"></div><div class="caption">'+title+'　'+credit(id)+'</div>');
 const box=$('.paperpage'),im=$('.paperpage img');let z=1;
 function resizePage(dir){
  const k=z;
  const mx=box.scrollLeft+box.clientWidth/2,my=box.scrollTop+box.clientHeight/2;
  z=dir?Math.max(1,Math.min(5,z+dir*.75)):1;
  im.style.width=(z*100)+'%';
  box.scrollTo(mx*z/k-box.clientWidth/2,my*z/k-box.clientHeight/2);
 }
 $$('.readerbar [data-scale]').forEach(b=>b.onclick=()=>resizePage(+b.dataset.scale));
 im.onclick=()=>resizePage(z>=3?0:1);
}
const actions={
 closepage:()=>dlg.close(),
 home:()=>switchView('map'),search,info,close:()=>dlg.close(),
 zoom:()=>{const [id,t]=detailPlace.photos[photoIndex];if(/^(guoda|paper|mil25|sunhouse|central|build|yangletter|sanyuanmap)/.test(id))return readPage(detailPlace.photos[photoIndex],true);modal('lightbox','<button data-do="back"><img src="'+pic(id)+'" alt="'+t+'"><span>返回详情</span></button>')},
 back:()=>detail(detailPlace,photoIndex),
 toggleList:()=>{const on=$('#walk').classList.toggle('open');let b=$('[data-do="toggleList"]');b.textContent=on?'收起列表':'展开列表';b.setAttribute('aria-expanded',on)},
 urban:()=>{selected=null;extent='urban';fit()},overview:()=>{selected=null;extent='overview';fit()},fit:()=>{selected=null;extent='overview';fit()},locate:()=>locate(),plus:()=>zoom(1.4),minus:()=>zoom(1/1.4)
};
dlg.addEventListener('close',()=>{if(!dlg.open&&detailPlace&&readLink()==='site-'+detailPlace.id)updateUrl();if(view==='map')schedule()});
document.addEventListener('click',async e=>{
 if(e.target===dlg&&!(e.clientX>dlg.getBoundingClientRect().left&&e.clientX<dlg.getBoundingClientRect().right&&e.clientY>dlg.getBoundingClientRect().top&&e.clientY<dlg.getBoundingClientRect().bottom)){dlg.close();return}
 const el=e.target.closest('button');if(!el)return;
 const d=el.dataset;
 if(d.do)actions[d.do]?.();
 if(d.part){showPart(d.part);return}
 if(d.view){if(d.view==='register'){registerFilter='门牌';regQuery=''}switchView(d.view)}
 if(d.topic){if(d.topic==='全部'&&subset){switchView('map')}else showMap('',-1,topic===d.topic&&!dlg.open?'全部':d.topic,!dlg.open)}
 if(d.person){if(topics.includes(d.person))showMap('',-1,d.person);else showMap(d.person)}
 if(d.event!=null)showMap('',Number(d.event));
 if(el.id==='standing'){intact=!intact;filterMap()}
 if(d.read)detail(byId(d.read));
 if(d.go)go(byId(d.go));
 if(d.photo!=null){photoIndex=Number(d.photo);$('#photo').innerHTML=gallery(detailPlace)}
 if(d.star){
  if(saved.has(d.star))saved.delete(d.star);else saved.add(d.star);save('saved',[...saved]);
  $$('[data-star="'+d.star+'"]').forEach(x=>x.setAttribute('aria-pressed',saved.has(d.star)));
  if(view==='saved'){render();if(dlg.open)updateUrl(detailPlace.id)}
 }
 if(d.visit){
  const id=d.visit;
  if(done.has(id))done.delete(id);else done.add(id);save('done',[...done]);el.outerHTML=visit(byId(id))
 }
 if(d.copy){const addr='南京市'+byId(d.copy).address;try{await navigator.clipboard.writeText(addr);el.lastElementChild.outerHTML=icon('check')}catch{el.textContent=addr}}
});
function readLink(){
 try{return decodeURIComponent(location.hash.slice(1))}catch{return ''}
}
function openLink(initial){
 if(dlg.open)dlg.close();
 if(initial.startsWith('site-')&&byId(initial.slice(5)))detail(byId(initial.slice(5)));
 else if(Object.hasOwn(subsetLabels,initial))showPart(initial);
 else if(initial==='follow'){regQuery='';registerFilter='复查14处';switchView('register')}
 else if(initial==='register'){regQuery='';registerFilter='门牌';switchView('register')}
 else if(['people','events','saved','register'].includes(initial))switchView(initial);
 else if(initial.startsWith('person-')&&peopleNames.includes(initial.slice(7)))showMap(initial.slice(7));
 else if(initial.startsWith('tag-')&&topics.includes(initial.slice(4)))showMap('',-1,initial.slice(4));
 else if(/^event-\d+$/.test(initial)&&events[+initial.slice(6)])showMap('',+initial.slice(6));
 else switchView('map')
}
let registerFilter='门牌',regQuery='';
const clean=s=>s.toLowerCase().replace(/[\s、·，、之\-—]/g,'').replaceAll('號','号');
const regKinds=['门牌','复查14处','已上图','待考','全国重点','省级','市级','全部'];
const getReg=k=>registry.find(r=>r.id===k);
function regMatches(r){
 const q=clean(regQuery);
 const combined=[r.name,r.addr,r.area,r.year,r.note||'',...(r.trace?.slice(0,2)||[]),...(r.dossiers||[]).flatMap(d=>[d.address,d.who,d.story,d.now]),...(r.ids||[]).flatMap(i=>{let p=byId(i);return [p.name,p.alias,p.address,p.people.join(''),p.history,p.keywords]})].join(' ');
 return (registerFilter==='复查14处'&&r.trace||registerFilter==='全部'||r.level===registerFilter||registerFilter==='门牌'&&r.door||registerFilter==='已上图'&&r.ids?.length||registerFilter==='待考'&&r.door&&/待考|争议|未找到|有分歧|未核准|缺能|未查到|尚无依据/.test(combined))&&clean(combined).includes(q)
}
function directoryPage(){
 return '<div class="collection directory registry"><div class="regtop"><div><h1>南京文保名录</h1><p>三份名录共 '+registry.length+' 项，其中近现代 304 项。按名录原名和门牌查找，点地名看照片与史事。</p></div><div class="origin">'+['全国重点','省级','市级'].map((n,i)=>link(official['npc'[i]],n+'原文 ↗')).join('')+'</div></div>'+
 '<div class="subsets">'+Object.entries(subsetLabels).map(([k,v])=>'<button class="rgo" data-part="'+k+'">'+icon('map')+v+' · '+places.filter(p=>matchScope(p,k)).length+' 处</button>').join('')+'</div>'+
 '<div class="regtools"><label>'+icon('search')+'<input id="regq" aria-label="检索名录" type="search" placeholder="门牌、旧称、住户或机构"></label><div class="scopes">'+regKinds.map(n=>'<button data-scope="'+n+'">'+n+'</button>').join('')+'</div></div>'+
 '<p class="rmeta" aria-live="polite"></p><div id="records"></div></div>'
}
function drawRegister(){
 const list=registry.filter(regMatches);
 if(registerFilter==='复查14处'){
  const rank=['c95','c176','c120','c121'];
  list.sort((a,b)=>(rank.includes(a.id)?rank.indexOf(a.id):8)-(rank.includes(b.id)?rank.indexOf(b.id):8))
 }
 if(registerFilter==='门牌'){
  const priority=['c95','c176','c120','c63','c76','c77','c89','c78','c45','c94','c65','c72','c100','c71','c67','c68','c57','c81'];
  const rank=r=>priority.includes(r.id)?priority.indexOf(r.id):r.ids?.length?20:30;
  list.sort((a,b)=>rank(a)-rank(b))
 }
 $$('.scopes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scope===registerFilter));
 $('.rmeta').textContent=registerFilter==='复查14处'?list.length+' / 14 处　两处查到姓名和确切通信门牌。展开「查考记录」看房屋现况与出处。旧门牌与现存房屋的对应关系仍待核实。':list.length+' 项　'+(registerFilter==='门牌'?'含 79 项以「民国建筑」命名的记录及相关门牌。':'')+'名录登记不代表原楼完整或对外开放。';
 $('#records').innerHTML=list.map(r=>{
  const points=(r.ids||[]).map(byId),ds=r.dossiers||[],img=points[0]?.photos[0]||ds.find(d=>d.photo)?.photo,subtitle=ds.filter(d=>d.who!=='待考').map(d=>d.who).join(' / ');
  const open=points.length?'data-read="'+points[0].id+'"':'data-fold="'+r.id+'"';
  const titles=points.map(p=>'<button class="rgo" data-read="'+p.id+'">'+icon('pin')+p.name+'</button>').join('');
  let t=ds.map(d=>'<section><h3>'+d.address+'　'+d.who+'</h3><p>'+d.story+'</p><p><b>现场</b>　'+d.now+'</p>'+(d.photo&&!points.length?'<details><summary>查看照片</summary><img loading="lazy" src="'+pic(d.photo[0])+'" alt="'+d.photo[1]+'"><div class="caption">'+d.photo[1]+' · '+credit(d.photo[0])+'</div></details>':'')+'<div class="origin">'+d.sources.map((u,i)=>link(u,'资料 '+(i+1)+' ↗')).join('')+'</div></section>').join('');
  if(r.note)t+='<p>'+r.note+'</p>';
  if(r.links)t+='<div class="origin">'+r.links.map((u,i)=>link(u,'资料 '+(i+1)+' ↗')).join('')+'</div>';
  if(r.see)t+='<div class="related"><b>另见</b>'+r.see.map(i=>'<button data-read="'+i+'">'+byId(i).short+'</button>').join('')+'</div>';
  let lead='';
  if(r.trace){
   const [label,text,docs]=r.trace;
   const head='<div class="finding"><b>'+label+'</b><p>'+text+'</p></div>';
   const plates=(r.plates||[]).map(([id,caption],i)=>'<button class="rgo" data-plate="'+r.id+'" data-sheet="'+i+'">'+icon('library')+'读原页</button>').join('');
   if(registerFilter==='复查14处')lead=head+plates;
   t=(lead?'':head+plates)+docsList(docs)+t
  }
  let fold='<details id="fold-'+r.id+'"><summary>查考记录</summary>'+t+'</details>';
  return '<article id="reg-'+r.id+'" class="regrow">'+(img?'<button '+open+' class="rimage '+(img[2]?'scanthumb':'')+'"><img loading="lazy" alt="'+img[1]+'" src="'+pic(img[0])+'"></button>':'<span class="regnum">'+r.level+'<strong>'+r.seq+'</strong></span>')+
   '<div class="regtext"><small>'+[r.area,r.year,r.group].join('　')+'</small><h2>'+r.name+'</h2><div class="regaddr">'+r.addr+'</div>'+(subtitle?'<p class="who">'+subtitle+'</p>':ds.length?'<p class="who">原住人待考</p>':'')+
   lead+(titles?'<div class="racts">'+titles+'</div>':'')+(t?fold:'')+'</div><div class="rsource">'+link(r.url,r.level+' · 第 '+r.page+' 页 ↗')+'</div></article>'
 }).join('')||'<p class="empty">未找到相关记录。试试「全部」或删掉门牌中的“号”。</p>'
}
function initRegister(){
 const ip=$('#regq');ip.value=regQuery;
 ip.oninput=()=>{regQuery=ip.value;drawRegister()};
 drawRegister()
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el)return;
 let d=el.dataset;
 if(d.scope){registerFilter=d.scope;drawRegister();updateUrl()}
 if(d.plate){readPage(getReg(d.plate).plates[Number(d.sheet)],false)}
 if(d.fold){let entry=$('#fold-'+d.fold);if(entry){entry.open=true;entry.querySelector('details')?.setAttribute('open','');entry.scrollIntoView({block:'nearest'})}}
 if(d.regid){dlg.close();registerFilter='全部';regQuery=getReg(d.regid).name;switchView('register');const fold=$('#fold-'+d.regid);if(fold)fold.open=true}
 if(d.findreg!=null){dlg.close();registerFilter='全部';regQuery=query;switchView('register')}
});
function recordLink(p){
 return !(p.refs?.length)?'':'<section class="reglinks"><h3>文保名录原文</h3>'+p.refs.map(getReg).map(r=>'<div><button data-regid="'+r.id+'">'+r.name+'</button>'+link(r.url,r.level+' · 第 '+r.page+' 页 ↗')+'</div>').join('')+'</section>'
}


const initial=readLink();
render();
window.addEventListener('DOMContentLoaded',()=>{if(initial)openLink(initial)});
window.addEventListener('hashchange',()=>openLink(readLink()));
