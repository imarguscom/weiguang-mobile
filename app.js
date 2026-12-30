(()=>{
'use strict';
const $=id=>document.getElementById(id),ui=$('main'),sheet=$('sheet'),dlg=$('dialog');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
 mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-4 0h8',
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
let draft='',mode='memo',limit=30,saving=false;
const typeMark={task:'check',plan:'date',research:'graph',memo:'pencil',inbox:'flag',topic:'sparkle',edge:'graph',water:'water',sleep:'sleep',health:'life'};
function topbar(){
 const root=tab==='notes'&&shelf==='all';
 const brand=root?'<div class="logo"><img width="30" height="30" src="icon-180.png" alt="">微光</div>':btn('go:notes','返回所有记录',ic('back',19)+'返回','homeBack');
 const dots='<svg width="23" height="23" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
 $('head').innerHTML=brand+'<div class="tools">'+btn('search','搜索所有记录',ic('find',21)+'搜索','findAll')+btn('openMenu','更多',dots,'icon')+'</div>';
 $('nav').hidden=true;
 document.title='微光 · '+({notes:'记录',home:'安排',book:'学习任务',life:'生活',graph:'科研'}[tab])
}
function waveClip(chunks,samples){
 const buffer=new ArrayBuffer(44),view=new DataView(buffer);
 const str=(n,s)=>[...s].forEach((v,i)=>view.setUint8(n+i,v.charCodeAt(0)));
 str(0,'RIFF');str(8,'WAVE');str(12,'fmt ');str(36,'data');
 for(const [i,v] of [[4,samples*2+36],[16,16],[24,16000],[28,32000],[40,samples*2]])view.setUint32(i,v,true);
 for(const [i,v] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(i,v,true);
 return new Blob([buffer,...chunks],{type:'audio/wav'})
}
function captureSpeech(onTick,onStop,onError,onPacket,prepared){
 const chunks=[];
 let stream,ctx=prepared,node,source,timer,opening,stopping=false,closed=false,samples=0;
 function release(){
  if(closed)return;
  closed=true;clearTimeout(timer);clearTimeout(opening);
  stream?.getTracks().forEach(track=>track.stop());
  node?.disconnect();source?.disconnect();ctx?.close().catch(()=>{});
  document.removeEventListener('visibilitychange',hidden);
 }
 function finish(reason){
  if(closed)return;
  release();
  if(!samples)return onError('没有录到声音，请检查麦克风后重试。');
  onStop(waveClip(chunks,samples),reason);
  chunks.length=0
 }
 function stop(reason=''){
  if(stopping||closed)return;
  stopping=true;
  if(!node)return finish(reason);
  node.port.postMessage('stop');
  timer=setTimeout(()=>finish(reason),350);
  node.port.onmessage=e=>{
   if(e.data===null)return finish(reason);
   chunks.push(e.data);samples+=e.data.length;onPacket?.(e.data)
  }
 }
 function hidden(){if(document.hidden)stop('切到后台，录音已停止。')}
 async function start(){
  try{
   if(!navigator.mediaDevices?.getUserMedia||!window.AudioWorkletNode)throw Error('unsupported');
   ctx=ctx||new AudioContext();
   opening=setTimeout(()=>{if(!closed){release();onError('录音未能启动，请检查麦克风权限后重试。')}},22000);
   const running=ctx.resume();
   const ready=Promise.all([running,ctx.audioWorklet.addModule('./mic.js')]);
   ready.catch(()=>{});
   stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1},video:false});
   if(closed){stream.getTracks().forEach(track=>track.stop());return}
   await ready;clearTimeout(opening);
   if(closed)return;
   if(document.hidden)return hidden();
   node=new AudioWorkletNode(ctx,'wg-mic',{channelCount:1,channelCountMode:'explicit'});
   node.port.onmessage=e=>{
    if(closed||!e.data)return;
    chunks.push(e.data);samples+=e.data.length;onPacket?.(e.data);onTick(samples/16000);
    if(samples>=16000*3600)stop('已到 60 分钟，请保存后分段续录。')
   };
   node.onprocessorerror=()=>stop('设备中断，已保留录到的部分。');
   stream.getAudioTracks()[0].onended=node.onprocessorerror;
   ctx.onstatechange=()=>{if(ctx.state==='interrupted')stop('录音中断，已保留录到的部分。')};
   source=ctx.createMediaStreamSource(stream);
   source.connect(node);node.connect(ctx.destination);
   document.addEventListener('visibilitychange',hidden);
   onTick(0)
  }catch(e){
   if(closed)return;
   release();
   onError(e.name==='NotAllowedError'?'麦克风未获授权。请在浏览器设置中允许录音，或导入音频。':'麦克风暂不可用。请检查浏览器权限，或导入音频。')
  }
 }
 queueMicrotask(start);
 return {stop,release}
}

// A fresh worker per clip releases the decoder and microphone-independent audio
// buffers when finished. Vosk keeps the Chinese model in its own IndexedDB.
async function speechToText(blob,raw,signal,progress,partial){
 const rate=16000;
 let samples,total;
 if(raw)total=(blob.size-44)/2;
 else{
  if(blob.size>64000000)throw Error('请导入小于 64 MB 的音频。');
  const decode=new OfflineAudioContext(1,1,rate);
  let audio;
  try{audio=await decode.decodeAudioData(await blob.arrayBuffer())}
  catch{throw Error('无法读取这段音频。请试试 M4A、WAV 或 MP3。')}
  if(signal.aborted)return '';
  if(audio.duration>1801)throw Error('导入音频请按 30 分钟以内分段。');
  samples=audio.getChannelData(0);total=samples.length
 }
 progress('加载本机中文模型…');
 return new Promise((resolve,reject)=>{
  const worker=new Worker('./vosk-008.js');
  let cursor=0,ended=false,timer;
  const parts=[],id='clip';
  function finish(error){
   clearTimeout(timer);signal.removeEventListener('abort',cancel);worker.terminate();
   if(error)reject(Error(error));else resolve(parts.join('。'))
  }
  function cancel(){finish('已取消转写')}
  function timeout(){
   clearTimeout(timer);
   timer=setTimeout(()=>finish('加载超时，请检查网络后重试。'),150000)
  }
  async function next(){
   if(cursor>=total){
    ended=true;worker.postMessage({action:'retrieveFinalResult',recognizerId:id});return
   }
   const end=Math.min(cursor+rate/2,total);
   let data;
   if(raw){
    try{data=new Float32Array(new Int16Array(await blob.slice(44+cursor*2,44+end*2).arrayBuffer()))}
    catch{return finish('无法读取录音，请重试。')}
    if(signal.aborted)return
   }else{
    data=samples.slice(cursor,end);
    for(let i=0;i<data.length;i++)data[i]*=32768
   }
   cursor+=data.length;
   progress('本机转写中 · '+Math.floor(100*cursor/total)+'%');
   worker.postMessage({action:'audioChunk',recognizerId:id,sampleRate:rate,data},[data.buffer])
  }
  const fail=()=>finish('转写失败，请联网重试并检查可用空间。录音仍可保存。');
  worker.onerror=fail;
  worker.onmessage=({data:m})=>{
   if(!m)return; // createRecognizer can acknowledge with an empty message.
   timeout();
   if(m.event==='download'){progress('下载中文模型 · '+m.percent+'%');return}
   if(m.event==='error')return fail();
   if(m.event==='load'){
    if(!m.result)return fail();
    worker.postMessage({action:'create',recognizerId:id,sampleRate:rate});
    next();return
   }
   if(m.event!=='result'&&m.event!=='partialresult')return;
   const text=m.result?.text?.replace(/\s+/g,'');
   if(text){parts.push(text);partial(parts.join('。'))}
   if(ended)finish();else next()
  };
  timeout();signal.addEventListener('abort',cancel,{once:true});
  worker.postMessage({action:'set',key:'logLevel',value:-1});
  worker.postMessage({action:'load',modelUrl:'cn-022.tar.gz'})
 })
}

