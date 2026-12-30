(()=>{
'use strict';
const $=id=>document.getElementById(id),ui=$('main'),sheet=$('sheet'),dlg=$('dialog');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
 notes:'M6 3h13a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 3v18m3-13h6m-6 4h4',
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 graph:'M11 7 6 16m12 0-5-9M8 18h8M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0m14 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 life:'M12 21 4 13C-2 6 7 0 12 7 17 0 26 6 20 13Z',
 plus:'M5 12h14M12 5v14',close:'M6 6l12 12M18 6 6 18',
 find:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
 tune:'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0m5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
 water:'M12 2Q4 12 4 15a8 8 0 0 0 16 0Q20 12 12 2ZM8 15q0 3 3 3',
 sleep:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11ZM17 3v6m-3-3h6',
 check:'M5 12l5 5 9-10',date:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
 chat:'M21 11a9 8 0 0 1-12 8l-6 2 2-5a9 8 0 1 1 16-5ZM8 11h.1m3.9 0h.1m3.9 0h.1',
 save:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',back:'M5 12h14m-7-7-7 7 7 7',
 pencil:'M4 16 17 3l4 4L8 20l-5 1Z M14 6l4 4', bin:'M3 6h18M9 3h6M6 6l1 15h10l1-15M10 10v7m4-7v7',
 flag:'M5 21V4q4-2 7 0t8 0v10q-4 2-8 0t-7 0',
 sparkle:'M10 3Q11 11 18 12 11 13 10 21 9 13 2 12 9 11 10 3ZM19 2v6m-3-3h6'
};
function ic(i,z=22){return '<svg aria-hidden="true" width="'+z+'" height="'+z+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>'}
function btn(act,label,html,cl='icon'){return '<button type="button" class="'+cl+'" data-a="'+esc(act)+'" aria-label="'+esc(label)+'">'+(html||esc(label))+'</button>'}
const add=(kind,label)=>btn('new:'+kind,label||'添加',ic('plus',18)+(label||''),label?'soft':'icon pale');
const title=(s,right='')=>'<div class="line"><h2>'+s+'</h2>'+right+'</div>';
const empty=s=>'<p class="empty">'+s+'</p>';
const wk='日一二三四五六';
function fmt(d){const t=dayOf(d);return (t.getMonth()+1)+'月'+t.getDate()+'日'}
const rel=d=>d===iso()?'今天':d===shift(iso(),1)?'明天':d===shift(iso(),-1)?'昨天':fmt(d);
let db,rev=0,rows=[],tab=location.hash==='#life'?'life':'notes',selected=iso(),filter='todo',count=0,pending,toastTimer,activeNode='',previewBack,allow=true;

const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
const requestDB=()=>new Promise((resolve,reject)=>{
 const open=indexedDB.open('weiguang-mobile-pages-v1',1);
 open.onupgradeneeded=()=>open.result.createObjectStore('personal');
 open.onerror=()=>reject(open.error);
 open.onsuccess=()=>{db=open.result;db.onversionchange=()=>db.close();resolve()}
});
function reload(){
 return new Promise((resolve,reject)=>{
 const r=db.transaction('personal').objectStore('personal').get('profile');
 r.onsuccess=()=>{rows=r.result?.rows||[];rev=r.result?.revision||0;resolve()};
 r.onerror=()=>reject(r.error)
 })
}
function storeRows(next,expected){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('personal','readwrite'),os=tx.objectStore('personal'),r=os.get('profile');
  let conflict=false;
  r.onsuccess=()=>{
    if((r.result?.revision||0)!==expected){conflict=true;tx.abort();return}
    os.put({revision:expected+1,rows:next},'profile')
  };
  tx.oncomplete=()=>{rows=next;rev=expected+1;resolve()};
  tx.onabort=()=>reject(Error(conflict?'记录已在另一窗口更改，请重新核对':'写入失败，请检查手机存储空间'))
 })
}
function notify(s){$('toast').textContent=s;$('toast').classList.add('up');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('up'),3200)}
let shelf='all',focusDirection='',graphMode='notebook',editingDiscard=null;
const isPage=r=>r&&['memo','research'].includes(r.type);
function relatedDirections(){
 return [...new Set(rows.flatMap(x=>x.type==='research'?[x.direction]:['topic','edge'].includes(x.type)?[x.title,x.to]:[]).filter(Boolean))]
}
function noteCard(x){
 const excerpt=(x.note||x.source||'').trim().replace(/\s+/g,' ').slice(0,140);
 const flags=[x.pinned?'置顶':''].filter(Boolean).join(' · ');
 const stamp=x.updated?new Date(x.updated):dayOf(x.day);
 const tags=(x.tags||[]).map(t=>'<span>#'+esc(t)+'</span>').join('');
 return btn('edit:'+x.id,'打开笔记 '+x.title,'<div class="labelrow"><span>'+ic(x.type==='research'?'graph':'pencil',15)+esc(x.direction||kinds[x.type])+'</span><small>'+flags+'</small></div>'+
 '<strong>'+esc(x.title)+'</strong>'+(excerpt?'<p>'+esc(excerpt)+'</p>':'')+
 '<div class="cardfoot"><small>'+rel(iso(stamp))+(x.updated?' '+pad(stamp.getHours())+':'+pad(stamp.getMinutes()):'')+'</small><div>'+tags+'</div></div>','pagecard '+x.type)
}
function noteStack(data){
 const sorted=[...data].sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||(b.updated||'').localeCompare(a.updated||''));
 return '<div class="noteStack">'+sorted.map(noteCard).join('')+'</div>'
}
function shelfView(){
 const a=rows.filter(isPage),research=a.filter(x=>x.type==='research');
 let matches=a.filter(x=>shelf==='all'||(shelf==='pin'?x.pinned:x.type===shelf));
 const buttons=[['all','全部'],['memo','随记'],['research','科研笔记'],['pin','置顶']];
 return '<div class="notehero"><div><p>'+fmt(iso())+' · 星期'+wk[new Date().getDay()]+'</p><h1>记事本</h1><span>'+a.length+' 篇笔记　'+research.length+' 篇科研</span></div></div>'+
 '<div class="noteactions">'+btn('note:memo','写随记',ic('pencil',20)+'写随记','inkButton')+btn('note:research','写科研笔记',ic('graph',20)+'科研笔记','paperButton')+'</div>'+
 inboxStrip()+'<div class="shelf">'+buttons.map(([code,name])=>btn('shelf:'+code,name,'',shelf===code?'active':'')).join('')+'</div>'+
 (matches.length?noteStack(matches):'<div class="blanknotes">'+ic(shelf==='research'?'graph':'book',30)+'<b>'+(!a.length?'写下第一个想法':shelf==='pin'?'还没有置顶笔记':'这里还没有笔记')+'</b><p>'+(shelf==='pin'?'在编辑时勾选「置顶」':shelf==='research'?'摘录、来源和自己的问题都能写在一起。':'标题可以留空，直接从正文写起。')+'</p></div>')+
 '<p class="localhint">仅存本机 · 可在右上角导出备份</p>'
}
function researchView(){
 const papers=rows.filter(x=>x.type==='research'),dirs=relatedDirections();
 if(!dirs.includes(focusDirection))focusDirection='';
 let subset=focusDirection?papers.filter(x=>x.direction===focusDirection):papers;
 return '<div class="switch">'+btn('research:notes','科研笔记','',graphMode==='notebook'?'on':'')+btn('research:stars','手动星图','',graphMode==='star'?'on':'')+'</div>'+
 (graphMode==='star'?graph():
 pageTitle('科研笔记',papers.length+' 篇 · '+dirs.length+' 个方向',btn('note:research','写科研笔记',ic('plus',18)+'写笔记','soft'))+
 (dirs.length?'<div class="chips">'+btn('direction:all','全部','',!focusDirection?'chosen':'')+dirs.map((d,i)=>btn('direction:'+i,d,'',d===focusDirection?'chosen':'')).join('')+'</div>':'')+
 (subset.length?noteStack(subset):btn('note:research','写下一个研究问题',ic('graph',28)+'<span><b>记下一个研究问题</b><small>可以附上论文、页码和下一步想法</small></span>','write')))
}
function noteDetails(x){
 const lines=[x.direction?'研究方向　'+x.direction:'',x.source?'来源　'+x.source:'',x.tags?.length?'标签　'+x.tags.join('、'):'',x.pinned?'置顶':''];
 return '<article class="noteDetails"><small>'+kinds[x.type]+' · '+x.day+'</small><strong>'+esc(x.title)+'</strong><p>'+esc(x.note||'')+'</p><p>'+esc(lines.filter(Boolean).join('\n'))+'</p>'+
 '<small>'+'仅本机保存'+'</small></article>'
}
function noteEditor(initial,original=initial.id?rows.find(r=>r.id===initial.id):null){
 const x={...initial},isResearch=x.type==='research';
 const dirs=relatedDirections();
 const check=(k,label,state)=>'<label class="checkLine"><input type="checkbox" name="'+k+'" '+(state?'checked':'')+'>'+label+'</label>';
 const safeSrc='';
 modal(original?'编辑'+kinds[x.type]:(isResearch?'科研笔记':'写随记'),
 '<form id="notepad"><input aria-label="笔记标题" name="title" maxlength="160" value="'+esc(x.title)+'" placeholder="标题（选填）">'+
 '<textarea aria-label="笔记正文" name="note" maxlength="50000" rows="9" placeholder="'+(isResearch?'先记一句，比如「这篇论文漏掉了什么？」':'想到什么就写下来…')+'">'+esc(x.note)+'</textarea>'+
 '<div class="inkline"><small id="letters"></small>'+check('pinned','置顶',x.pinned)+'</div>'+
 '<details class="extraInfo" '+(x.direction||x.source||x.tags?.length?'open':'')+'><summary>'+(isResearch?'方向、来源和标签':'来源和标签')+'（选填）</summary>'+
 (isResearch?input('direction','研究方向',x.direction||'','text','maxlength="60" list="dirOptions" placeholder="选择或新建一个方向"')+
 '<datalist id="dirOptions">'+dirs.map(t=>'<option value="'+esc(t)+'"></option>').join('')+'</datalist>':'')+
 input('source','来源（选填）',x.source||'','text','maxlength="500" placeholder="论文、链接、DOI 或页码"')+
 safeSrc+input('tags','标签（选填）',(x.tags||[]).join('，'),'text','maxlength="400" placeholder="用逗号分隔"')+'</details>'+
 '<div class="submitbar">'+submit('核对并保存')+'</div></form>'+
 (original?btn('delete:'+original.id,'删除这篇笔记',ic('bin',17)+'删除这篇笔记','danger'):''));
 const f=$('notepad'),body=f.elements.note;
 const snapshot=()=>JSON.stringify([...new FormData(f)]);
 const before=snapshot();
 editingDiscard=()=>before===snapshot()||window.confirm('有未保存的文字，确定放弃修改吗？');
 (function countChars(){ $('letters').textContent=body.value.length.toLocaleString()+' 字符';body.oninput=countChars })();
 f.onsubmit=e=>{
  e.preventDefault();
  try{
   const form=Object.fromEntries(new FormData(f));
   const title=form.title.trim()||form.note.trim().split('\n')[0].slice(0,42);
   if(!title)throw Error('请写一点内容或填写标题。');
   const draft=validate({type:x.type,day:x.day||iso(),title,note:form.note,source:form.source,direction:form.direction||'',
     updated:new Date().toISOString(),tags:[...new Set(form.tags.split(/[,，、]/).map(t=>t.trim().replace(/^#/,'')).filter(Boolean))],
     pinned:!!form.pinned});
   const next={...draft,id:original?.id||newId()};
   const back=()=>noteEditor({...next,title:form.title},original);
   preview(original?'修改':'新增',original,next,back)
  }catch(err){$('err').textContent=err.message}
 };
 if(!original&&!x.note)body.focus();
}
function drawBar(){
 $('head').innerHTML='<div class="logo"><img width="33" height="33" src="icon-180.png" alt="">微光<small class="localBadge" id="cacheState" role="status">'+cacheLabel+'</small></div><div class="tools">'+btn('search','搜索记忆',ic('find'))+btn('settings','设置与备份',ic('tune'))+'</div>';
 $('nav').innerHTML=Object.entries({notes:'记事本',graph:'科研',home:'今日',book:'学习',life:'生活'}).map(([k,v])=>btn('go:'+k,v,(k==='chat'?'<span>'+ic('plus',29)+'</span>':ic(k,23))+'<small>'+v+'</small>','navitem '+(k===tab?'on ':'')+(k==='chat'?'quick':''))).join('');
 document.title='微光 · '+({notes:'记事本',home:'今天',book:'学习',life:'生活',graph:'科研'}[tab]);
}
function week(){
 const first=monday(selected);
 return '<div class="week">'+Array.from({length:7},(_,i)=>{
   let d=shift(first,i),active=selected===d;
   return btn('day:'+d,d,'<span>'+('一二三四五六日'[i])+'</span><b>'+dayOf(d).getDate()+'</b>','date '+(active?'sel ':'')+(todayItems(rows,d).some(x=>!x.done)?'marked ':'')+(d===iso()?'now':''))
 }).join('')+'</div>'
}
function list(a,msg='暂时没有记录'){
 return a.length?'<div class="items">'+a.map(x=>{
 if(isPage(x))return noteCard(x);
 if(x.type==='inbox')return inboxCard(x);
 let track=['plan','task'].includes(x.type),deadline=x.due?'<span class="'+(late(x)?'late':'due')+'">'+(late(x)?'已逾期 · ':'')+rel(x.due)+' '+esc(x.deadline)+' 截止</span>':'';
 let details=(track?'计划 '+rel(x.day)+' '+esc(x.time):rel(x.day)+' · '+kinds[x.type]);
 return '<div class="item '+(x.done?'done':'')+'">'+(track?btn('toggle:'+x.id,x.done?'恢复':'完成',x.done?ic('check',16):' ','tick'):'<span class="tiny">'+ic(({topic:'sparkle',edge:'graph'})[x.type]||x.type,19)+'</span>')+
 btn('edit:'+x.id,'查看或编辑 '+nameOf(x),'<strong>'+esc(nameOf(x))+'</strong><span class="meta">'+details+deadline+'</span>'+(x.note?'<small class="excerpt">'+esc(x.note)+'</small>':''),'entry')+'</div>'
 }).join('')+'</div>':empty(msg)
}
function late(x){let t=new Date();return !x.done&&!!x.due&&x.due+(x.deadline||'23:59')<iso(t)+pad(t.getHours())+':'+pad(t.getMinutes())}
function lifeStats(d){
 let w=amount(rows,'water',d),h=amount(rows,'sleep',d);
 return '<div class="stats">'+[['water','饮水',w?w+' <small>ml</small>':'未记录'],['sleep',healthDay(rows,d)?.metrics.sleep?'睡眠 · 健康':'睡眠',h?Math.floor(h/60)+' <small>时</small> '+h%60+' <small>分</small>':'未记录']].map(([k,l,v])=>
 btn('new:'+k,'记录'+l,'<span class="statname">'+ic(k,19)+l+'</span><strong>'+v+'</strong><span class="statadd">'+ic('plus',18)+'</span>','stat '+k)).join('')+'</div>'
}
function home(){
 const a=todayItems(rows,selected),n=a.filter(x=>!x.done).length,t=new Date(),hr=t.getHours(),d=dayOf(selected);
 const other=rows.filter(x=>!x.done&&x.due&&x.day!==selected&&x.due!==selected).sort(dueSort).slice(0,3);
 const greeting=selected===iso()?(hr<5?'夜深了':hr<11?'早上好':hr<14?'中午好':hr<18?'下午好':'晚上好'):rel(selected);
 return '<div class="col"><div class="hero"><div>'+btn('calendar','选择日期',ic('date',16)+fmt(selected)+' · 星期'+wk[d.getDay()],'daypick')+'<h1>'+greeting+'</h1><p>'+(n?'还有 '+n+' 项安排待完成':a.length?'今天的安排已完成':'今天，想做点什么？')+'</p></div></div>'+
 week()+inboxStrip()+btn('quick','一句话速记',ic('chat',18)+'一句话速记','soft full')+'<section>'+title((selected===iso()?'今日':rel(selected))+'安排',add('task','添加'))+
 (a.length?list(a):btn('quick','输入一句话记录安排','<span class="newmark">'+ic('pencil',21)+'</span><span><b>记下第一件事</b><small>试试说「明天 9 点复习数学」</small></span>','write'))+'</section></div>'+
 '<div class="col"><section>'+title('生活打卡',btn('go:life','全部记录','','link'))+lifeStats(selected)+'</section>'+
 '<section>'+title('近期截止',btn('go:book','全部任务','','link'))+list(other,'还没有其他待交任务')+'</section>'+
 '<section>'+title('科研灵感',add('topic'))+list(rows.filter(x=>['edge','topic'].includes(x.type)).slice(0,2),'把感兴趣的方向点亮，试着连起来')+'</section></div>'
}
function pageTitle(h,tag,extra=''){return '<div class="pageTitle"><div><h1>'+h+'</h1><p>'+tag+'</p></div>'+extra+'</div>'}
function study(){
 let tasks=rows.filter(x=>x.type==='task'),todo=tasks.filter(x=>!x.done).sort(dueSort),done=tasks.filter(x=>x.done);
 return pageTitle('学习',todo.length+' 项待办 · '+todo.filter(late).length+' 项逾期',add('task','任务'))+
 '<div class="switch">'+[['todo','待完成'],['done','已完成'],['all','全部']].map(([id,t])=>btn('filter:'+id,t,'',id===filter?'on':'')).join('')+'</div>'+
 list(filter==='todo'?todo:filter==='done'?done:todo.concat(done),filter==='done'?'完成的任务会出现在这里':'添加任务，分别设置计划时间和截止时间。')
}
function life(){
 let a=rows.filter(x=>['water','sleep','plan'].includes(x.type)&&x.day===selected);
 return pageTitle('生活',fmt(selected)+' · 星期'+wk[dayOf(selected).getDay()],btn('calendar','切换日期',ic('date'),'icon pale'))+week()+lifeStats(selected)+healthPanel()+
 '<section>'+title('当天记录',add('plan','计划'))+list(a,'点上方的加号记录饮水或睡眠。')+'</section>'
}
function graph(){
 const a=rows.filter(x=>['topic','edge'].includes(x.type)),nodes=relatedDirections();
 if(!nodes.includes(activeNode))activeNode=nodes[0]||'';
 let related=a.filter(x=>x.title===activeNode||x.to===activeNode);
 const subset=[...new Set([activeNode,...related.flatMap(x=>[x.title,x.to]),...nodes].filter(Boolean))].slice(0,7);
 const points=subset.map((s,i)=>{const angle=2*Math.PI*(i-1)/Math.max(1,subset.length-1)-Math.PI/2;
 return [i?50+32*Math.cos(angle):50,i?50+35*Math.sin(angle):50]});
 const edges=a.filter(x=>x.to&&subset.includes(x.title)&&subset.includes(x.to)).map(x=>{
   const p=points[subset.indexOf(x.title)],q=points[subset.indexOf(x.to)];return '<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'"/>'
 }).join('');
 return pageTitle('科研星图',nodes.length+' 个方向 · '+a.filter(x=>x.to).length+' 条连线',add('topic','方向'))+
 '<div class="sky">'+(nodes.length?'<svg viewBox="0 0 100 100" preserveAspectRatio="none">'+edges+'</svg>'+subset.map((s,i)=>
 '<button class="node n'+i+'" style="left:'+points[i][0]+'%;top:'+points[i][1]+'%" data-a="node:'+nodes.indexOf(s)+'"><i></i><span>'+esc(s)+'</span></button>').join(''):
 btn('new:topic','点亮第一个方向',ic('sparkle',40)+'<strong>点亮第一个方向</strong><small>从一个感兴趣的问题开始</small>','first'))+'</div>'+
 (nodes.length?'<div class="chips">'+nodes.map((s,i)=>btn('node:'+i,s,'',s===activeNode?'chosen':'')).join('')+'</div><section>'+title(esc(activeNode),add('edge','连线'))+(related.length?list(related):'')+'</section><section>'+title('关联笔记',btn('nodeNote','写关联笔记',ic('plus',16)+'笔记','soft'))+noteStack(rows.filter(x=>x.type==='research'&&x.direction===activeNode))+'</section>':'')
}
function render(){
 drawBar();ui.className=tab==='home'?'home':'single';ui.innerHTML=({notes:shelfView,home,book:study,graph:researchView,life})[tab]();
}
function modal(heading,body){
 pending=null;editingDiscard=null;
 sheet.innerHTML='<div class="sheethead"><h2 id="heading">'+esc(heading)+'</h2>'+btn('close','关闭',ic('close',20),'icon pale')+'</div>'+body+'<div role="alert" id="err"></div>';
 dlg.setAttribute('aria-labelledby','heading');
 if(!dlg.open)dlg.showModal();sheet.scrollTop=0;
}
function input(k,label,v='',t='text',extra=''){
 return '<label>'+label+'<input name="'+k+'" type="'+t+'" value="'+esc(v)+'" '+extra+'></label>'
}
function area(k,title,v='',limit=600){return '<label>'+title+'<textarea rows="3" name="'+k+'" maxlength="'+limit+'">'+esc(v)+'</textarea></label>'}
function submit(label){return '<button class="primary" type="submit">'+label+'</button>'}
const options=t=>'<label>类型<select name="type">'+Object.entries(kinds).filter(([k])=>!['memo','research','inbox','health'].includes(k)).map(([k,l])=>'<option value="'+k+'" '+(k===t?'selected':'')+'>'+l+'</option>').join('')+'</select></label>';
function editor(x){
 if(x.type==='health')return healthDetail(x);
 if(x.type==='inbox')return capture(x);
 if(isPage(x))return noteEditor(x);
 let body='', type=x.type, day=x.day||selected;
 const topicNames=[...new Set(rows.filter(y=>y.type==='topic'||y.type==='edge').flatMap(y=>[y.title,y.to]).filter(Boolean))];
 if(type==='water'||type==='sleep'){
  body=input('day','记录日期',day,'date','required max="'+iso()+'"');
  if(type==='water')body+=input('amount','饮水量（ml）',x.amount??250,'number','required min="1" max="10000" inputmode="numeric"')+
    '<div class="chips">'+[150,250,350,500].map(n=>btn('water:'+n,n+' ml','','')).join('')+'</div>';
  else body+='<div class="pair">'+input('hours','睡了几小时',Math.floor((x.amount??480)/60),'number','required min="0" max="24" inputmode="numeric"')+input('mins','分钟',(x.amount??480)%60,'number','required min="0" max="59" inputmode="numeric"')+'</div>'
 }else{
  const topic=type==='topic'||type==='edge';
  body+=input('title',topic?(type==='edge'?'从哪个方向':'兴趣方向'):'名称',x.title||'','text','required maxlength="'+(topic?60:160)+'" '+(topic?'list="topics"':''));
  if(type==='edge')body+=input('to','连到哪个方向',x.to||'','text','required maxlength="60" list="topics"');
  if(topic)body+='<datalist id="topics">'+topicNames.map(s=>'<option value="'+esc(s)+'"></option>').join('')+'</datalist>'+input('day','记录日期',day,'date','required');
  else{
   body+='<div class="pair">'+input('day','计划日期',day,'date','required')+input('time','开始时间',x.time,'time')+'</div>';
   if(type==='task')body+='<div class="pair">'+input('due','截止日期',x.due,'date')+input('deadline','截止时间',x.deadline,'time')+'</div>';
  }
 }
 body+=area('note',type==='edge'?'研究问题或阅读进度（选填）':'备注（选填）',x.note);
 modal((x.id?'编辑':'添加')+kinds[type],'<form id="edit">'+(x.id?'':options(type))+body+submit('核对记录')+'</form>'+(x.id?btn('delete:'+x.id,'删除这条记录',ic('bin',17)+'删除这条记录','danger'):''));
 let f=$('edit');
 if(!x.id)f.elements.type.onchange=()=>{const form=Object.fromEntries(new FormData(f));editor({type:form.type,title:form.title,day:form.day,note:form.note})};
 f.onsubmit=e=>{
  e.preventDefault();
  try{
   const data={type,done:x.done,...Object.fromEntries(new FormData(f))};
   if(type==='sleep')data.amount=+data.hours*60+(+data.mins);
   if(type==='water')data.amount=+data.amount;
   const v=validate(data),entry={...v,id:x.id||newId()};
   const other=rows.filter(y=>y.id!==x.id);
   if(['edge','topic'].includes(type)&&other.some(y=>y.type===type&&((y.title===v.title&&y.to===v.to)||(y.title===v.to&&y.to===v.title))))throw Error('已有这个方向或连线，请直接修改原记录');
   preview(x.id?'修改':'新增',x.id?rows.find(r=>r.id===x.id):null,entry,()=>editor({...v,id:x.id}))
  }catch(e){$('err').textContent=e.message}
 };
}
function summary(x){
 if(x.type==='health')return healthSummary(x);
 if(isPage(x))return noteDetails(x);
 return '<article><small>'+kinds[x.type]+'</small><strong>'+esc(nameOf(x))+'</strong><p>'+(['task','plan'].includes(x.type)?(x.done?'已完成':'待完成')+' · 计划 ':'记录于 ')+x.day+' '+(x.time||'')+(x.due?'<br>截止 '+x.due+' '+(x.deadline||''):'')+'</p>'+(x.note?'<p>'+esc(x.note)+'</p>':'')+'</article>'
}
function preview(op,old,next,back,restore){
 const id=++count;
 const detail=restore?'<p>仅新增以下 '+restore.length+' 条，保留现有记录，跳过相同编号。恢复的笔记默认仅本机保存。</p>'+restore.map(summary).join(''):
  (old?'<small>原记录</small>'+summary(old):'')+(next?'<small>将保存</small>'+summary(next):'');
 const info='仅更改本机记录。';
 modal('微光 · '+op+' #'+id,'<p class="muted">尚未写入。'+info+'</p>'+detail+
 btn('confirm:'+id,'确认 '+id+' · '+op,'','primary '+(op==='删除'?'red':''))+btn('recheck',back?'返回修改':'取消','','link full'));
 pending={id,rev,back,op,old,next,restore};
 if(isPage(next)||isPage(old)||next?.type==='inbox')editingDiscard=()=>window.confirm('还没有保存，确定要放弃修改吗？');
}
async function confirmChange(id){
 const p=pending;if(!p||p.id!==Number(id)||dlg.dataset.busy)return;
 dlg.dataset.busy='1';sheet.inert=true;
 const merge=value=>p.health?p.health.concat(rows.filter(r=>!p.health.some(x=>x.id===r.id))):p.restore?p.restore.concat(rows):p.old?rows.map(r=>r.id===p.old.id?value:r).filter(Boolean):[value,...rows];
 try{
   if(p.rev!==rev)throw Error('内容已经更新，请重新打开记录。');
   await storeRows(merge(p.next),p.rev);
   if(p.health){
    selected=p.health[0].day;
    const m=p.health[0].metrics;
    if(m[healthFocus]==null)healthFocus=healthMetrics.find(k=>m[k]!=null)
   }
   let message='微光 · '+p.op+'成功'+(p.next?' · '+kinds[p.next.type]:'');
   if(p.next){
     if(p.next.type==='inbox')shelf='all';
     if(p.next.type==='topic'||p.next.type==='edge')activeNode=p.next.title;
     if(['plan','water','sleep','task'].includes(p.next.type)&&!p.old)selected=p.next.day;
     if(isPage(p.next)){
       if(shelf!=='all'&&shelf!==p.next.type)shelf='all';
       if(p.next.type==='research'){focusDirection=p.next.direction||'';activeNode=focusDirection;if(!focusDirection)graphMode='notebook'}
     }
   }
   editingDiscard=null;pending=null;dlg.close();render();notify(message);if(p.next?.type==='inbox')setTimeout(()=>{if(!dlg.open)openInbox()},180)
 }catch(err){
   $('err').textContent=err.message||'保存未完成，请重试。';
   $('err').scrollIntoView({block:'nearest'})
 }finally{delete dlg.dataset.busy;sheet.inert=false}
}
function quick(text='',reply=''){
 modal('一句话速记','<div class="conversation"><p>我可以帮你记事，也可以查找手机上的记录。</p>'+
 (reply?'<strong>'+esc(text)+'</strong><p>'+esc(reply)+'</p>':'')+'</div><div class="chips">'+['下周五交数学作业','科研 强化学习 → 调度','喝水 250ml','今天有什么安排？'].map((t,i)=>btn('sample:'+i,t,'','')).join('')+'</div><form id="quick">'+area('query','仅在本机解析 · 不发送给 GPT',reply?'':text,160)+submit('继续')+'</form>');
 const f=$('quick'),field=f.elements.query;field.placeholder='输入一件事，或问问今天的安排…';
 f.onsubmit=e=>{
  e.preventDefault();
  try{const q=field.value.trim();if(!q)return;const result=recall(q,rows);if(result!==null)quick(q,result);else editor(parse(q))}
  catch(e){$('err').textContent=e.message}
 };
 if(!reply)field.focus()
}
let cacheLabel='本机保存';
function setCacheLabel(value){
 cacheLabel=value;
 if($('cacheState'))$('cacheState').textContent=value
}
async function prepareOffline(){
 if(!('serviceWorker' in navigator)){setCacheLabel('在线使用');return}
 try{
  await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  const registration=await navigator.serviceWorker.ready;
  if(registration.scope!==new URL('./',location.href).href)throw Error();
  setCacheLabel('离线可用')
 }catch{setCacheLabel('未缓存')}
}
const inboxItems=()=>rows.filter(r=>r.type==='inbox').sort((a,b)=>b.updated.localeCompare(a.updated));
function inboxStrip(){
 const a=inboxItems()
 return '<section class="organize">'+btn('inbox','待安排',ic('flag',19)+'<b>待安排</b><small>'+(a.length?a.length+' 条':'想好时间再排')+'</small>','inboxCount')+btn('capture','记个计划',ic('plus',17)+'记个计划','addPlan')+'</section>'
}
function inboxCard(x){
 return '<div class="inboxCard">'+btn('edit:'+x.id,'编辑计划 '+x.title,'<strong>'+esc(x.title)+'</strong><small>'+rel(x.day)+' · '+new Date(x.updated).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})+'</small>','inboxText')+btn('arrange:'+x.id,'排时间','','soft')+'</div>'
}
function openInbox(){
 const a=inboxItems()
 modal('待安排',btn('capture','再记一条',ic('plus',18)+'记个计划','soft full')+
 (a.length?a.map(inboxCard).join(''):empty('先写一句，等有空再安排时间。'))+
 '<p class="muted">只保存在这台设备。点「排时间」可以转到学习或生活计划。</p>')
}
function capture(x){
 modal(x.id?'编辑计划':'记个计划','<form id="capture"><textarea aria-label="计划内容" name="title" maxlength="600" rows="5" placeholder="想到什么先记下来，时间可以晚点选。" required>'+esc(x.title)+'</textarea>'+submit('核对计划')+'</form>'+
 (x.id?btn('delete:'+x.id,'删除计划',ic('bin',17)+'删除计划','danger'):'')+btn('inbox','查看待安排','','link full'))
 const f=$('capture'),body=f.elements.title;
 body.focus();
 editingDiscard=()=>body.value===(x.title||'')||window.confirm('有未保存的计划，确定放弃修改吗？');
 f.onsubmit=e=>{
  e.preventDefault()
  try{
   const next={...validate({type:'inbox',title:body.value,day:iso(),updated:new Date().toISOString()}),id:x.id||newId()}
   preview(x.id?'修改':'新增',x.id?rows.find(i=>i.id===x.id):null,next,()=>capture({...x,title:body.value}))
  }catch(err){$('err').textContent=err.message}
 }
}
function scheduleItem(x){
 modal('安排时间','<form id="arrangeForm"><label>放在哪里<select name="type"><option value="plan">生活计划</option><option value="task">学习任务</option></select></label>'+
 input('title','名称',x.title.slice(0,160),'text','maxlength="160" required')+
 '<div class="pair">'+input('day','计划日期',iso(),'date','required')+input('time','开始时间','','time')+'</div>'+
 '<div id="dueFields" hidden><div class="pair">'+input('due','截止日期','','date')+input('deadline','截止时间','','time')+'</div></div>'+
 area('note','备注',x.title.slice(160))+submit('核对并移出待安排')+'</form>')
 const f=$('arrangeForm')
 f.elements.type.onchange=()=>{$('dueFields').hidden=f.elements.type.value!=='task'}
 f.onsubmit=e=>{
  e.preventDefault()
  try{
   const data=Object.fromEntries(new FormData(f))
   if(data.type!=='task'){delete data.due;delete data.deadline}
   const next={...validate(data),id:x.id}
   preview('安排',x,next,()=>scheduleItem(x))
  }catch(err){$('err').textContent=err.message}
 }
}
let healthFocus='steps',trendEnd='';
const watchIcon='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="4"/><path d="M8 5l1-3h6l1 3M8 19l1 3h6l1-3M8 12h2l1-3 2 6 1-3h2"/></svg>';
const shortcutLink='<a class="wgInstall" href="./WeiguangHealth.shortcut" download="微光健康.shortcut">添加「微光健康」快捷指令 ↗</a>';
function reading(k,v){
 if(v==null)return '—';
 if(k==='sleep')return Math.floor(v/60)+'时'+pad(v%60)+'分';
 if(k==='distance')return +(v.toFixed(v<0.01?3:2))+'';
 return String(v)
}
function healthSummary(row){
 const m=row.metrics;
 const items=healthMetrics.filter(k=>m[k]!=null).map(k=>healthNames[k]+' '+reading(k,m[k])+(k==='sleep'?' · '+m.onset.replace('T',' ')+' 入睡':' '+healthUnits[k]));
 return '<article><strong>'+row.day+'</strong><p>'+items.join('<br>')+'</p></article>'
}
function healthPanel(){
 const current=healthDay(rows,selected),m=current?.metrics||{},end=selected>=shift(iso(),-6)?iso():(trendEnd&&selected<=trendEnd&&selected>=shift(trendEnd,-6)?trendEnd:selected);
 trendEnd=end;
 const days=Array.from({length:7},(_,i)=>shift(end,i-6));
 const weekData=days.map(d=>healthDay(rows,d)?.metrics||{});
 const head='<section class="wgHealth">'+title('<span class="wgTitle">'+watchIcon+'Apple 健康</span>',btn('healthImport','导入健康数据','导入','soft'));
 const help=btn('healthGuide','导入说明','','link');
 if(!rows.some(x=>x.type==='health'))return head+'<p>从 iPhone 导入睡眠、步数、步行与跑步距离、静息心率和活动能量，查看七天变化。</p>'+shortcutLink+'<p>首次添加并运行，允许读取后，回到这里点「导入」。</p><div class="wgFoot">'+help+btn('healthPaste','手动粘贴','','link')+'</div></section>';
 const k=healthFocus,values=weekData.map(r=>r[k]),peak=Math.max(1,...values.map(n=>n||0));
 const metrics=['steps','distance','hr','energy','sleep'].map(key=>{
  const v=m[key],sleep=key==='sleep';
  const desc=sleep&&v!=null?' · '+(m.onset.slice(0,10)===selected?'':'前一天 ')+m.onset.slice(-5)+' 入睡':'';
  return btn('hMetric:'+key,'查看'+healthNames[key]+'七天趋势','<span>'+healthNames[key]+desc+'</span><b>'+reading(key,v)+(sleep||v==null?'':' <small>'+healthUnits[key]+'</small>')+'</b>','wgMeasure '+(sleep?'wide ':'')+(k===key?'picked':''))
 }).join('');
 const bars=days.map((d,i)=>{
  const v=values[i],n=v==null?'—':k==='sleep'?+(v/60).toFixed(1):reading(k,v);
  const label=fmt(d)+' '+(v==null?'无记录':n+' '+healthUnits[k]);
  return btn('hDay:'+d,label,'<b>'+n+'</b><span><i style="height:'+(v==null?0:Math.max(2,Math.round(v/peak*100)))+'%"></i></span><small>'+(d===iso()?'今':dayOf(d).getDate()+'日')+'</small>','wgBar '+(d===selected?'picked':''))
 }).join('');
 const manual=m.sleep&&rows.some(x=>x.type==='sleep'&&x.day===selected);
 return head+'<p>'+fmt(selected)+(current?' · 点选指标看趋势':' · 暂无健康汇总')+'</p><div class="wgMeasures">'+metrics+'</div>'+
 (manual?'<p>睡眠优先显示健康数据。手动记录已保留，不重复相加。</p>':'')+
 '<div class="wgLegend"><b>'+healthNames[k]+' · '+healthUnits[k]+'</b><span>'+fmt(days[0])+' – '+fmt(end)+'</span></div><div class="wgBars">'+bars+'</div><p>点日期查看当天 · 横杠表示未记录</p>'+
 '<div class="wgFoot">'+help+btn('healthPaste','手动粘贴','','link')+(current?btn('edit:'+current.id,'管理当天数据','','link'):'')+'</div></section>'
}
function healthGuide(){
 modal('从 Apple 健康导入','<article><strong>1　首次添加</strong>'+shortcutLink+'<p>若只下载了文件，在 iPhone「文件」的下载项里点开它，添加到「快捷指令」。</p></article><article><strong>2　运行「微光健康」</strong><p>首次按提示允许读取需要的项目。取近八天样本以覆盖跨夜睡眠，临时复制到本机剪贴板。请勿粘贴到其他地方。</p></article><article><strong>3　五分钟内回到微光</strong><p>点「导入」，允许粘贴，核对后确认。下次只要重复第 2、3 步。</p></article>'+btn('healthPaste','手动粘贴','','soft full')+
 '<p class="muted">仅保存近七天内有变化的每日汇总，历史汇总保留在本机。优先取手表来源，缺少时可取其他来源，数值可能与健康 App 有差异。睡眠归到醒来日，入睡取最长一段的起点。静息心率取当日最后一笔。饮水仍手动记录。</p>')
}
function healthPaste(message='在下方长按，粘贴「微光健康」的结果。'){
 modal('手动粘贴','<p class="muted">'+esc(message)+'</p><label>快捷指令结果<textarea id="hInput" rows="3" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="5000000" placeholder="仅在本机解析"></textarea></label>'+btn('hPreview','预览汇总','','primary')+btn('healthGuide','如何添加快捷指令','','link full'))
}
async function readHealth(){
 if(!navigator.clipboard?.readText)return healthPaste();
 let raw;
 try{raw=await navigator.clipboard.readText()}catch{return healthPaste('无法直接读取剪贴板，请长按下方输入框粘贴。')}
 if(!dlg.open&&tab==='life')previewHealth(raw)
}
function previewHealth(raw){
 let result;
 try{result=parseHealth(raw)}catch(e){return healthPaste(e.message)}
 const {data,duplicate,warnings,seenWatch,other}=result;
 const changes=diffHealth(data,rows);
 const missing=healthMetrics.filter(k=>!data.some(d=>d.metrics[k]!=null)).map(k=>healthNames[k]);
 const source=seenWatch?(other?'部分指标使用其他来源。':'优先取手表记录。'):'未识别到手表名称，使用可用的健康来源。';
 const info='<p class="muted">'+source+(missing.length?'本次未读到'+missing.join('、')+'。':'')+(duplicate?'已过滤 '+duplicate+' 条重复样本。':'')+warnings.map(s=>'<br>'+esc(s)).join('')+'</p>';
 if(!changes.length)return modal('已是最新',info+'<article>这 '+data.length+' 天的数据没有变化，未重复保存。</article>'+btn('close','知道了','','primary'));
 const id=++count;
 const details=changes.map(({old,next})=>'<small>'+(old?'更新当天汇总':'新增当天汇总')+'</small>'+healthSummary(next)+(old?'<details><summary>查看更新前的数据</summary>'+healthSummary(old)+'</details>':'')).join('');
 modal('核对健康汇总 #'+id,'<p>共 '+changes.length+' 天，尚未写入。同日同项会替换，缺失项和手动记录保留。仅存本机，不随笔记备份导出。</p>'+info+details+btn('confirm:'+id,'确认 '+id+' · 导入','','primary')+btn('close','取消','','link full'));
 pending={id,rev,op:'导入健康数据',health:changes.map(c=>c.next)}
}
function healthDetail(row){
 modal('当天健康汇总',healthSummary(row)+'<p class="muted">删除仅影响微光本机汇总，保留 Apple 健康和手动记录。下次导入仍可重新读取近七天的数据。</p>'+btn('delete:'+row.id,'删除当天健康汇总','','danger'))
}

function settings(){
 modal('设置与备份','<article><strong>本机记录 · '+rows.length+' 条</strong><p>笔记、计划和打卡保存在当前浏览器或主屏幕网页中，不会自动传到其他设备。清除网站数据、移除主屏幕网页或更换手机前请导出备份。</p></article>'+
 btn('export','导出备份',ic('save',19)+'导出 JSON 备份','primary')+btn('import','从备份恢复','','soft full')+
 '<p class="muted">备份不包含导入的健康汇总。其他记录为明文，请妥善保存。恢复前可预览，相同编号不会重复导入。</p><article><strong>在 iPhone 上使用</strong><p>在 Safari 点共享，选择「添加到主屏幕」。建议先添加，再从主屏幕开始记录。等左上角显示「离线可用」再断网。</p></article>')
}
function search(){
 modal('搜索记忆','<input id="search" type="search" placeholder="名称、方向、备注或日期" aria-label="关键词"><div id="matches"></div>');
 const f=$('search');f.oninput=()=>{$('matches').innerHTML=list(rows.filter(x=>x.type!=='health'&&[nameOf(x),x.note,x.direction,x.source,...(x.tags||[]),x.day,x.due,kinds[x.type]].join(' ').toLowerCase().includes(f.value.trim().toLowerCase())),'没有匹配的记录')};
 f.oninput();f.focus()
}
function backup(){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify({format:'weiguang.mobile.1',rows:rows.filter(r=>r.type!=='health').map(({shared,failed,...fields})=>fields)},null,2)],{type:'application/json'}));
 a.href=url;a.download='微光-'+iso()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
