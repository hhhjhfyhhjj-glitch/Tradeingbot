const E=(()=>{
const TF={m5:300,m15:900,h1:3600,h4:14400};
function agg(c,sec){const out=[];for(const b of c){const t=Math.floor(b.t/sec)*sec;const l=out[out.length-1];
 if(l&&l.t===t){l.h=Math.max(l.h,b.h);l.l=Math.min(l.l,b.l);l.c=b.c}else out.push({t,o:b.o,h:b.h,l:b.l,c:b.c})}return out}
function atr(c,n=14){const a=[];let v=0;for(let i=0;i<c.length;i++){const p=i?c[i-1].c:c[i].o;
 const tr=Math.max(c[i].h-c[i].l,Math.abs(c[i].h-p),Math.abs(c[i].l-p));v=i<n?(v*i+tr)/(i+1):(v*(n-1)+tr)/n;a.push(v)}return a}
function rsi(c,n=14){let g=0,l=0;for(let i=1;i<c.length;i++){const d=c[i].c-c[i-1].c;const k=Math.min(i,n);
 g=(g*(k-1)+Math.max(d,0))/k;l=(l*(k-1)+Math.max(-d,0))/k}return l?100-100/(1+g/l):100}
function swings(c,w=3){const hi=[],lo=[];for(let i=w;i<c.length-w;i++){let H=true,L=true;
 for(let j=i-w;j<=i+w;j++){if(j===i)continue;if(c[j].h>=c[i].h)H=false;if(c[j].l<=c[i].l)L=false}
 if(H)hi.push({i,p:c[i].h,t:c[i].t});if(L)lo.push({i,p:c[i].l,t:c[i].t})}return{hi,lo}}
/* trend: which side is being broken with a candle close (lesson 3, 14) */
function trend(c){const{hi,lo}=swings(c);let ev=[],a=0,b=0,H=null,L=null;
 for(let i=0;i<c.length;i++){while(a<hi.length&&hi[a].i+3<=i)H=hi[a++].p;while(b<lo.length&&lo[b].i+3<=i)L=lo[b++].p;
  if(H!==null&&c[i].c>H){ev.push(1);H=null}if(L!==null&&c[i].c<L){ev.push(-1);L=null}}
 const r=ev.slice(-3),s=r.reduce((x,y)=>x+y,0);if(!r.length)return 0;
 if(s>=2)return 1;if(s<=-2)return-1;return 0}
/* 75% break rule (lesson 5, 7): opposite wick ignored, measured from the open */
function broke(k,z){if(z.dir>0){if(k.c>=z.bot)return false;const d=k.o-k.l;return d>0&&(Math.min(k.o,z.bot)-k.l)/d>=.75}
 if(k.c<=z.top)return false;const u=k.h-k.o;return u>0&&(k.h-Math.max(k.o,z.top))/u>=.75}
function zones(c){const A=atr(c),Z=[];
 for(let i=15;i<c.length;i++){const k=c[i],body=Math.abs(k.c-k.o);if(body<1.3*A[i-1])continue;
  const dir=k.c>k.o?1:-1,p=c[i-1];const s=(p.h-p.l)<(k.h-k.l)?p:k;
  let top=s.h,bot=s.l,wicky=false;
  if((top-bot)>2.5*Math.abs(s.c-s.o)&&(top-bot)>.8*A[i-1]){ /* long wick (lesson 16) */
   if(dir>0){top=Math.max(s.o,s.c);}else{bot=Math.min(s.o,s.c);}wicky=true}
  if(top-bot>2*A[i-1]||top<=bot)continue;
  if(Z.some(z=>z.born>i-12&&z.dir0===dir&&z.bot<=top&&z.top>=bot))continue;
  /* SRR / RSS: origin move closes through two earlier swing levels */
  const past=c.slice(Math.max(0,i-60),i),sw=swings(past,2);const lv=dir>0?sw.hi:sw.lo;
  const end=c.slice(i,i+4);const far=dir>0?Math.max(...end.map(x=>x.c)):Math.min(...end.map(x=>x.c));
  const n=lv.filter(q=>dir>0?(q.p<far&&q.p>s.c):(q.p>far&&q.p<s.c)).length;
  Z.push({dir,dir0:dir,top,bot,born:i,t:s.t,srr:n>=2,wicky,valid:false,flips:0,touches:0,in:false,left:false,respected:false,
   ext:null,m1:null,bos:false,bosL:null,ex:null,po2:false,dead:false,lastTouch:null})}
 for(const z of Z){for(let i=z.born+1;i<c.length&&!z.dead;i++){const k=c[i],a=A[i],d=z.dir;
   if(broke(k,z)){if(!z.respected){z.dead=true;break}
     z.dir=-d;z.flips++;z.touches=0;z.in=false;z.left=false;z.respected=false;z.valid=true;z.bos=false;z.bosL=null;z.po2=false;
     z.ex=z.dir>0?k.h:k.l;if(z.flips>2)z.dead=true;continue}
   const hit=z.dir>0?k.l<=z.top:k.h>=z.bot;
   const away=z.dir>0?k.c>z.top+.5*a:k.c<z.bot-.5*a;
   if(!hit)z.left=true;
   if(z.flips&&z.bosL!==null&&!z.bos&&(z.dir>0?k.c>z.bosL:k.c<z.bosL))z.bos=true;
   if(hit&&z.left&&!z.in){z.touches++;z.in=true;z.lastTouch=k.t;
     if(z.flips&&z.touches===1)z.bosL=z.ex; if(z.flips&&z.bos&&z.touches>=2)z.po2=true}
   if(z.in&&away){z.respected=true;z.in=false}
   if(z.flips&&!z.touches)z.ex=z.dir>0?Math.max(z.ex,k.h):Math.min(z.ex,k.l);
   /* valid: first move, pullback that stays outside, then second move (lesson 6) */
   if(!z.valid&&!z.touches){const x=z.dir>0?k.h:k.l,better=(q,r)=>z.dir>0?q>r:q<r;
     if(z.m1!==null&&better(x,z.m1))z.valid=true;
     else if(z.ext===null||better(x,z.ext))z.ext=x;
     else if(z.left&&Math.abs(z.ext-(z.dir>0?k.l:k.h))>.6*a)z.m1=z.ext}
 }}
 return Z.filter(z=>!z.dead)}
function type(z){const b=z.dir>0;if(z.po2)return z.flips===2?'IPO2':'PO2';
 if(z.flips)return b?'IVR (RBS)':'IVS (SBR)';if(z.srr)return b?'SRR':'RSS';return b?'VS':'VR'}
/* lesson 12 strength order */
function power(z){if(z.po2)return z.flips===2?34:38;if(z.flips)return 30;if(z.valid&&!z.touches)return 26;if(z.srr)return 16;return 20}
function liquidity(c,dir,from){const{hi,lo}=swings(c);const src=dir>0?hi:lo;const out=[];
 for(const s of src){let eaten=false;for(let j=s.i+1;j<c.length;j++){if(dir>0?c[j].h>s.p:c[j].l<s.p){eaten=true;break}}
  if(!eaten&&(dir>0?s.p>from:s.p<from))out.push(s.p)}return out.sort((a,b)=>dir*(a-b))}
function double(c,z,since){const s=swings(c.filter(x=>x.t>=since-3600),2),q=z.dir>0?s.lo:s.hi;if(q.length<2)return null;
 const[a,b]=q.slice(-2),A=atr(c).pop();return Math.abs(a.p-b.p)<.35*A&&a.p<=z.top+A*.3&&a.p>=z.bot-A*.3?{a:a.p,b:b.p}:null}

function analyze(m15,m5){
 const closed=sec=>{const a=agg(m15,sec);if(a.length&&m15.at(-1).t+900<a.at(-1).t+sec)a.pop();return a};const h1=closed(3600),h4=closed(14400);const price=(m5&&m5.length?m5:m15).at(-1).c;
 const t1=trend(h1),t4=trend(h4);const tr=api.fast===2?(t1||trend(closed(1800))):api.fast?(t1||t4):(t1===t4)?t1:(t4&&!t1)?t4:(t1&&!t4)?t1:0;
 const A15=atr(m15).at(-1),A1=atr(h1).at(-1),R=rsi(m15);
 const all=[];for(const[name,c]of(api.fast===2?[['H1',h1],['M30',closed(1800)],['M15',m15.slice(-700)]]:api.fast?[['H4',h4],['H1',h1],['M30',closed(1800)]]:[['H4',h4],['H1',h1]]))for(const z of zones(c))if(z.valid)all.push({...z,tf:name});
 const res={price,t1,t4,trend:tr,rsi:R,atr:A15,zones:all,checks:[],state:'NONE',score:0};
 const chk=(ok,txt)=>res.checks.push({ok,txt});
 chk(tr!==0,tr>0?'ترێند: بەرزبوونەوە (H4 / H1)':tr<0?'ترێند: دابەزین (H4 / H1)':'بازاڕ ساید وەی یە، یان H4 و H1 ناکۆکن');
 if(!tr){res.state='RANGE';return res}
 const cand=all.filter(z=>z.dir===tr&&z.touches<=2&&(tr>0?price>z.bot:price<z.top));
 const dist=z=>tr>0?Math.max(0,price-z.top):Math.max(0,z.bot-price);
 const recent=m15.slice(-32);
 const touched=cand.filter(z=>recent.some(k=>tr>0?k.l<=z.top:k.h>=z.bot)&&dist(z)<2.5*A1&&(z.touches>=1||z.left))
   .sort((a,b)=>power(b)-power(a)||dist(a)-dist(b));
 if(!touched.length){const next=cand.filter(z=>dist(z)>0&&z.touches<2).sort((a,b)=>dist(a)-dist(b))[0];
   chk(false,'نرخ هێشتا نەگەیشتووەتە زۆنێکی ڤالدی H1 / H4');
   if(next){res.state='WAIT_PRICE';res.zone=next;res.level=tr>0?next.top:next.bot;res.dist=dist(next);
     res.score=power(next)+Math.max(0,20-10*res.dist/A1)}
   return res}
 const z=touched[0];res.zone=z;res.score=power(z)+25;
 chk(true,'نرخ بەر زۆنی '+type(z)+' ی '+z.tf+' کەوتووە');
 chk(z.touches<=2,'بەرکەوتنی ژمارە '+Math.max(1,z.touches)+' (تا دوو جار ڕێگەپێدراوە)');
 /* confirmation on M5 / M15 after the touch */
 let first=null;for(let i=m15.length-32;i<m15.length;i++){const k=m15[i];if(k&&(tr>0?k.l<=z.top:k.h>=z.bot)){first=k.t;break}}
 const H=z.top-z.bot;let conf=null;
 for(const[name,c]of[['M5',m5],['M15',m15]]){if(!c||conf)continue;
   const found=zones(c).filter(q=>q.dir===tr&&(q.valid||q.srr)&&q.t>=first-1800&&q.touches<=2&&
     (tr>0?(q.bot<=z.top+1.5*A15+H*.5&&q.bot>=z.bot-A15):(q.top>=z.bot-1.5*A15-H*.5&&q.top<=z.top+A15)))
     .sort((a,b)=>power(b)-power(a))[0];
   if(found)conf={name:type(found)+' '+name,top:found.top,bot:found.bot,p:power(found)};
   else{const d=double(c,z,first);if(d)conf={name:(tr>0?'Double Bottom ':'Double Top ')+name,top:Math.max(d.a,d.b),bot:Math.min(d.a,d.b),p:18}}}
 if(!conf){chk(false,'کۆنفێرمەیشن لە M5 / M15 دروست نەبووە');res.state='WAIT_CONFIRM';return res}
 chk(true,'کۆنفێرمەیشن: '+conf.name);res.conf=conf;res.score+=conf.p/2;
 const buf=.25*A15;const inside=tr>0?price<=conf.top+.15*A15:price>=conf.bot-.15*A15;
 let entry=inside?price:(tr>0?conf.top:conf.bot);let sl=tr>0?conf.bot-buf:conf.top+buf;if(Math.abs(entry-sl)<A15)sl=entry-tr*A15;
 /* a LIMIT sits a little in front of the zone so a near miss still fills; SL stays where it was */
 if(!inside&&api.front){const e=entry+tr*api.front*Math.abs(entry-sl);entry=tr>0?Math.min(e,price):Math.max(e,price)}
 const risk=Math.abs(entry-sl);
 if(!risk||(tr>0?entry<=sl:entry>=sl)){res.state='WAIT_CONFIRM';return res}
 let tg=[...liquidity(m15,tr,entry),...liquidity(h1,tr,entry)];
 for(const q of all)if(q.dir===-tr){const p=tr>0?q.bot:q.top;if(tr>0?p>entry:p<entry)tg.push(p)}
 tg=tg.sort((a,b)=>tr*(a-b));const rr=p=>Math.abs(p-entry)/risk;
 const tp1=tg.find(p=>rr(p)>=1),tp2=tg.find(p=>rr(p)>=2&&p!==tp1)||tg.filter(p=>rr(p)>=1.5).pop();
 if(!tp1||!tp2){chk(false,'تاڕگێت زۆر نزیکە، قازانج بەرامبەر ڕیسک باش نییە');res.state='LOW_RR';res.score-=20;return res}
 chk(true,'قازانج بەرامبەر ڕیسک: 1 : '+rr(tp2).toFixed(1));
 const rOk=tr>0?R<70:R>30;chk(rOk,'RSI (M15) = '+R.toFixed(0)+(rOk?'':' — ئەگەری ڕیتریسمێنت'));
 Object.assign(res,{entry,sl,tp1,tp2,rr1:rr(tp1),rr2:rr(tp2),dir:tr,state:inside?'NOW':'LIMIT'});
 res.score+=(inside?15:8)+Math.min(8,rr(tp2)*2)-(rOk?0:10);return res}

function backtest(m15,onDone){const tr=[];let i=1600,busy=0;
 for(;i<m15.length-1;i+=4){if(i<busy)continue;const r=analyze(m15.slice(Math.max(0,i-2500),i),null);
  if(r.state!=='NOW'&&r.state!=='LIMIT')continue;let filled=r.state==='NOW',j=i,out=null;
  for(;j<m15.length;j++){const k=m15[j];
   if(!filled){if(j-i>16)break;if(r.dir>0?k.l<=r.entry:k.h>=r.entry)filled=true;else continue}
   if(r.dir>0?k.l<=r.sl:k.h>=r.sl){out=-1;break}
   if(r.dir>0?k.h>=r.tp1:k.l<=r.tp1){out=r.rr1;break}}
  if(out!==null){tr.push({t:m15[i].t,dir:r.dir,R:out,risk:Math.abs(r.entry-r.sl),type:type(r.zone)});busy=j+4}else busy=i+16}
 return tr}
const api={agg,atr,rsi,trend,zones,analyze,backtest,type,liquidity,fast:false,front:0};return api})();
if(typeof module!=='undefined')module.exports=E;