function voiceOutline(text,meeting){
 const decision=/决定|达成一致|确认采用|最终确定|一致同意|定下来|就按|确定用|结论是|敲定/;
 const action=/提醒我|记得|别忘|需要|负责|跟进|接下来|请你|我要|我来|我会|待办|务必|明天|后天|今晚|明早|明晚|下周|周[一二三四五六日天]|[点时]前|截止|提交|交作业|安排|准备|整理|发给|完成|联系|复习|开会|买|预约|修改|检查|撰写|调研|发送|打印|还书|取快递|写|补充|更新|跑实验|^去/;
 const excluded=/先不着急|暂缓|不急|不用|无需|不必|不要|不需要|取消|已经|做完了|完成了|提交了|交了|[?？吗呢]$/;
 // Keep the source text intact. Boundaries here affect suggestions only.
 // Keep a date or time prefix with its action across dictation pauses.
 const when=/^(?:提醒我)?(?:(?:今天|明天|后天|今晚|明晚|明早|下周[一二三四五六日天]?|周[一二三四五六日天]|星期[一二三四五六日天]|[0-9]{1,2}月[0-9]{1,2}[日号])?(?:早上|中午|上午|下午|晚上|凌晨)?(?:[零一二三四五六七八九十两\d]+(?:点(?:半|[零一二三四五六七八九十两\d]+分?)?|[:：]\d\d))?(?:之?前|之?后)?)$/;
 const raw=text.split(/[。；;！!，,\n]+|然后再?|还有一件事|另外还要|另外|接着再?|再就是|以及还要|第[一二三四五六七八九十]件事/);
 const clauses=[];
 for(const piece of raw){
  const chunk=piece.trim();if(!chunk)continue;
  const prev=clauses[clauses.length-1];
  if(prev&&when.test(prev)&&!decision.test(chunk))clauses[clauses.length-1]+=chunk;
  else clauses.push(chunk)
 }
 const parts=new Set();
 for(let clause of clauses){
  clause=clause.trim().replace(/^(?:提醒我|帮我记一下|待办[：:]?)\s*/,'');
  if(!clause)continue;
  let start=0;
  for(const match of clause.matchAll(/(?:大后天|后天|明天|明早|明晚|今天|今晚|(?:下|本|这)?(?:周|星期)[一二三四五六日天])(?=早上|上午|下午|中午|晚上|凌晨|[零一二三四五六七八九十两\d]+[点:：])|(?:今天|明天|后天|今晚|明晚|早上|下午|晚上|下周[一二三四五六日天])(?:还要|要|记得|别忘|需要|我来|我会)|(?:小.|老.|[王张陈李刘赵林周吴许黄郭孙徐郑杨马]同学|我|你|他|她)(?:来|负责|需要|跟进)|记得|别忘了|还要|还得/g)){
   const prev=clause.slice(start,match.index);
   if(prev.length<3||when.test(prev)||/(?:改到|改为|推迟到|提前到|调整至|延期到|取消|延至|安排在|定在|定于|约在|从|到|和|至|或)$/.test(prev))continue;
   parts.add(prev);start=match.index
  }
  parts.add(clause.slice(start))
 }
 const decisions=[...parts].filter(s=>decision.test(s)&&!excluded.test(s)&&!/(?:没|未|不)(?:有)?决定/.test(s));
 const tasks=[...parts].filter(s=>s.length>1&&s.length<=600&&!when.test(s)&&!excluded.test(s)&&action.test(s)&&(!decision.test(s)||/负责|跟进|需要/.test(s)));
 if(!meeting&&!tasks.length&&parts.size===1){
  const [only]=parts;
  if(!excluded.test(only)&&only.length<=600)tasks.push(only)
 }
 return {decisions,tasks}
}

// Local suggestions keep the spoken title. Neither a vague time like “晚上” nor
// a time without a date silently creates an appointment for today.
function localVoiceTime(title,reference){
 const normalized=title.normalize('NFKC').replace(/礼拜/g,'周').replace(/明日/g,'明天').replace(/明早/g,'明天早上').replace(/今晚/g,'今天晚上').replace(/明晚/g,'明天晚上');
 let date='',time='';
 try{
  const d=normalized.replace(/(?:\d{1,2}[:：]\d{2})/g,'');
  if(!/(?:每天|每周|每月|下个月|上个月|一周后|几天后)/.test(d))date=readDay(d,iso(reference));
  let t=normalized.replace(/点(一刻|三刻|[二三四五]?十[一二三四五六七八九]?分)/g,(_,part)=>{
   if(part.endsWith('刻'))return '点'+(part==='一刻'?15:45);
   const [tens,ones]=part.slice(0,-1).split('十'),digits='零一二三四五六七八九';
   return '点'+((tens?digits.indexOf(tens):1)*10+digits.indexOf(ones))
  });
  if(!/点[零一二两三四五六七八九十]+分|点钟左右|(?:点|:\d\d)(?:多|左右)/.test(t))time=clock(t);
 }catch{}
 const deadline=/截止|最晚|到期|之前|(?:晚|早|点|半|号|日|午|分|\d)前|ddl/i.test(normalized);
 return {date,time,deadline,owner:'',when:'',category:'本机提取'}
}

// Only expose the microphone API in Apple's Safari / home-screen environment.
// Other engines may send the clip to an unrelated speech service.
function appleSpeechEngine(){
 const mobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const safari=navigator.vendor==='Apple Computer, Inc.'&&
  (navigator.standalone===true||/Version\/[^ ]+.*Safari\//.test(navigator.userAgent))&&
  !/(CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA)\//.test(navigator.userAgent);
 return mobile&&safari&&(window.SpeechRecognition||window.webkitSpeechRecognition)
}
function listenApple(Engine,handlers){
 let session,timer,finished=false,stopping=false,latest='';
 function cleanup(){
  finished=true;clearTimeout(timer);
  document.removeEventListener('visibilitychange',background);
  if(session)session.onresult=session.onstart=session.onend=session.onerror=null
 }
 function abort(){cleanup();try{session?.abort()}catch{}}
 function finish(reason,terminate=false){
  if(finished)return;
  if(terminate)abort();else cleanup();
  handlers.end(latest,reason)
 }
 function stop(){
  if(finished||stopping)return;
  stopping=true;clearTimeout(timer);
  timer=setTimeout(()=>finish('系统未返回最终结果，请核对文字。',true),4000);
  try{session.stop()}catch{finish('听写已停止。',true)}
 }
 function background(){if(document.hidden)finish('切换应用后听写已停止。',true)}
 function start(){
  try{
   session=new Engine();
   session.lang='zh-CN';session.continuous=true;session.interimResults=true;
   session.onstart=()=>{
    clearTimeout(timer);
    if(!stopping)handlers.ready()
   };
   session.onresult=e=>{
    // The API sends the complete current result list including interim revisions.
    // Rebuild it so a revised hypothesis does not become a second task.
    let value='';
    for(let i=0;i<e.results.length;i++){
     const chunk=e.results[i][0].transcript.trim();
     if(!chunk)continue;
     if(value&&!/[。！？；，,.!?;]$/.test(value))value+='\n';
     value+=chunk
    }
    if(value){latest=value;handlers.change(value)}
   };
   session.onerror=e=>{
    const notes={'not-allowed':'请检查 Safari 的麦克风和语音识别权限。','service-not-allowed':'系统语音识别不可用，请检查 Siri 设置。','audio-capture':'麦克风不可用。','no-speech':'没有听清，请再试一次。','network':'系统听写暂时无法连接。','language-not-supported':'系统不支持当前听写语言。'};
    finish(notes[e.error]||'系统听写已中断。',true)
   };
   session.onend=()=>finish('');
   document.addEventListener('visibilitychange',background);
   timer=setTimeout(()=>finish('系统听写未启动，请检查 Siri 与麦克风权限。',true),20000);
   session.start()
  }catch{finish('当前环境无法启动系统听写。',true)}
 }
 return {start,stop,abort}
}

const voiceHost='https://wg-voice-b7f1221.pages.dev';
const cloudMessage={
 denied:'请先在微光「设置与备份 → 运动分析配对」完成本机配对。',
 region:'OpenAI 暂不支持当前连接所在地区。请使用系统听写或本机录音。',
 key:'微光密钥不可用或已到期，请使用本机功能。',
 permission:'当前项目没有所需权限。',model:'此模型暂不可用，已停止处理。',
 off:'语音服务尚未启用，可先在本机录音。',
 quota:'API 额度已用完或已达密钥月限额，云端已停止。请保留原音或使用本机功能。',
 busy:'请求受限，已停止云端处理，请稍后再试。',
 lost:'连接中断，已停止云端处理。请保存原音。',
 input:'请检查录音或文字长度。',limit:'速记限 5 分钟，请改用会议模式。',
 short:'录音时间太短。',timeout:'连接超时，已停止云端处理。',
 upstream:'转写或整理未完成，请保留原文和录音。'
};
const cloudFailure=code=>Object.assign(Error(cloudMessage[code]||cloudMessage.upstream),{code});
async function deviceVoiceKey(){
 let code;try{code=localStorage.getItem(pairKey)}catch{}
 if(!code)throw cloudFailure('denied');
 return wgEncode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('wg-voice-13:'+code))))
}
async function voicePost(path,body,key,signal){
 const abort=new AbortController(),cancel=()=>abort.abort(),timer=setTimeout(cancel,60000);
 if(signal.aborted){clearTimeout(timer);throw cloudFailure('lost')}
 signal.addEventListener('abort',cancel,{once:true});
 try{
  const res=await fetch(voiceHost+path,{method:'POST',body,headers:{Authorization:'Bearer '+key},credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:abort.signal});
  const data=await res.json();
  if(!res.ok||data.error)throw cloudFailure(data.error||'upstream');
  return data
 }catch(e){throw e.code&&cloudMessage[e.code]?e:cloudFailure('lost')}
 finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
}
function liveChannel(key,signal,display,fail){
 const ws=new WebSocket(voiceHost.replace('https:','wss:')+'/live');
 let partial='',pending=[],ready=false,stopped=false,ended=false,resolve;
 const result=new Promise(r=>resolve=r);
 let timer=setTimeout(()=>close('timeout'),19000);
 function close(code,final){
  if(ended)return;ended=true;clearTimeout(timer);
  ws.close();pending=[];
  if(code&&!signal.aborted)fail(cloudFailure(code));
  resolve(final||partial)
 }
 signal.addEventListener('abort',()=>close(),{once:true});
 function send(data){
  if(ended)return;
  if(!ready){pending.push(data);return}
  if(ws.readyState!==1||ws.bufferedAmount>900000)return close('lost');
  ws.send(data)
 }
 ws.onopen=()=>sendKey();
 function sendKey(){if(!ended)ws.send(key)}
 ws.onmessage=({data})=>{
  if(ended||signal.aborted)return;
  if(data==='ready'){
   ready=true;if(!stopped)clearTimeout(timer);
   pending.forEach(send);pending=[];return
  }
  try{
   const m=JSON.parse(data);
   if(m.error)return close(m.error);
   if(m.delta){partial+=m.delta;display(partial)}
   if(typeof m.text==='string'){display(m.text||partial);close(null,m.text)}
  }catch{close('lost')}
 };
 ws.onclose=ws.onerror=()=>close('lost');
 return {
  push(pcm){
   // Capture is 16 kHz, Realtime PCM is 24 kHz, little endian.
   const dest=new Int16Array(Math.ceil(pcm.length*1.5));
   for(let i=0;i<dest.length;i++){
    const x=i*2/3,k=Math.floor(x),a=pcm[k];
    dest[i]=a+((pcm[k+1]??a)-a)*(x-k)
   }
   send(dest.buffer)
  },
  finish(){if(!ended){stopped=true;clearTimeout(timer);timer=setTimeout(()=>close('timeout'),28000);send('end')}return result}
 }
}
function localStamp(date){
 return [iso(date),'周'+'日一二三四五六'[date.getDay()],date.toTimeString().slice(0,17),Intl.DateTimeFormat().resolvedOptions().timeZone].join(' ')
}
async function readVoiceFile(file,raw,signal,part){
 if(raw){
  for(let i=44;i<file.size&&!signal.aborted;i+=32000){
   await part(new Int16Array(await file.slice(i,i+32000).arrayBuffer()))
  }
 }else{
  const ctx=new OfflineAudioContext(1,1,16000);
  const buffer=await ctx.decodeAudioData(await file.arrayBuffer());
  if(buffer.duration>1801)throw Error('请导入 30 分钟内的音频。');
  const a=buffer.getChannelData(0);
  for(let i=0;i<a.length&&!signal.aborted;i+=16000){
   await part(Int16Array.from(a.subarray(i,i+16000),n=>Math.max(-32768,Math.min(32767,n*32768))))
  }
 }
}
function meetingChannel(post,signal,display,fail,preview){
 let parts=[],samples=0,heard=false,transcript='',tail=Promise.resolve(),last=0,previous='';
 function flush(){
  if(!samples)return;
  const packets=parts,n=samples,hasSound=heard;
  parts=[];samples=0;heard=false;
  if(!hasSound||n<1600)return;
  tail=tail.then(async()=>{
   if(signal.aborted)return;
   const {text}=await post('/segment',new Blob(packets));
   if(signal.aborted||!text.trim())return;
   transcript+=(transcript?'\n':'')+text.trim();display(transcript);
   if(transcript.length-last>=600){
    const result=await post('/outline',JSON.stringify({meeting:true,stamp:preview.stamp,previous,text:transcript.slice(last)}));
    if(signal.aborted)return;
    previous=result.summary;
    last=transcript.length;preview(result)
   }
  }).catch(fail)
 }
 return {
  push(data){
   if(signal.aborted)return;
   let level=0;
   for(let i=0;i<data.length;i+=8)level+=data[i]*data[i];
   const sound=level*8>data.length*75*75;
   heard=heard||sound;
   samples+=data.length;parts.push(data);
   if(samples>=16000*22||(samples>=16000*6&&!sound))flush();
   return tail
  },
  async finish(){flush();await tail;return transcript}
 }
}