$('file').onchange=async e=>{
 let file=e.target.files[0];e.target.value='';if(!file)return;
 try{
  if(file.size>64000000)throw Error('请选择小于 64 MB 的备份');
  let imported=importRows(await file.text(),rows);
  if(!imported.length)throw Error('没有新记录，已跳过重复编号');
  preview('恢复',null,null,null,imported)
 }catch(e){$('err').textContent=e instanceof SyntaxError?'请检查 JSON 文件格式':e.message}
};
function go(where){
 if(where==='graph'){graphMode='notebook';focusDirection=''}
 tab=where;selected=iso();filter='todo';render();window.scrollTo(0,0)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b||!allow)return;
 const [act,arg]=b.dataset.a.split(':'),record=rows.find(x=>x.id===arg);
 switch(act){
  case 'healthImport':readHealth();break;
  case 'healthGuide':healthGuide();break;
  case 'healthPaste':healthPaste();break;
  case 'hPreview':{const t=$('hInput'),s=t.value;t.value='';previewHealth(s);break}
  case 'hMetric':healthFocus=arg;render();break;
  case 'hDay':selected=arg;render();break;
  case 'inbox':openInbox();break;
  case 'capture':capture({});break;
  case 'arrange':if(record?.type==='inbox')scheduleItem(record);break;
  case 'go':go(arg);break;
  case 'note':noteEditor({type:arg,direction:arg==='research'&&tab==='graph'?focusDirection:''});break;
  case 'nodeNote':noteEditor({type:'research',direction:activeNode});break;
  case 'shelf':shelf=arg;render();break;
  case 'direction':focusDirection=arg==='all'?'':relatedDirections()[+arg];render();break;
  case 'research':graphMode=arg==='stars'?'star':'notebook';render();break;
  case 'day':selected=arg;render();break;
  case 'filter':filter=arg;render();break;
  case 'node':activeNode=relatedDirections()[+arg];render();break;
  case 'quick':quick();break;
  case 'sample':$('quick').elements.query.value=b.textContent;$('quick').elements.query.focus();break;
  case 'settings':settings();break;
  case 'search':search();break;
  case 'water':$('edit').elements.amount.value=arg;break;
  case 'close':if(canClose())dlg.close();break;
  case 'new':editor({type:arg,day:['water','sleep'].includes(arg)&&selected>iso()?iso():selected,title:arg==='edge'?activeNode:''});break;
  case 'edit':if(record)editor(record);break;
  case 'delete':if(canClose())preview('删除',record,null,()=>editor(record));break;
  case 'toggle':preview(record.done?'恢复待办':'完成',record,{...record,done:!record.done});break;
  case 'confirm':confirmChange(arg);break;
  case 'recheck':if(pending?.back)pending.back();else dlg.close();break;
  case 'import':$('file').click();break;
  case 'export':backup();break;
  case 'calendar':
    modal('查看日期','<form id="cal">'+input('day','日期',selected,'date','required')+submit('查看')+'</form>'+btn('today','回到今天','','link full'));
    $('cal').onsubmit=e=>{e.preventDefault();let d=$('cal').elements.day.value;if(!validDay(d))return;selected=d;dlg.close();render()};break;
  case 'today':selected=iso();dlg.close();render();break
 }
});
function canClose(){return !dlg.dataset.busy&&(!editingDiscard||editingDiscard())}
dlg.oncancel=e=>{if(!canClose())e.preventDefault()};
dlg.onclose=()=>{pending=null;editingDiscard=null;sheet.innerHTML=''};
dlg.addEventListener('click',e=>{if(e.target===dlg&&canClose())dlg.close()});

let lastDay=iso();
document.addEventListener('visibilitychange',async()=>{
 if(document.hidden||!db||!allow||dlg.open)return;
 if(selected===lastDay)selected=iso();lastDay=iso();
 await reload();render()
});
(async()=>{
 try{await requestDB();await reload();render();prepareOffline()}
 catch{allow=false;ui.innerHTML=empty('无法打开本机存储，请用普通 Safari 窗口打开，并检查设备可用空间。')}

})();

})();