/* ---------- Telegram bot ---------- */
const fs=require('fs');
const PAIRS=['XAU/USD','EUR/USD','GBP/USD','USD/JPY','GBP/JPY']; // جووتەکان لێرە بگۆڕە
E.front=.25; // پێشخستنی Limit: 0 هیچ · .15 کەم · .25 مامناوەند · .4 زۆر
E.fast=0; // 0 توند · 1 زیاتر · 2 سکاڵپ
const {TG_TOKEN,API_KEY,MANUAL}=process.env;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tg=async(m,body)=>{const j=await(await fetch(`https://api.telegram.org/bot${TG_TOKEN}/${m}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body||{})})).json();if(!j.ok)throw new Error('Telegram: '+j.description);return j.result};
async function candles(s){const j=await(await fetch(`https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(s)}&interval=15min&outputsize=5000&timezone=UTC&apikey=${API_KEY}`)).json();
 if(!j.values)throw new Error(j.message||'no data');
 return j.values.reverse().map(v=>({t:Date.parse(v.datetime.replace(' ','T')+'Z')/1000,o:+v.open,h:+v.high,l:+v.low,c:+v.close})).filter(k=>k.t+900<=Date.now()/1000)}
(async()=>{
 if(!TG_TOKEN||!API_KEY)throw new Error('TG_TOKEN یان API_KEY لە Secrets دانەنراوە');
 let st={};try{st=JSON.parse(fs.readFileSync('state.json'))}catch(e){}
 if(!st.chat){const u=(await tg('getUpdates')).reverse().find(x=>x.message&&x.message.chat.type==='private');
  if(!u)throw new Error('سەرەتا لە تێلێگرام نامەیەک بۆ بۆتەکەت بنێرە، پاشان دووبارە Run بکە');st.chat=u.message.chat.id;fs.writeFileSync('state.json',JSON.stringify(st))}
 const send=text=>tg('sendMessage',{chat_id:st.chat,text,parse_mode:'HTML'});
 const save=()=>fs.writeFileSync('state.json',JSON.stringify(st));
 const f=p=>p.toFixed(p>500?2:p>20?3:5),head=T=>`<b>${T.s}</b> · ${T.dir>0?'🟢 BUY':'🔴 SELL'}`;
 const levels=T=>`📍 داخڵبوون: <code>${f(T.entry)}</code>\n🛑 Stop Loss: <code>${f(T.sl)}</code>\n🎯 Profit 1: <code>${f(T.tp1)}</code>\n🏆 Profit 2: <code>${f(T.tp2)}</code>`;
 const say=(T,title,note,all)=>send(`${title}\n━━━━━━━━━━━━\n${head(T)}\n\n${all?levels(T):`📍 داخڵبوون: <code>${f(T.entry)}</code>`}${note?'\n\n'+note:''}`);
 /* walk the candles that opened after the last check and report what happened */
 async function follow(T,c){
  for(const k of c){if(!['wait','in','tp1'].includes(T.st))break;if(k.t<T.seen)continue;
   const up=T.dir>0,hit=p=>up?k.h>=p:k.l<=p,back=p=>up?k.l<=p:k.h>=p,was=T.st;
   if(T.st==='wait'){if(back(T.entry))T.st=back(T.sl)?'sl':'in';else if(hit(T.tp1))T.st='missed';else if(k.t-T.at/1000>14400)T.st='exp'}
   else if(T.st==='in'){if(back(T.sl))T.st='sl';else if(hit(T.tp2))T.st='tp2';else if(hit(T.tp1))T.st='tp1'}
   else{if(hit(T.tp2))T.st='tp2';else if(back(T.entry))T.st='be'}
   if(was!==T.st){const m={in:['🚀 <b>کاتی داخڵبوونە!</b>','نرخ گەیشتە شوێنی داخڵبوون.'],tp1:['🎯 <b>Profit 1 گیرا</b>','SL بهێنە سەر نرخی داخڵبوون.'],tp2:['🏆 <b>Profit 2 گیرا</b>',''],sl:['🛑 <b>Stop Loss لێدرا</b>',''],be:['🤝 <b>لە داخڵبوون داخرا (بێ زەرەر)</b>',''],missed:['💨 <b>هەلەکە لەدەستچوو</b>','ئەگەر Limit ـت داناوە بیسڕەوە.'],exp:['⌛ <b>سیگناڵ بەسەرچوو</b>','ئەگەر Limit ـت داناوە بیسڕەوە.']}[T.st];await say(T,...m)}
   T.seen=k.t+1}
  if(!['wait','in','tp1'].includes(T.st))return;
  const p=c[c.length-1].c,R=Math.abs(T.entry-T.sl);
  if(T.st==='wait'){if(!T.near&&Math.abs(p-T.entry)<=R){await say(T,'👀 <b>نرخ نزیک بووەوە لە داخڵبوون</b>','ئامادەبە.');T.near=1}}
  else if(!T.ntp){const to=T.st==='tp1'?T.tp2:T.tp1;if((p-T.entry)/(to-T.entry)>=.8){await say(T,'🎯 <b>نزیکە لە Target</b>','');T.ntp=1}}
 }
 if(MANUAL==='true')await send('✅ <b>Gold Robot KRD</b> کار دەکات');
 let failed=0;
 for(const s of PAIRS){try{
   const c=await candles(s);if(!c.length||Date.now()/1000-c[c.length-1].t>3600){console.log(s,'market closed / stale');continue}
   const old=st[s],T=old&&old.T;
   if(T){await follow(T,c);save()}
   const r=E.analyze(c,null);console.log(s,r.state);
   if(r.state!=='NOW'&&r.state!=='LIMIT')continue;
   if(T&&['wait','in','tp1'].includes(T.st)&&Date.now()-old.at<72*3600e3)continue;
   if(old&&old.dir===r.dir&&Date.now()-old.at<4*3600e3)continue;
   const n={s,dir:r.dir,entry:r.entry,sl:r.sl,tp1:r.tp1,tp2:r.tp2,at:Date.now(),seen:c[c.length-1].t+900,st:r.state==='NOW'?'in':'wait'};
   await say(n,r.state==='NOW'?'🚀 <b>کاتی داخڵبوونە!</b>':'✨ <b>هەلێکی نوێ — Limit دابنێ</b>',`📊 1:${r.rr1.toFixed(1)} / 1:${r.rr2.toFixed(1)} · پلەی گونجان ${Math.min(99,Math.round(r.score))}\n⚠️ نرخی بڕۆکەرەکەت بپشکنە. ئامۆژگاری دارایی نییە.`,true);
   st[s]={dir:r.dir,at:Date.now(),T:n};save()
  }catch(e){failed++;console.log(s,e.message)}
  await sleep(PAIRS.length>8?8000:500)}
 if(failed===PAIRS.length)process.exit(1);
})().catch(e=>{console.error(e.message);process.exit(1)});