function openVoice(){
 modal('语音记录',`
 <div id="voice">
  <div class="vModes" role="group" aria-label="记录方式"><button id="quickVoice" aria-pressed="true">语音待办</button><button id="meetingVoice" aria-pressed="false">会议纪要</button></div>
  <p id="vIntro"></p>
  <div id="vCapture">
   <button id="vCloud" class="primary"></button>
   <small class="vInfo" id="vCloudInfo">仅点 GPT 功能时，音频或文字经 Cloudflare 发送给 OpenAI。使用已配对设备，额度耗尽即停。</small>
   <button id="vApple" class="primary" hidden>${ic('mic',20)}开始系统听写</button>
   <button id="vManual" class="primary">键盘听写或粘贴文字</button>
   <small id="vPrivacy"></small>
   <div class="vOther"><button id="vStart" class="soft">${ic('mic',17)}开始录音</button>
   <button id="vImport" class="soft">导入已有录音</button></div>
   <input id="vFile" type="file" accept="audio/*,.m4a,.wav,.mp3" hidden>
   <small>需要保留原音时选录音。最长 60 分钟，请保持前台。其他音频导入限 30 分钟、64 MB。</small>
  </div>
  <div id="vListening" hidden>
   <button class="primary red" id="vFinish">结束听写</button>
  </div>
  <div id="vLive" hidden>
   <div class="vTime" role="timer">00:00</div>
   <button id="vStop" class="primary red">停止录音</button>
   <small>请勿锁屏或切换应用，以免中断录音。</small>
  </div>
  <div id="vClip" hidden>
   <audio id="vAudio" controls preload="metadata"></audio>
   <div class="vBar"><a id="vDownload" download>下载原音</a><button id="vReset" class="link">重新选择</button></div>
   <button id="vCloudFile" class="primary">GPT 一键转写并整理</button>
   <button id="vPaste" class="soft full">粘贴系统转写</button>
   <button class="link full" id="vRun">用离线模型转文字</button>
   <small>系统听写只接收实时语音。离线模型首次加载约 48 MB，支持普通话。保存文字或关闭前请下载需要的原音。</small>
  </div>
  <div role="status" id="vStatus"></div>
  <button class="link full" id="vCancel" hidden>取消联网处理</button>
  <div id="vPreview" hidden></div>
  <div id="vReview" hidden>
   <label id="vSubject" hidden>会议标题<input id="vTitle" maxlength="120"></label>
   <label>转写原文<textarea id="vText" rows="4" placeholder="可修改文字，每行一件事"></textarea></label>
   <div class="vBar" id="vDictateBar" hidden>
    <button id="vBack" class="link">返回选择</button>
    <button id="vContinue" class="link" hidden>${ic('mic',17)}继续听写</button>
   </div>
   <div id="vExtract">
    <button class="soft full" id="vSmart">GPT 整理文字和时间</button>
    <label id="vSummaryBox" hidden>会议摘要<textarea rows="4" id="vSummary"></textarea></label>
    <label id="vDecisionBox" hidden>会议决定<textarea rows="2" id="vDecisions" placeholder="未识别到明确决定，可补充"></textarea></label>
    <div class="vBar"><strong id="vHeading">待办建议</strong><button id="vAgain" class="link">本机重新提取</button></div>
    <small id="vHelp"></small>
    <div id="vList"></div>
    <button id="vAdd" class="link">＋ 补充一项</button>
    <label id="vSchedule"><input type="checkbox" id="vToday">无日期的勾选项加入今天</label>
    <button class="primary" id="vSave"></button>
    <button class="link full" id="vMemo">只存为笔记</button>
   </div>
  </div>
 </div>`);
 const root=$('voice'),audio=$('vAudio'),text=$('vText'),list=$('vList'),status=$('vStatus'),error=$('err'),run=$('vRun');
 let meeting=false,chosen=false,mic,clip,raw,url,job,closed=false,edited=false,lock;
 const apple=appleSpeechEngine();
 let listening=null;
 const active=()=>!closed&&root.isConnected&&dlg.open;
 const tell=s=>{if(active())status.textContent=s};
 const releaseLock=()=>{lock?.release().catch(()=>{});lock=null};
 async function stayAwake(){
  try{
   const wake=await navigator.wakeLock.request('screen');
   if(!active()||(!job&&!mic&&!listening))wake.release();else lock=wake
  }catch{}
 }
 function clearClip(){
  audio.pause();audio.removeAttribute('src');audio.load();
  if(url)URL.revokeObjectURL(url);
  clip=url=null
 }
 editingDiscard=()=>!(mic||clip||listening||text.value||edited)||window.confirm('关闭后未保存的录音和文字会丢失，确定关闭吗？');
 dlg.addEventListener('close',()=>{
  closed=true;listening?.abort();mic?.release();job?.abort();clearClip();releaseLock()
 },{once:true});
 $('vTitle').value=iso()+' 会议纪要';
 function switchMode(on,manual=true){
  if(manual&&job)return;
  if(manual&&edited&&meeting!==on&&!window.confirm('切换会本机重新提取，覆盖手动修改的决定和行动项。继续吗？'))return;
  if(manual)chosen=true;
  if(manual&&meeting===on)return;
  meeting=on;$('vToday').checked=false;
  $('quickVoice').setAttribute('aria-pressed',String(!on));
  $('meetingVoice').setAttribute('aria-pressed',String(on));
  $('vIntro').textContent=on?'边录边分段转写，结束后整理纪要。请先征得参会人同意。':'边说边出字，自动拆分任务、日期和时间。';
  $('vCloud').textContent=on?'GPT 会议录音 · 分段转写':'GPT 实时速记';
  $('vSummaryBox').hidden=!on;
  $('vManual').textContent=on?'粘贴会议转写或用键盘听写':'键盘听写或粘贴文字';
  $('vPrivacy').textContent=(apple?'系统听写可能由 Apple 处理，微光只接收文字。':'点输入框后可用键盘麦克风听写。')+'无需下载微光模型。';
  $('vSubject').hidden=$('vDecisionBox').hidden=!on;
  $('vMemo').hidden=on;
  $('vHeading').textContent=on?'行动项':'待办建议';
  $('vHelp').textContent=on?'所有行动项都写入纪要。只勾选需要加入个人待办的项。':'有日期的事项按日期安排，其余进入待安排。';
  if(!job&&!listening&&text.value)extract()
 }
 $('quickVoice').onclick=()=>switchMode(false);
 $('meetingVoice').onclick=()=>switchMode(true);
 $('vApple').hidden=$('vContinue').hidden=!apple;
 if(apple)$('vManual').className='link full';
 switchMode(false,false);
 function reviewText(){
  $('vCapture').hidden=$('vListening').hidden=true;
  $('vReview').hidden=$('vExtract').hidden=false;
  $('vDictateBar').hidden=!!clip;
  text.readOnly=false;
  if(!edited)extract()
 }
 function keyboard(){
  if(job||listening||mic)return;
  error.textContent='';audio.pause();reviewText();
  tell('点键盘麦克风听写，或长按文本框粘贴。');
  text.focus()
 }
 $('vManual').onclick=$('vPaste').onclick=keyboard;
 $('vBack').onclick=()=>{
  if((text.value||edited)&&!window.confirm('返回会丢弃未保存的文字和事项，继续吗？'))return;
  text.value='';edited=false;extract();tell('');error.textContent='';
  $('vReview').hidden=true;$('vCapture').hidden=false
 };
 function dictate(){
  if(!apple||listening||job||mic||clip)return;
  if(edited&&!window.confirm('继续听写会根据完整原文重新提取，替换手动修改的事项。继续吗？'))return;
  const before=text.value.trimEnd();
  const append=value=>before&&value?before+'\n'+value:before||value;
  $('vCapture').hidden=$('vExtract').hidden=$('vDictateBar').hidden=true;
  $('vListening').hidden=$('vReview').hidden=false;
  text.readOnly=true;$('vFinish').disabled=false;
  tell('正在启动系统听写…');error.textContent='';
  listening=listenApple(apple,{
   ready(){if(active()){tell('正在听写 · 请说普通话');stayAwake()}},
   change(value){if(active()){text.value=append(value);text.scrollTop=text.scrollHeight}},
   end(value,note){
    listening=null;releaseLock();if(!active())return;
    text.value=append(value);
    if(value){
     edited=false;
     if(!chosen&&isMeetingSpeech(text.value))switchMode(true,false)
    }
    reviewText();
    tell((note||'')+(value?'请核对文字和事项。':'可点键盘麦克风听写，或粘贴已有文字。'))
   }
  });
  listening.start()
 }
 $('vApple').onclick=$('vContinue').onclick=dictate;
 $('vFinish').onclick=()=>{
  $('vFinish').disabled=true;tell('正在整理听写…');listening?.stop()
 };
 function isMeetingSpeech(s){return /会议纪要|今天开会|本次会议|今天的会议|会议决定|散会|这次组会/.test(s)}
 function ready(blob,isRaw,reason=''){
  if(!active())return;
  releaseLock();mic=null;raw=isRaw;clip=blob;
  $('vLive').hidden=$('vCapture').hidden=true;$('vClip').hidden=false;
  url=URL.createObjectURL(blob);audio.src=url;
  const d=$('vDownload');d.href=url;d.download=isRaw?'微光-'+iso()+'-'+Date.now()+'.wav':blob.name;
  tell(reason)
 }
 $('vImport').onclick=()=>$('vFile').click();
 $('vFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file||job||mic)return;
  sourceDate=new Date();
  error.textContent='';
  if(file.size>=44&&file.size<=115200044&&file.size%2===0){
   // Reopen full-length WAVs exported here, without decoding the whole file.
   const head=new Uint8Array(await file.slice(0,44).arrayBuffer());
   const match=new Uint8Array(await waveClip([],(file.size-44)/2).slice(0,44).arrayBuffer());
   if(!active()||job||mic||clip||listening||!$('vReview').hidden)return;
   if(head.every((byte,i)=>byte===match[i]))return ready(file,true)
  }
  if(!file.size||file.size>64000000){error.textContent='请选择 64 MB 以内的有效音频。';return}
  ready(file,false)
 };
 $('vStart').onclick=()=>{
  sourceDate=new Date();error.textContent='';$('vCapture').hidden=true;
  tell('等待麦克风权限…');
  mic=captureSpeech(seconds=>{
   if(!active())return;
   if(!seconds){tell('录音中');$('vLive').hidden=false;stayAwake()}
   root.querySelector('.vTime').textContent=pad(Math.floor(seconds/60))+':'+pad(Math.floor(seconds%60))
  },(blob,reason)=>ready(blob,true,reason),message=>{
   if(!active())return;
   releaseLock();mic=null;$('vLive').hidden=true;$('vCapture').hidden=false;tell('');error.textContent=message
  })
 };
 $('vStop').onclick=()=>mic?.stop();
 $('vReset').onclick=()=>{
  if(!window.confirm('放弃这段录音和转写，重新选择吗？'))return;
  clearClip();$('vToday').checked=false;text.value='';list.innerHTML='';edited=false;summary.value='';$('vDecisions').value='';$('vTitle').value=iso()+' 会议纪要';
  $('vClip').hidden=$('vReview').hidden=true;$('vCapture').hidden=false;
  error.textContent='';tell('');run.textContent='用离线模型转文字'
 };
  let sourceDate=new Date(),cloudBusy=false,quotaStopped=false;
 const summary=$('vSummary'),previewBox=$('vPreview');
 function cloudUI(busy){
  cloudBusy=busy;
  for(const id of ['quickVoice','meetingVoice','vCloud','vCloudFile','vSmart','vPaste','vReset','vRun','vBack','vContinue','vApple','vStart','vManual','vImport','vTitle'])$(id).disabled=busy;
  if(quotaStopped)for(const id of ['vCloud','vCloudFile','vSmart'])$(id).disabled=true;
  $('vCancel').hidden=!busy||!!mic;
  text.readOnly=busy;
  $('vExtract').hidden=busy;
  if(!busy){previewBox.hidden=true;$('vLive').hidden=true}
 }
 function renderOutline(data){
  if(!Array.isArray(data?.tasks)||!Array.isArray(data.decisions)||typeof data.summary!=='string')throw cloudFailure('upstream');
  if(meeting&&data.title)$('vTitle').value=data.title.slice(0,120);
  summary.value=meeting?data.summary:'';
  $('vDecisions').value=data.decisions.join('\n');list.replaceChildren();
  for(const t of data.tasks)if(t.title?.trim())addEntry(t.title.slice(0,150),!meeting&&t.mine===true,t);
  edited=true;recount()
 }
 async function useCloud(mode){
  if(!active()||job||mic||listening||cloudBusy||quotaStopped)return;
  if(mode==='text'&&!text.value.trim()){tell('请先输入要整理的文字。');return}
  if(mode==='file'&&!clip)return;
  if((edited||mode==='file'&&text.value)&&!confirm('重新整理会替换当前提取结果，继续吗？'))return;
  if(!confirm((mode==='text'?'本次文字':'本次音频和文字')+'将通过微光的 Cloudflare 服务发送至 OpenAI，使用 API 额度。请确保已获参与者同意。继续吗？'))return;
  const control=job=new AbortController(),{signal}=control;
  const prior=text.value;let channel,key,failed,warning='',changed=false,canceled=false;
  $('vCancel').onclick=()=>{canceled=true;control.abort();mic?.stop()};
  function fail(e){
   if(signal.aborted)return;
   if(['quota','region','key','off'].includes(e.code)){
    quotaStopped=true;
    if(active())$('vCloudInfo').textContent=e.message
   }
   failed=e;control.abort();mic?.stop();
   if(active())tell(e.message)
  }
  const post=(path,body)=>voicePost(path,body,key,signal);
  const display=s=>{
   if(signal.aborted||!active())return;
   if(s.trim()){text.value=s;text.scrollTop=text.scrollHeight;changed=true}
  };
  const preview=data=>{
   if(!active())return;
   previewBox.hidden=false;
   previewBox.textContent=['阶段摘要',data.summary,...data.tasks.map(x=>'• '+[x.owner,x.title,x.when].filter(Boolean).join(' '))].join('\n')
  };
  if(mode==='mic')sourceDate=new Date();
  let context;
  // On iOS the user gesture may expire before the availability check returns.
  // Wake the audio engine here, but request the microphone only after approval.
  if(mode==='mic'&&window.AudioContext)try{context=new AudioContext();context.resume().catch(()=>{})}catch{}
  preview.stamp=localStamp(sourceDate);
  audio.pause();error.textContent='';cloudUI(true);
  $('vCapture').hidden=true;previewBox.hidden=true;
  tell('正在检查语音服务…');
  try{
   key=await deviceVoiceKey();
   await post('/check','');
   if(signal.aborted||!active())return;
   if(mode!=='text'){
    const init=()=>channel=meeting||mode==='file'?meetingChannel(post,signal,display,fail,preview):liveChannel(key,signal,display,fail);
    $('vReview').hidden=false;
    $('vDictateBar').hidden=true;
    if(mode==='mic'){
     tell('等待麦克风权限…');
     await new Promise((resolve,reject)=>{
      mic=captureSpeech(seconds=>{
       if(!active()||signal.aborted)return;
       if(!seconds){
        try{init()}catch{fail(cloudFailure('lost'));return}
        $('vLive').hidden=false;$('vCancel').hidden=true;stayAwake();
        tell(meeting?'会议录音中 · 停顿或约 22 秒后显示文字':'实时速记中 · 最长 5 分钟')
       }
       root.querySelector('.vTime').textContent=pad(Math.floor(seconds/60))+':'+pad(Math.floor(seconds%60));
       if(!changed&&seconds>=(meeting?32:10))tell('还没收到文字，请检查麦克风。原音仍在本机录制。');
       if(!meeting&&seconds>=300)mic.stop('已到 5 分钟。')
      },(file,reason)=>{
       if(active()){ready(file,true,reason);warning=reason;$('vCancel').hidden=false}
       resolve()
      },message=>{mic=null;reject(Error(message))},pcm=>{
       if(!signal.aborted&&active())channel?.push(pcm)
      },context);context=null
     });
    }else{
     init();stayAwake();tell('正在分段转写录音…');
     await readVoiceFile(clip,raw,signal,pcm=>channel.push(pcm))
    }
    if(signal.aborted||!active())return;
    tell('正在接收剩余转写…');
    await channel.finish();
    if(signal.aborted||!active())return;
    if(!changed)throw Error('未识别到人声。请试听原音，或使用本机听写。');
    if(!chosen&&isMeetingSpeech(text.value))switchMode(true,false)
   }
   if(text.value.length>50000)throw Error('原文超过 5 万字，请分段整理。');
   tell('正在整理事项、时间和负责人…');
   const result=await post('/outline',JSON.stringify({meeting,stamp:preview.stamp,text:text.value}));
   if(!active()||signal.aborted)return;
   renderOutline(result);
   tell(warning+'已整理，请核对日期和归属。'+(clip?'如需保留原音，请先下载。':''))
  }catch(e){fail(e)}
  finally{
   context?.close().catch(()=>{});control.abort();job=null;releaseLock();
   if(active()){
    cloudUI(false);
    $('vCapture').hidden=!!clip||!!text.value;
    $('vReview').hidden=!text.value&&!clip;
    $('vDictateBar').hidden=!!clip;
    if(canceled){if(changed){edited=false;extract()}tell('已取消联网处理，保留现有文字。')}
    if(failed){
     if(changed){edited=false;extract()}
     else text.value=prior;
     tell(failed.message+(changed?' 已保留当前文字，以下为本机初步提取。':''))
    }
   }
  }
 }
 $('vCloud').onclick=()=>useCloud('mic');
 $('vCloudFile').onclick=()=>useCloud('file');
 $('vSmart').onclick=()=>useCloud('text');
 summary.oninput=()=>{edited=true};

 const entries=()=>Array.from(list.children,row=>({
  title:row.querySelector('textarea').value.trim(),checked:row.querySelector('input').checked,
  date:row.querySelector('[type=date]')?.value||'',time:row.querySelector('[type=time]')?.value||'',
  deadline:row.querySelector('select')?.value==='due',meta:row.querySelector('small')?.textContent||''
 }));
 function recount(){
  const checked=entries().filter(x=>x.title&&x.checked),n=checked.length;
  $('vSave').textContent=meeting?'确认保存纪要'+(n?'和 '+n+' 条待办':''):'确认添加 '+n+' 条待办';
  $('vSchedule').hidden=!checked.some(x=>!x.date);
  if($('vSchedule').hidden)$('vToday').checked=false;
  $('vSave').disabled=!meeting&&!n
 }
 function addEntry(title,checked,info){
  const row=document.createElement('div');row.className='vItem';
  row.innerHTML='<input type="checkbox" aria-label="加入我的待办"><textarea rows="1" maxlength="600" aria-label="事项内容"></textarea><button aria-label="移除这项">'+ic('close',16)+'</button>';
  row.querySelector('input').checked=checked;
  const f=row.querySelector('textarea');f.value=title;
  row.querySelector('button').onclick=()=>{edited=true;row.remove();recount()};
  if(info){
   const more=document.createElement('div');more.className='vDates';
   more.innerHTML='<small></small><select aria-label="时间类型"><option value="plan">安排</option><option value="due">截止</option></select><input type="date" aria-label="事项日期"><input type="time" aria-label="事项时间">';
   more.querySelector('small').textContent=[info.category,info.owner,info.when].filter(Boolean).join(' · ');
   more.querySelector('select').value=info.deadline?'due':'plan';
   more.querySelector('[type=date]').value=validDay(info.date)?info.date:'';
   more.querySelector('[type=time]').value=info.time||'';
   row.append(more)
  }
  list.append(row);
  const grow=()=>{f.style.height='auto';f.style.height=Math.min(160,f.scrollHeight+3)+'px'};
  grow();f.oninput=grow;
  return f
 }
 list.oninput=()=>{edited=true;recount()};
 $('vDecisions').oninput=()=>{edited=true};
 $('vAdd').onclick=()=>{edited=true;addEntry('',!meeting).focus();recount()};
 function extract(){
  summary.value='';const {decisions,tasks}=voiceOutline(text.value,meeting);
  $('vDecisions').value=decisions.join('\n');list.innerHTML='';
  for(const title of tasks)addEntry(title,!meeting,localVoiceTime(title,sourceDate));
  edited=false;recount()
 }
 text.oninput=e=>{
  if(e.isComposing||listening||job)return;
  if(!chosen&&!meeting&&!edited&&isMeetingSpeech(text.value))switchMode(true,false);
  else if(!edited)extract();
  else tell('已保留手动修改。如需覆盖，请点「本机重新提取」。')
 };
 text.oncompositionend=()=>text.oninput({});
 $('vAgain').onclick=()=>{
  if(!edited||window.confirm('用原文重新提取，覆盖手动修改的决定和事项吗？')){extract();tell('已重新提取')}
 };
 run.onclick=async()=>{
  if(cloudBusy)return;if(job){job.abort();return}
  if(!clip)return;
  if(!raw&&audio.duration>1800){error.textContent='请导入 30 分钟内的音频。';return}
  if(text.value&&!window.confirm('重新转写会覆盖当前文字和提取结果，继续吗？'))return;
  audio.pause();job=new AbortController();stayAwake();
  $('vCloudFile').disabled=$('vPaste').disabled=true;error.textContent='';run.textContent='取消转写';$('vReset').disabled=true;
  text.readOnly=true;$('vExtract').hidden=true;tell('读取音频…');
  const signal=job.signal,previous=text.value;let changed=false;
  try{
   const result=await speechToText(clip,raw,signal,tell,part=>{
    if(active()){changed=true;text.value=part;$('vReview').hidden=false}
   });
   if(!active()||signal.aborted)return;
   if(!result)throw Error('没有识别到清晰的普通话，可重试或手动填写。');
   text.value=result;
   if(!chosen&&isMeetingSpeech(result))switchMode(true,false);
   tell('转写完成，请核对人名、时间和事项。')
  }catch(e){if(active()&&!signal.aborted)error.textContent=e.message}
  finally{
   releaseLock();job=null;
   if(active()){
    if(signal.aborted)tell('已取消，保留已有文字。');
    $('vCloudFile').disabled=quotaStopped;$('vPaste').disabled=false;run.textContent='重新离线转写';$('vReset').disabled=false;text.readOnly=false;
    $('vReview').hidden=$('vExtract').hidden=false;if(changed||!previous)extract()
   }
  }
 };
 async function save(memoOnly){
  if(job||listening||mic||dlg.dataset.busy)return;
  const original=text.value.trim(),items=entries().filter(x=>x.title),now=new Date().toISOString();
  const batch=[],known=new Set(rows.filter(x=>['inbox','task','plan'].includes(x.type)&&!x.done).map(x=>JSON.stringify([x.title,x.type==='inbox'?'':x.day,x.deadline||x.time||''])));
  const make=x=>({id:newId(),...validate({updated:now,day:iso(),...x})});
  let duplicates=0;
  try{
   if(meeting||memoOnly){
    if(!original)throw Error('请先填写原文。');
    const decisions=$('vDecisions').value.trim(),title=meeting?$('vTitle').value.trim():original.split('\n')[0].slice(0,42);
    const note=meeting?[summary.value.trim()?'会议摘要\n'+summary.value.trim():'',decisions?'会议决定\n'+decisions:'',items.length?'行动项\n'+items.map(i=>'• '+[i.title,i.meta,i.date?(i.deadline?'截止 ':'安排 ')+i.date:'',i.time].filter(Boolean).join('  ')).join('\n'):'','转写原文\n'+original].filter(Boolean).join('\n\n'):original;
    const blocks=note.length<=50000?[note]:note.match(/[\s\S]{1,24500}/gu)||[''];
    blocks.forEach((part,i)=>batch.push(make({type:'memo',title:blocks.length>1?title.slice(0,135)+' · '+(i+1)+'/'+blocks.length:title,note:part,tags:[meeting?'会议纪要':'语音'],pinned:false})))
   }
   if(!memoOnly)for(const item of items.filter(x=>x.checked)){
    const day=item.date||($('vToday').checked?iso():'');
    if(item.time&&!day)throw Error('有时间但缺少日期，请补日期或勾选加入今天。');
    const id=JSON.stringify([day?item.title.slice(0,160):item.title,day,day?item.time:'']);
    if(known.has(id)){duplicates++;continue}
    known.add(id);
    batch.push(make(day?{type:item.deadline?'task':'plan',day,title:item.title.slice(0,160),
     note:[item.title.slice(160),item.meta==='本机提取'?'':item.meta].filter(Boolean).join(' ').slice(0,600),
     ...(item.deadline?{due:day,deadline:item.time}:{time:item.time})}:{type:'inbox',title:item.title}))
   }
   if(!batch.length)throw Error(duplicates?'相同待办已存在。':'请勾选要加入的待办。');
   dlg.dataset.busy='1';sheet.inert=true;
   await storeRows([...batch,...rows],rev);
   editingDiscard=null;shelf='all';limit=30;dlg.close();render();
   notify('已保存 '+batch.length+' 条'+(duplicates?'，跳过 '+duplicates+' 条重复待办':''));window.scrollTo(0,0)
  }catch(e){
   error.textContent=e.message||'保存失败，录音和文字仍在。';
   error.scrollIntoView({block:'nearest'});
   if(dlg.dataset.busy)try{await reload()}catch{}
  }finally{delete dlg.dataset.busy;sheet.inert=false}
 }
 $('vSave').onclick=()=>save(false);$('vMemo').onclick=()=>save(true)
}

