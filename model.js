'use strict';
const kinds={inbox:'待安排',memo:'随记',research:'科研笔记',task:'学习任务',topic:'兴趣方向',edge:'科研连线',water:'饮水',sleep:'睡眠',plan:'生活计划'};
const pad=n=>String(n).padStart(2,'0');
function iso(d=new Date()){return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')}
const dayOf=s=>new Date(s.slice(0,10)+'T12:00:00'), shift=(d,n)=>{let x=dayOf(d);x.setDate(x.getDate()+n);return iso(x)};
const validDay=s=>typeof s==='string'&&/^[12]\d{3}-\d\d-\d\d$/.test(s)&&iso(dayOf(s))===s;
const monday=d=>shift(d,-((dayOf(d).getDay()+6)%7));
function readDay(s,today){
 let m=s.match(/(上|下下|下|这|本)?(?:周|星期)([一二三四五六日天])/);
 if(m){
   let d=shift(monday(today),({上:-7,下:7,下下:14}[m[1]]||0)+'一二三四五六日'.indexOf(m[2].replace('天','日')));
   return !m[1]&&d<today?shift(d,7):d
 }
 m=s.match(/(?:(\d{4})[年/-])?(\d{1,2})[月/-](\d{1,2})(?!\d)/);
 if(m){
   let d=(m[1]||today.slice(0,4))+'-'+pad(m[2])+'-'+pad(m[3]);
   if(!m[1]&&d<today)d=(+today.slice(0,4)+1)+d.slice(4);
   if(!validDay(d))throw Error('日期无效，请核对月份和日期');
   return d
 }
 m=s.match(/大后天|后天|明[天早晚]|昨[天晚日]|前天|今[天晚早日]/);
 return !m?'':shift(today,{大:3,后:2,明:1,昨:-1,前:-2,今:0}[m[0][0]])
}
function clock(s){
 const m=s.match(/(上午|下午|晚上|今晚|明晚|昨晚|早上|中午|凌晨|晚)?\s*(\d{1,2}|十[一二]?|[一二两三四五六七八九])(?:[:：](\d{1,2})|点(半|\d{1,2})?)/);
 if(!m)return '';
 let h=Number(m[2])||({两:2,十:10,十一:11,十二:12}[m[2]]??'零一二三四五六七八九'.indexOf(m[2]));
 if(m[2]==='00'||m[2]==='0')h=0;
 const min=m[4]==='半'?30:+(m[3]||m[4]||0);
 if(h<0||h>23||min>59)throw Error('请用 00:00 至 23:59 表示时间');
 if(h<12&&(/晚|下午/.test(m[1])||m[1]==='中午'&&h<6))h+=12;
 if(h===12&&m[1]==='凌晨')h=0;
 return pad(h)+':'+pad(min)
}
const isDue=s=>/ddl|截止|上交|提交|交作业|交论文|交报告|到期|前交|交$|交.*作业/i.test(s);
function parse(text,today=iso()){
 let s=text.trim().replace(/^(?:帮我)?(?:记住|记下|记录一下|记一下|记录|添加)[ ：:]*/,'');
 if(!s)throw Error('先写一句你想记住的事');
 let type=/^科研|→|->|兴趣|研究方向|感兴趣|想研究|课题/.test(s)?'topic':/^生活|喝水|喝了|饮水|睡眠|睡了|跑步|吃饭|运动|散步|起床|睡觉/.test(s)?'plan':'task';
 if(/^学习/.test(s))type='task';
 const x={type,title:s.replace(/^(学习|科研|生活)[ ：:]+/,'').trim(),day:today};
 if(type==='topic'){
   let pair=x.title.split(/\s*(?:→|->|关联到|连到|连接到)\s*/);
   if(pair.length===2)return {...x,type:'edge',title:pair[0],to:pair[1]};
   x.title=x.title.replace(/^我对|感兴趣$|^我想研究|^兴趣[:： ]*/g,'').trim();
   return x
 }
 const plan=/明天|明晚|后天|目标|打算|每天|计划|准备|想喝|还没|没喝|没睡|要喝|应该|希望|提醒|还差|至少/.test(s);
 if(type==='plan'&&!plan){
   const d=readDay(s,today)||today;
   const w=s.match(/(\d+(?:\.\d+)?)\s*(毫升|ml|升|l)/i),h=s.match(/(\d+(?:\.\d+)?)\s*(?:个)?(半)?小时(半|\d{1,2}分)?/);
   if(d<=today&&w&&/喝|饮水/.test(s))return {type:'water',day:d,amount:Math.round(+w[1]*(/^(l|升)$/i.test(w[2])?1000:1))};
   if(d<=today&&h&&s.includes('睡'))return {type:'sleep',day:d,amount:Math.round(+h[1]*60)+(h[2]||h[3]==='半'?30:parseInt(h[3])||0)};
 }
 let previous='',scheduled=false;
 for(const chunk of s.split(/[,，。；;]|(?=然后|并在)/)){
   const d=readDay(chunk,today),t=clock(chunk);
   if(!d&&!t)continue;
   previous=d||previous||today;
   if(isDue(chunk)&&type==='task'){x.due=previous;x.deadline=t}
   else{x.day=previous;x.time=t;scheduled=true}
 }
 if(x.due&&!scheduled)x.day=x.due;
 return x
}
function validate(x){
 if(!x||typeof x!=='object'||!Object.keys(kinds).includes(x.type)||!validDay(x.day))throw Error('请检查类型和日期');
 let z={type:x.type,day:x.day};
 function str(k,n,needed=false){
   const v=x[k]??'';if(typeof v!=='string'||v.length>n||needed&&!v.trim())throw Error('请填写完整内容，并检查长度');
   if(v.trim())z[k]=v.trim()
 }
 if(x.type==='inbox'){
   str('title',600,true);
   if(typeof x.updated!=='string'||!Number.isFinite(Date.parse(x.updated)))throw Error('请检查记录时间');
   z.updated=new Date(x.updated).toISOString();return z
 }
 if(['memo','research'].includes(x.type)){
   str('title',160,true);
   if(typeof x.note!=='string'||x.note.length>50000)throw Error('正文最多 5 万字符。');
   z.note=x.note;
   str('source',500);
   if(x.type==='research')str('direction',60);
   if(!Array.isArray(x.tags)||x.tags.length>12||x.tags.some(t=>typeof t!=='string'||t.length>30))throw Error('最多 12 个标签，每个不超过 30 字。');
   if(typeof x.updated!=='string'||!Number.isFinite(Date.parse(x.updated)))throw Error('修改时间格式不正确。');
   z.updated=new Date(x.updated).toISOString();
   z.tags=x.tags;z.pinned=x.pinned===true;
   return z
 }
 if(['water','sleep'].includes(x.type)){
   if(!Number.isInteger(x.amount)||x.amount<1||x.amount>(x.type==='sleep'?1440:10000))throw Error('请检查饮水量或睡眠时长');
   if(x.day>iso())throw Error('打卡日期不能晚于今天，未来安排请用生活计划');
   z.amount=x.amount
 }else{
   str('title',x.type==='edge'||x.type==='topic'?60:160,true);
   if(x.type==='edge'){str('to',60,true);if(z.to===z.title)throw Error('请选择两个不同方向')}
   if(['task','plan'].includes(x.type)){
     if(x.type==='task'&&x.due){if(!validDay(x.due))throw Error('请检查截止日期');z.due=x.due}
     if(x.deadline&&!z.due)throw Error('请补上截止日期');
     for(const k of ['time','deadline'])if(x[k]){
       if(typeof x[k]!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(x[k]))throw Error('请检查时刻');z[k]=x[k]
     }
     z.done=!!x.done;
     if(z.due&&z.day+(z.time||'00:00')>z.due+(z.deadline||'23:59'))throw Error('计划时间晚于截止时间，请调整')
   }
 }
 str('note',600);
 return z
}
const amount=(a,type,d)=>a.filter(x=>x.type===type&&x.day===d).reduce((n,x)=>n+x.amount,0);
const minutes=n=>Math.floor(n/60)+' 小时'+(n%60?' '+(n%60)+' 分钟':'');
const nameOf=x=>x.type==='sleep'?'睡眠 '+minutes(x.amount):x.type==='water'?'饮水 '+x.amount+' ml':x.title+(x.to?' → '+x.to:'');
const dueSort=(a,b)=>((a.due||'9999')+(a.deadline||'23:59')).localeCompare((b.due||'9999')+(b.deadline||'23:59'));
function todayItems(rows,d){
 return rows.filter(x=>['task','plan'].includes(x.type)&&(x.day===d||x.due===d)).sort((a,b)=>+a.done-+b.done||(a.time||a.deadline||'99').localeCompare(b.time||b.deadline||'99'))
}
function recall(q,rows,today=iso()){
 let s=q.trim(),d=readDay(s,today)||today;
 if(!/^(查|搜索|查看|我有|我对什么)|[?？吗呢]$|多少水|睡了多久|有哪些|什么时候|什么安排/.test(s))return null;
 let list=rows;
 const term=s.replace(/^(搜索|查一下|查看|查)\s*/,'').replace(/[？?]/g,'');
 if(/^搜索/.test(s))list=rows.filter(x=>(nameOf(x)+' '+(x.note||'')).toLowerCase().includes(term.toLowerCase()));
 else if(/喝|饮水/.test(s))return d+' · 已记录 '+amount(rows,'water',d)+' ml';
 else if(/睡/.test(s)){let n=amount(rows,'sleep',d);return d+' · '+(n?minutes(n):'还没有睡眠记录')}
 else if(/研究|科研|兴趣/.test(s))list=rows.filter(x=>['topic','edge','research'].includes(x.type));
 else if(/作业|ddl|任务|学习|截止/i.test(s))list=rows.filter(x=>x.type==='task'&&!x.done).sort(dueSort);
 else if(/安排|今天|明天|计划/.test(s))list=todayItems(rows,d);
 else if(term)list=rows.filter(x=>nameOf(x).includes(term));
 return list.length?list.slice(0,12).map(x=>nameOf(x)+(x.due?' · 截止 '+x.due+' '+(x.deadline||''):' · '+x.day)).join('\n'):'没有找到相关记录。'
}
function importRows(raw,rows){
 const data=JSON.parse(raw);
 if(data?.format!=='weiguang.mobile.1'||!Array.isArray(data.rows)||data.rows.length>20000)throw Error('请选择微光导出的 JSON 备份');
 const seen=new Set(rows.map(x=>x.id)),out=[];
 for(const x of data.rows){
   const clean=validate(x);
   if(typeof x.id!=='string'||!/^[-a-z0-9]{8,64}$/i.test(x.id))throw Error('备份中的编号有误');
   if(seen.has(x.id))continue;
   seen.add(x.id);out.push({...clean,id:x.id})
 }
 return out
}