function openMenu(){
 const options=[['go:home','安排与截止','date'],['go:graph','科研笔记与星图','graph'],['go:life','生活与运动','life'],['shelf:todo','未完成的事','check'],['shelf:pin','置顶笔记','flag'],['newMore','更多记录方式','plus'],['settings','设置与备份','tune']];
 modal('更多','<div class="simpleMenu">'+options.map(([k,v,i])=>btn(k,v,ic(i,19)+v,'menuChoice')).join('')+'</div><div class="versionLine"><small>v13.0 · <span id="cacheState" role="status">'+esc(cacheLabel)+'</span></small><button id="checkUpdate" data-a="update" class="link">检查更新</button></div>')
}
function chooseType(){
 modal('这条想怎么记？','<div class="simpleMenu">'+[['memo','普通笔记','notes'],['inbox','待办','check'],['research','科研笔记','graph']].map(([k,v,i])=>btn('setMode:'+k,v,ic(i,19)+v+(mode===k?ic('check',17):''),'menuChoice')).join('')+'</div>')
}
function tinyRow(x){
 const action=x.type==='plan'||x.type==='task'||x.type==='inbox',title=nameOf(x),stamp=x.updated?new Date(x.updated):null;
 const day=stamp?iso(stamp):x.day;
 const sub=[x.pinned?'置顶':'',rel(day)+(stamp&&day===iso()?' '+pad(stamp.getHours())+':'+pad(stamp.getMinutes()):''),x.direction||'',x.due?rel(x.due)+' '+(x.deadline||'')+' 截止':(x.time||''),...(x.tags||[]).slice(0,2).map(t=>'#'+t)].filter(Boolean).map(esc).join(' · ');
 const plain=(x.note||'').trim(),body=plain.startsWith(title)?plain.slice(title.length).trim():plain;
 const lead=action?btn((x.type==='inbox'?'finishInbox:':'toggle:')+x.id,x.done?'恢复':'完成',x.done?ic('check',16):' ','tick'):'';
 const text='<b>'+esc(title)+'</b>'+(body?'<span>'+esc(body.slice(0,130))+'</span>':'')+'<small>'+sub+'</small>';
 return '<div class="streamRow '+(x.done?'done':'')+'">'+lead+btn('edit:'+x.id,'打开'+kinds[x.type]+' '+title,text,'streamText')+(x.type==='inbox'?btn('arrange:'+x.id,'排时间','','link'):'')+'</div>'
}
function voiceButton(){
 const wave=[5,11,19,9,15,28,17,10,21,32,18,8,15,23,12,6];
 return btn('voice','录音转文字，语音待办或会议纪要',
  '<span class="micBadge">'+ic('mic',23)+'</span><span><b>录音转文字</b><small>语音待办 · 会议纪要</small></span>'+
  '<span class="waveBars" aria-hidden="true">'+wave.map(h=>'<i style="height:'+h+'px"></i>').join('')+'</span>'+ic('back',19),'voiceLaunch')
}
function todayPanel(t,open){
 const pending=inboxItems().length;
 const buttons=(pending?btn('inbox','查看待安排','待安排 '+pending,'link pendingCount'):'')+
  btn('addToday','添加今日待办',ic('plus',17)+'添加','link');
 const detail=open.map(x=>{
  const due=x.due===t;
  const when=(x.day===t&&x.time?esc(x.time):'')+(due?'<span class="dayDue">'+esc(x.deadline||'今天')+' 截止</span>':'');
  return '<div class="todayRow">'+btn('toggle:'+x.id,'完成 '+x.title,'<span></span>','todayTick')+
   btn('edit:'+x.id,'编辑 '+x.title,'<span>'+esc(x.title)+'</span>'+(when?'<small>'+when+'</small>':''),'todayEdit')+'</div>'
 }).join('');
 return '<section id="todayPanel" aria-label="今日待办"><div class="dayHead"><h2>今日待办</h2><span class="dayCount">'+open.length+'</span>'+buttons+'</div>'+
  (detail||'<p class="todayFree">'+ic('check',17)+(todayItems(rows,t).length?'今天的待办都完成了':'今天暂无待办')+'</p>')+'</section>'
}
function addToday(value={}){
 modal('添加今日待办','<form id="todayForm">'+input('title','要做什么',value.title,'text','required maxlength="160" placeholder="例如，修改实验报告"')+
  input('time','今天几点（选填）',value.time,'time')+submit('核对待办')+'</form>');
 const form=$('todayForm');
 form.onsubmit=e=>{
  e.preventDefault();
  try{
   const next={id:newId(),...validate({type:'plan',day:iso(),title:form.elements.title.value,time:form.elements.time.value})};
   preview('添加今日待办',null,next,()=>addToday(next))
  }catch(e){$('err').textContent=e.message}
 };
 editingDiscard=()=>!form.elements.title.value.trim()||window.confirm('放弃未保存的待办吗？');
 form.elements.title.focus()
}
function feed(){
 const t=iso();
 const timed=x=>[x.day===t&&x.time||'99',x.due===t&&x.deadline||'99'].sort()[0];
 const open=shelf==='all'?todayItems(rows,t).filter(x=>!x.done).sort((a,b)=>timed(a).localeCompare(timed(b))):[];
 const shown=new Set(open);
 const a=rows.filter(x=>!shown.has(x)&&x.type!=='health'&&(shelf==='pin'?x.pinned:shelf==='todo'?['inbox','task','plan'].includes(x.type)&&!x.done:true));
 const stamp=x=>x.updated?new Date(x.updated).getTime():new Date((x.day<t?x.day:t)+'T00:00:00').getTime();
 a.sort((x,y)=>stamp(y)-stamp(x));
 const special=mode==='inbox'?'待办':mode==='research'?'科研笔记':'';
 const top='<div class="compose"><div class="dawn"><h1>'+fmt(t)+'<small>星期'+wk[dayOf(t).getDay()]+'</small></h1></div><form id="fast"><textarea id="thought" aria-label="直接写下想法" rows="2" maxlength="50000" placeholder="想到什么，写在这里…" autocapitalize="sentences">'+esc(draft)+'</textarea><div class="fastTools">'+btn('chooseType','更改这条记录的类型',ic(special?typeMark[mode]:'plus',20)+special,'typeMore')+'<button type="submit" id="commitText" '+(saving?'disabled':'')+'>记下</button></div></form></div>';
 const items=a.length?'<div class="stream">'+a.slice(0,limit).map(tinyRow).join('')+'</div>'+(a.length>limit?btn('more','更早的记录','','link full'):''):'<p class="emptyFeed">'+({pin:'还没有置顶笔记。',todo:'没有未完成的待办。',all:'第一条记录会出现在这里。'})[shelf]+'</p>';
 if(shelf!=='all')return '<h1 class="listTitle">'+(shelf==='pin'?'置顶笔记':'未完成的事')+'</h1>'+items;
 return top+voiceButton()+todayPanel(t,open)+'<div id="reportSlot">'+reportCard()+'</div>'+(a.length?'<h2 class="recentLabel">最近记录</h2>'+items:'')
}
function moreWays(){
 const links=[['note:memo','长笔记','notes'],['note:research','科研笔记','graph'],['openGraph','科研星图','sparkle'],['new:task','任务与截止','date'],['capture','待安排','flag'],['quick','一句话安排','chat'],['new:water','饮水','water'],['new:sleep','睡眠','sleep'],['new:plan','生活计划','life']];
 modal('更多记录方式','<div class="moreGrid">'+links.map(([k,v,i])=>btn(k,v,ic(i,22)+v,'')).join('')+'</div>')
}
function hookFast(){
 const f=$('fast'),area=$('thought');if(!f)return;
 area.oninput=()=>{draft=area.value;area.style.height='auto';area.style.height=Math.min(260,Math.max(74,area.scrollHeight))+'px'};
 area.oninput();
 area.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&(e.metaKey||e.ctrlKey)){e.preventDefault();f.requestSubmit()}};
 f.onsubmit=async e=>{
  e.preventDefault();if(saving)return;
  const text=area.value.trim();if(!text){area.focus();return}
  if(mode==='inbox'&&text.length>600){notify('待办最多 600 字，可改选随记保存');return}
  saving=true;area.readOnly=true;$('commitText').disabled=true;
  try{
   const type=mode,updated=new Date().toISOString(),day=iso(),title=text.split('\n')[0].slice(0,42);
   const record={id:newId(),...validate(type==='inbox'?{type,day,updated,title:text}:{type,day,updated,title,note:text,tags:[],pinned:false})};
   await storeRows([record,...rows],rev);
   draft='';mode='memo';shelf='all';limit=30;saving=false;render();notify('已记下');setTimeout(applyUpdate,350);window.scrollTo(0,0)
  }catch(err){saving=false;area.readOnly=false;$('commitText').disabled=false;notify(err.message||'没有写入，文字已保留');try{await reload()}catch{}}
 }
}
function agenda(){
 const items=todayItems(rows,selected);
 const more=rows.filter(x=>x.type==='task'&&!x.done&&x.due&&!items.includes(x)).sort(dueSort);
 return pageTitle('安排',fmt(selected)+' · 星期'+wk[dayOf(selected).getDay()],btn('calendar','选择日期',ic('date'),'icon pale'))+week()+
 '<section>'+title(rel(selected),add('plan','安排'))+list(items,'这一天还没有安排')+'</section>'+
 '<section>'+title('截止日期',add('task','任务'))+list(more.slice(0,4),'没有其他截止日期')+btn('go:book','全部学习任务','','link full')+'</section>'+inboxStrip()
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
 if(original&&x.type==='memo'){
  f.querySelector('.inkline').insertAdjacentHTML('afterend',btn('upgradeNote','转为科研笔记',ic('graph',16)+'转为科研笔记','link'));
  f.querySelector('[data-a="upgradeNote"]').onclick=()=>{
   const v=Object.fromEntries(new FormData(f));
   noteEditor({...x,type:'research',title:v.title,note:v.note,pinned:!!v.pinned,source:v.source,tags:v.tags.split(/[,，、]/).map(i=>i.trim()).filter(Boolean)},original);
   $('notepad').querySelector('details').open=true;
   editingDiscard=()=>window.confirm('还没有保存，确定放弃修改吗？')
  }
 }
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

function pageTitle(h,tag,extra=''){return '<div class="pageTitle"><div><h1>'+h+'</h1><p>'+tag+'</p></div>'+extra+'</div>'}
function study(){
 let tasks=rows.filter(x=>x.type==='task'),todo=tasks.filter(x=>!x.done).sort(dueSort),done=tasks.filter(x=>x.done);
 return pageTitle('学习',todo.length+' 项待办 · '+todo.filter(late).length+' 项逾期',add('task','任务'))+
 '<div class="switch">'+[['todo','待完成'],['done','已完成'],['all','全部']].map(([id,t])=>btn('filter:'+id,t,'',id===filter?'on':'')).join('')+'</div>'+
 list(filter==='todo'?todo:filter==='done'?done:todo.concat(done),filter==='done'?'完成的任务会出现在这里':'添加任务，分别设置计划时间和截止时间。')
}
function life(){
 let a=rows.filter(x=>['water','sleep','plan'].includes(x.type)&&x.day===selected);
 return pageTitle('生活',fmt(selected)+' · 星期'+wk[dayOf(selected).getDay()],btn('calendar','切换日期',ic('date'),'icon pale'))+week()+'<div id="reportSlot">'+reportCard()+'</div>'+lifeStats(selected)+healthPanel()+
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
 topbar();ui.className='single';ui.innerHTML=({notes:feed,home:agenda,book:study,graph:researchView,life})[tab]();hookFast()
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
     if(p.next.type==='inbox'||(shelf==='pin'&&isPage(p.next)&&!p.next.pinned))shelf='all';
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
const release='13.0-b8b1675915';
let registration,checking,available=false,refreshing=false,cacheLabel='本机保存';
function setCacheLabel(value){
 cacheLabel=value;
 if($('cacheState'))$('cacheState').textContent=value
}
function applyUpdate(){
 if(!available||refreshing||document.hidden)return;
 const menu=dlg.open&&$('checkUpdate');
 if(saving||dlg.dataset.busy||draft||$('thought')?.value||dlg.open&&!menu||
    document.activeElement?.matches('input,textarea,[contenteditable]')){
  setCacheLabel('新版已就绪，结束编辑后更新');
  return
 }
 refreshing=true;
 location.reload()
}
function askVersion(){
 navigator.serviceWorker.controller?.postMessage({type:'wg-version'})
}
function watchInstall(){
 const worker=registration.installing;
 if(!worker)return;
 setCacheLabel('正在更新…');
 worker.addEventListener('statechange',()=>{
  if(worker.state==='redundant')setCacheLabel('更新未完成，请稍后重试');
  if(worker.state==='activated')askVersion()
 })
}
async function checkUpdate(){
 if(available)return applyUpdate();
 if(!registration)return prepareOffline();
 if(checking||registration.installing)return;
 checking=true;
 setCacheLabel('正在检查…');
 try{
  await registration.update();
  if(!registration.installing&&!registration.waiting){
   setCacheLabel('已检查更新');
   askVersion()
  }
 }catch{setCacheLabel('检查失败，请联网重试')}
 finally{checking=false}
}
async function prepareOffline(){
 if(!('serviceWorker' in navigator)){setCacheLabel('当前浏览器不支持离线更新');return}
 if(checking)return;
 checking=true;
 try{
  registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  registration.addEventListener('updatefound',watchInstall);
  if(registration.installing)watchInstall();
  else if(registration.active){setCacheLabel('离线可用');askVersion()}
 }catch{setCacheLabel('未缓存，请联网重试')}
 finally{checking=false}
}
if('serviceWorker' in navigator){
 navigator.serviceWorker.addEventListener('message',e=>{
  if(e.source!==navigator.serviceWorker.controller||e.data?.type!=='wg-version')return;
  available=e.data.release!==release;
  if(available)applyUpdate();
  else if(!registration?.installing)setCacheLabel('离线可用')
 });
 navigator.serviceWorker.addEventListener('controllerchange',askVersion);
 window.addEventListener('pageshow',e=>{if(e.persisted)checkUpdate()});
 window.addEventListener('online',checkUpdate);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate()});
 dlg.addEventListener('close',()=>setTimeout(applyUpdate,300));
 document.addEventListener('focusout',()=>setTimeout(applyUpdate,100));
 document.addEventListener('input',()=>{if(available)setTimeout(applyUpdate,100)});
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
 const head='<section class="wgHealth">'+title('<span class="wgTitle">'+watchIcon+'Apple 健康</span>',btn('healthManual','手动导入','','soft'));
 const help='';
 if(!rows.some(x=>x.type==='health'))return '<div class="wgFoot">'+btn('healthManual','手动导入健康数据','手动导入健康数据','link')+'</div>';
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
 '<div class="wgFoot">'+help+(current?btn('edit:'+current.id,'管理当天数据','','link'):'')+'</div></section>'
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
 if(tab==='life'&&dlg.open&&sheet.querySelector('[data-a="healthImport"]'))previewHealth(raw)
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

const wgDecode=t=>Uint8Array.from(atob(t.replace(/_/g,'/').replace(/-/g,'+')),c=>c.charCodeAt(0));
const wgEncode=a=>btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function checkReport(v){
 const day=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 if(!v||!day(v.start)||!day(v.end)||v.end<v.start||Date.parse(v.end)-Date.parse(v.start)>13*86400000||v.end>new Date(Date.now()+28800000).toISOString().slice(0,10)||!Number.isSafeInteger(v.issued)||v.issued>Date.now()+300000||Date.now()-v.issued>=604800000)throw Error('报告时间无效或已过期');
 for(const [k,n] of [['summary',320],['step',140],['coverage',160]])if(typeof v[k]!=='string'||!v[k].trim()||v[k].length>n)throw Error('报告内容无效');
 return {start:v.start,end:v.end,summary:v.summary,step:v.step,coverage:v.coverage,issued:v.issued}
}
async function openReport(bin,secret){
 const a=new Uint8Array(bin);
 if(a[0]!==10||a.length<48||a.length>16384)throw Error('报告格式无效');
 const key=await crypto.subtle.importKey('raw',wgDecode(secret),'AES-GCM',false,['decrypt']);
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(1,13),additionalData:new TextEncoder().encode('weiguang/v10')},key,a.slice(13));
 return checkReport(JSON.parse(new TextDecoder().decode(plain)))
}
const relayUrl='https://wg-report-b7f1221.wg-mobile-b7f1221.workers.dev/latest';
const pairKey='wg.report.pair.10',cacheKey='wg.report.cache.10';
let currentReport=null,reportState='',pulling=false;
function reportCard(){
 const v=currentReport;
 const stamp=v?new Date(v.issued).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
 if(v&&Date.now()-v.issued<604800000)return '<aside class="reportTile"><small>运动与睡眠　'+esc(v.start)+' 至 '+esc(v.end)+'</small><p>'+esc(v.summary)+'</p><strong>下一步　'+esc(v.step)+'</strong><small>'+esc(v.coverage)+' · '+esc(stamp)+' 更新'+(reportState?' · '+esc(reportState):'')+'</small></aside>';
 return reportState?'<div class="wgFoot"><small>'+esc(reportState)+'</small>'+(pulling?'':btn('retryReport','重试','','link'))+'</div>':''
}
function reportMenu(){
 if(!relayUrl)return '';
 return btn('reportSettings','运动分析配对',ic('life',18)+'运动分析配对','link full')
}
function pairScreen(){
 if(!relayUrl)return;
 const paired=!!localStorage.getItem(pairKey);
 modal('运动分析',paired?'<p><span id="pairStatus">'+esc(reportState||(currentReport?'已收到报告':'已在本机配对'))+'</span></p><p>打开微光时自动更新。解除配对会移除本机凭据与缓存。</p>'+btn('retryReport','重新同步','','soft full')+btn('unpair','解除本机配对','','danger'):'<p>粘贴 Mac 上的私人配对码。只需一次，以后打开微光就能看报告。请勿分享配对码。</p><input id="pairCode" type="password" aria-label="配对码" autocomplete="off" autocapitalize="off" spellcheck="false">'+btn('pair','配对','','primary'))
}
const pairProof='lxf_ZWPRzMREwGwexZDkI-RTjfjBylQaUEkVKXhuEbQ';
const reportEndpoints=[relayUrl,'https://wg-report-b7f1221.pages.dev/latest'].filter(Boolean);
const normalizePair=s=>s.trim().replace(/[\s\u200B\u200E\u200F\uFEFF]/g,'').replace(/[。．]/g,'.');
let activeRead=null;
function updateSlot(){
 const slot=$('reportSlot');if(slot)slot.innerHTML=reportCard();
 const status=$('pairStatus');if(status)status.textContent=reportState||(currentReport?'已收到报告':'已在本机配对')
}
async function receiveReport(endpoint,token,key,signal){
 const r=await fetch(endpoint,{headers:{Authorization:'Bearer '+token},referrerPolicy:'no-referrer',credentials:'omit',redirect:'error',cache:'no-store',signal});
 if(r.status===204)return null;
 if(r.status===401||r.status===403)throw Error('denied');
 if(r.status!==200)throw Error('server');
 const data=new Uint8Array(await r.arrayBuffer());
 try{return {data,v:await openReport(data,key)}}
 catch(e){throw Error(e?.message?.includes('过期')?'expired':'decode')}
}
async function readLatest(token,key){
 const job=new AbortController();activeRead=job;
 const timer=setTimeout(()=>job.abort(),12000);
 try{
  return await Promise.any(reportEndpoints.map(u=>receiveReport(u,token,key,job.signal).then(result=>{
   if(!result)throw Error('empty');
   return result
  })))
 }catch(e){
  const reasons=(e.errors||[e]).map(x=>x.message);
  if(reasons.includes('empty'))return null;
  if(reasons.includes('expired'))throw Error('上一份报告已过期，等待下一份');
  if(reasons.includes('decode'))throw Error('收到的报告无法解密，已保留上次结果');
  if(reasons.includes('denied'))throw Error('服务拒绝读取，请检查配对权限');
  throw Error('暂时连不上报告服务，联网后会再试')
 }finally{clearTimeout(timer);job.abort();if(activeRead===job)activeRead=null}
}
async function pullReport(input){
 if(!relayUrl)return;
 const pairing=typeof input==='string';
 const field=pairing?$('pairCode'):null;
 const error=msg=>{if(field&&field===$('pairCode'))$('err').textContent=msg};
 if(pulling){error('正在连接，请稍候');return}
 let creds;try{creds=pairing?normalizePair(input):localStorage.getItem(pairKey)}catch{error('无法使用本机存储，请检查浏览器设置。');return}
 if(!creds&&!pairing)return;
 if(!/^WG10\.[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/.test(creds)){error('配对码不完整，请从 Mac 复制完整的微光配对码。');return}
 const [,token,key]=creds.split('.');
 pulling=true;
 try{
  if(pairing){
   error('');
   if(!globalThis.crypto?.subtle){error('请在 Safari 用安全链接打开微光。');return}
   const proof=wgEncode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('weiguang-pair-v1:'+creds))));
   if(proof!==pairProof){error('配对码不匹配，请从 Mac 重新复制。');return}
   if(!dlg.open||!field||field!==$('pairCode')||normalizePair(field.value)!==creds)return;
   try{
    localStorage.setItem(pairKey,creds);
    if(localStorage.getItem(pairKey)!==creds)throw Error();
   }catch{error('配对码正确，但浏览器无法保存。请检查可用空间和网站存储权限。');return}
   field.value='';dlg.close();notify('已在本机配对，正在取回报告')
  }
  const cache=localStorage.getItem(cacheKey);
  if(cache)try{currentReport=await openReport(wgDecode(cache),key)}catch{currentReport=null;localStorage.removeItem(cacheKey)}
  reportState=currentReport?'':'已配对，正在同步…';updateSlot();
  const fresh=await readLatest(token,key);
  if(localStorage.getItem(pairKey)!==creds)return;
  if(fresh&&(!currentReport||currentReport.issued<=fresh.v.issued)){
   currentReport=fresh.v;
   try{localStorage.setItem(cacheKey,wgEncode(fresh.data))}catch{reportState='报告已读取，但未能离线缓存';return}
  }
  reportState=fresh?'':currentReport?'显示缓存报告':'已配对，等待新报告'
 }catch(e){
  const msg=/^(暂时连不上|上一份报告|收到的报告|服务拒绝)/.test(e.message)?e.message:'暂时无法更新，请稍后重试';
  reportState=(currentReport?'显示缓存报告 · ':'已在本机配对 · ')+msg
 }finally{pulling=false;updateSlot()}
}
function unlink(){
 if(!window.confirm('解除本机配对并清除缓存报告？'))return;
 activeRead?.abort();
 localStorage.removeItem(pairKey);localStorage.removeItem(cacheKey);currentReport=null;reportState='';dlg.close();updateSlot()
}
function showRequestedPairing(){
 if(!relayUrl||dlg.open)return;
 const u=new URL(location.href);
 if(u.searchParams.get('pair')!=='1')return;
 u.searchParams.delete('pair');
 history.replaceState(null,'',u.pathname+u.search+u.hash);
 try{if(!localStorage.getItem(pairKey))pairScreen()}catch{notify('此浏览器无法保存配对，请检查网站存储权限')}
}

function settings(){
 modal('设置与备份',reportMenu()+'<article><strong>本机记录 · '+rows.length+' 条</strong><p>笔记、计划和打卡保存在当前浏览器或主屏幕网页中，不会自动传到其他设备。清除网站数据、移除主屏幕网页或更换手机前请导出备份。</p></article>'+
 btn('export','导出备份',ic('save',19)+'导出 JSON 备份','primary')+btn('import','从备份恢复','','soft full')+
 '<p class="muted">备份不包含导入的健康汇总。其他记录为明文，请妥善保存。恢复前可预览，相同编号不会重复导入。</p><article><strong>在 iPhone 上使用</strong><p>在 Safari 点共享，选择「添加到主屏幕」。建议先添加，再从主屏幕开始记录。等左上角显示「离线可用」再断网。</p></article>')
}
function search(){
 modal('搜索所有记录','<input id="search" type="search" placeholder="搜一句话、来源、日期或标签" aria-label="关键词"><div id="matches"></div>');
 const f=$('search');let end=40;
 function show(){
  const terms=f.value.trim().toLowerCase().split(/\s+/);
  const a=rows.filter(x=>{
   const text=[kinds[x.type],nameOf(x),x.note,x.direction,x.source,...(x.tags||[]),x.day,x.due,x.time,x.deadline,x.type==='health'?'健康 睡眠 步数 运动 心率':''].join(' ').toLowerCase();
   return terms.every(t=>text.includes(t))
  });
  $('matches').innerHTML=a.length?'<div class="stream">'+a.slice(0,end).map(tinyRow).join('')+'</div>'+(a.length>end?'<button id="matchMore" class="link full">查看更多</button>':''):empty('没找到，试试更短的词');
  if($('matchMore'))$('matchMore').onclick=()=>{end+=40;show()}
 }
 f.oninput=()=>{end=40;show()};show();f.focus()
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
 const b=e.target.closest('[data-a]');if(!b||!allow||saving)return;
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
  case 'go':if(dlg.open)dlg.close();if(arg==='notes'){shelf='all';limit=30}go(arg);break;
  case 'openGraph':dlg.close();tab='graph';graphMode='star';render();window.scrollTo(0,0);break;
  case 'finishInbox':if(record?.type==='inbox'){
   const next={...validate({type:'plan',done:true,title:record.title.slice(0,160),note:record.title.slice(160),day:iso()}),id:record.id};
   preview('完成待办',record,next)
  }break;
  case 'newMore':moreWays();break;
  case 'voice':openVoice();break;
  case 'addToday':addToday();break;
  case 'update':checkUpdate();break;
  case 'openMenu':openMenu();break;
  case 'chooseType':chooseType();break;
  case 'setMode':mode=arg;dlg.close();render();$('thought').focus();break;
  case 'more':limit+=30;render();break;
  case 'healthManual':modal('手动导入','<p>仅用于已有的快捷指令结果。若运行时卡顿，可以跳过这一步。</p>'+btn('healthImport','从剪贴板导入','','primary')+btn('healthPaste','手动粘贴','','soft full')+btn('healthGuide','导入说明','','link full'));break;
  case 'retryReport':pullReport();break;
  case 'reportSettings':pairScreen();break;
  case 'pair':pullReport($('pairCode').value.trim());break;
  case 'unpair':unlink();break;
  case 'note':noteEditor({type:arg,direction:arg==='research'&&tab==='graph'?focusDirection:''});break;
  case 'nodeNote':noteEditor({type:'research',direction:activeNode});break;
  case 'shelf':if(dlg.open)dlg.close();tab='notes';limit=30;shelf=arg;window.scrollTo(0,0);render();break;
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
 if(!saving){await reload();if(!saving)render()}pullReport()
});
(async()=>{
 try{await requestDB();await reload();render();prepareOffline();showRequestedPairing();pullReport();window.addEventListener('online',()=>{if(!document.hidden)pullReport()})}
 catch{allow=false;ui.innerHTML=empty('无法打开本机存储，请用普通 Safari 窗口打开，并检查设备可用空间。')}

})();

})();
