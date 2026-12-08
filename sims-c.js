/* Simulations for chapters 10–11 */

/* ---------- 10a. Unix pipeline ---------- */
SIMS.unix=el=>{
 const L=U.life(),paths=["/","/pricing","/docs/start","/blog/logs","/","/docs/start","/login","/","/pricing","/docs/api","/","/blog/logs","/docs/start","/","/careers","/pricing","/","/docs/api"];
 const lines=paths.map((p,i)=>`10.0.${i%7}.${20+i} - - [09/Dec/2026:10:${String(10+i).padStart(2,"0")}:0${i%9} +0530] "GET ${p} HTTP/1.1" ${i%9==4?404:i%11==7?500:200} ${800+i*37}`);
 const ui=U.frame(el,{title:"A log analysis pipeline, stage by stage",hint:"Each program reads the previous one's output. Edit the field or the count and run again.",
 body:`<pre class="box mono" id=cmd style="margin:0 0 10px;font-size:13.5px;white-space:pre-wrap"></pre><div class=grid2 style="margin-bottom:10px"><label class=f>awk field to extract ($7 = URL, $9 = status, $1 = IP)<input type=number id=f value=7 min=1 max=11></label><label class=f>head -n<input type=number id=n value=5 min=1 max=10></label></div><div id=stg style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px"></div>`,
 ctl:`<button class="btn pri" id=go>Run pipeline</button>`});
 const stages=f=>{const n=+ui.q("#n").value||5;const a=lines,b=a.map(l=>l.split(/\s+/)[f-1]||""),c=[...b].sort(),cnt=[];c.forEach(x=>{const l=cnt[cnt.length-1];if(l&&l[1]==x)l[0]++;else cnt.push([1,x])});
  const d=cnt.map(([k,x])=>`${String(k).padStart(4," ")} ${x}`),e=[...cnt].sort((p,q)=>q[0]-p[0]).map(([k,x])=>`${String(k).padStart(4," ")} ${x}`),g=e.slice(0,n);
  return[["cat access.log",a],[`awk '{print $${f}}'`,b],["sort",c],["uniq -c",d],["sort -r -n",e],[`head -n ${n}`,g]]};
 let busy=false;async function run(){if(busy)return;busy=true;const f=+ui.q("#f").value||7,S=stages(f);ui.q("#cmd").textContent=S.map(s=>s[0]).join(" | ");ui.q("#stg").innerHTML="";
  for(const[name,out]of S){const d=document.createElement("div");d.className="box";d.innerHTML=`<h5 class=mono>${U.esc(name)}</h5><div class=mono style="font-size:11.5px;line-height:1.55;white-space:pre;overflow:hidden">${out.slice(0,9).map((l,i)=>`<div style="animation:pop .3s ${i*.04}s both">${U.esc(name.startsWith("cat")?l.slice(0,26)+"…":l)}</div>`).join("")}${out.length>9?`<div style="color:var(--mute)">… ${out.length-9} more</div>`:""}</div>`;ui.q("#stg").appendChild(d);await L.wait(450)}
  ui.log(`Done: ${S[5][1].length} result lines. Input file was never modified, so you can rerun freely.`,"ok");busy=false}
 ui.q("#go").onclick=run;run();return()=>L.stop();
};

/* ---------- 10b. MapReduce word count ---------- */
SIMS.mapreduce=el=>{
 const L=U.life(),R=2;
 const ui=U.frame(el,{title:"MapReduce word count",hint:"Three mappers, two reducers. Chips physically move through map, shuffle, sort and reduce.",
 body:`<textarea id=tx rows=3 aria-label="input text">streams are logs
logs are tables
tables are streams</textarea>
 <h5 style="margin:12px 0 6px;font-size:13px;color:var(--mute)">Map tasks (one per input line)</h5><div class=grid3 id=mp></div>
 <h5 style="margin:12px 0 6px;font-size:13px;color:var(--mute)">Reducers (partition = hash(word) mod 2, sorted by key)</h5><div class=grid2 id=rd></div>
 <h5 style="margin:12px 0 6px;font-size:13px;color:var(--mute)">Output files</h5><div class=grid2 id=op></div>`,
 ctl:`<button class="btn pri" id=go>Run job</button><span id=ph style="font-weight:700"></span>`});
 const box=()=>`<div class=box style="min-height:70px"><div class=lane></div></div>`;
 function flip(chip,target){const a=chip.getBoundingClientRect();target.appendChild(chip);const b=chip.getBoundingClientRect();chip.style.transition="none";chip.style.transform=`translate(${a.left-b.left}px,${a.top-b.top}px)`;chip.getBoundingClientRect();chip.style.transition="transform .7s cubic-bezier(.4,1.2,.5,1)";chip.style.transform=""}
 let busy=false;
 ui.q("#go").onclick=async()=>{if(busy)return;busy=true;ui.clear();const ls=ui.q("#tx").value.split("\n").map(s=>s.trim()).filter(Boolean).slice(0,3);
  ui.q("#mp").innerHTML=ls.map(()=>box()).join("");ui.q("#rd").innerHTML=box().repeat(R);ui.q("#op").innerHTML=box().repeat(R);
  const mps=ui.qa("#mp .lane"),rds=ui.qa("#rd .lane"),ops=ui.qa("#op .lane"),ph=t=>ui.q("#ph").textContent=t;
  ph("1 · Map");ls.forEach((l,i)=>mps[i].insertAdjacentHTML("beforebegin",`<div class=mono style="font-size:12px;color:var(--mute);margin-bottom:6px">"${U.esc(l)}"</div>`));
  const chips=[];for(let i=0;i<ls.length;i++){for(const w of ls[i].toLowerCase().split(/\W+/).filter(Boolean)){const c=document.createElement("span");c.className="chip new";c.dataset.w=w;c.textContent=`(${w}, 1)`;mps[i].appendChild(c);chips.push(c);await L.wait(110)}}
  ui.log(`Mappers emitted ${chips.length} key-value pairs.`);await L.wait(600);
  ph("2 · Shuffle");for(const c of chips){c.classList.remove("new");const r=U.hash(c.dataset.w)%R;c.classList.toggle("c",r==1);flip(c,rds[r]);await L.wait(90)}
  await L.wait(800);ph("3 · Sort");rds.forEach(rl=>[...rl.children].sort((a,b)=>a.dataset.w<b.dataset.w?-1:1).forEach(c=>flip(c,rl)));ui.log("Each reducer's input is sorted, so equal keys are adjacent.");
  await L.wait(1000);ph("4 · Reduce");
  for(let r=0;r<R;r++){const g={};[...rds[r].children].forEach(c=>g[c.dataset.w]=(g[c.dataset.w]||0)+1);for(const[w,n]of Object.entries(g)){const o=document.createElement("span");o.className="chip g new";o.textContent=`${w}: ${n}`;ops[r].appendChild(o);await L.wait(150)}}
  ph("Done");ui.log("Each reducer wrote its own output file. Rerunning gives the same result: inputs are immutable.","ok");busy=false};
 return()=>L.stop();
};

/* ---------- 11a. Partitioned log + consumer group ---------- */
SIMS.log=el=>{
 const L=U.life(),P=3,users=["ana","bo","cy","dee","eli","fay"],UC={ana:"var(--teal)",bo:"var(--claret)",cy:"var(--gold)",dee:"#4f7fc9",eli:"#6f8f2a",fay:"#b35c1e"};
 let parts,cons,dup,done,seq;
 const ui=U.frame(el,{title:"Log-based broker: partitions, offsets, consumer groups",hint:"Colour = message key. Same key → same partition → ordered. Dark ring = consumer's position; ▲ = committed offset.",
 body:`<div id=pt style="display:grid;gap:10px"></div><div class=stat id=st></div>`,
 ctl:`<button class="btn pri" id=pr>Produce 6 events</button><button class="btn" id=ad>Add consumer</button><button class="btn warn" id=cr>Crash a consumer</button><button class="btn" id=rp>New group: replay from 0</button>`});
 function reset(){parts=[...Array(P)].map(()=>({m:[],off:0,com:0,hi:0}));cons=[{id:1,alive:true},{id:2,alive:true}];dup=0;done=0;seq=0}
 const owner=p=>{const a=cons.filter(c=>c.alive);return a.length?a[p%a.length]:null};
 function render(){ui.q("#pt").innerHTML=parts.map((p,i)=>{const o=owner(i);return`<div class=box><h5>partition ${i} · consumer ${o?"C"+o.id:"none"} · next offset ${p.off} · committed ${p.com}</h5><div class=lane style="gap:3px">${p.m.map((m,j)=>`<span style="position:relative;display:inline-grid;place-items:center;width:34px;height:34px;border-radius:7px;font:700 11px var(--mono);color:#fff;background:${UC[m.k]};opacity:${j<p.off?1:.45};${j==p.off?"outline:3px solid var(--ink);outline-offset:1px":""};${m.n?"animation:drop .45s cubic-bezier(.3,1.5,.6,1)":""}" title="key ${m.k}, offset ${j}">${j}${j==p.com&&p.com>0?`<b style="position:absolute;bottom:-14px;font-size:10px;color:var(--ink)">▲</b>`:""}</span>`).join("")}${p.com==p.m.length&&p.com?`<b style="font-size:10px">▲</b>`:""}</div></div>`}).join("");
  parts.forEach(p=>p.m.forEach(m=>m.n=false));
  ui.q("#st").innerHTML=`<div><small>Consumers alive</small><strong>${cons.filter(c=>c.alive).map(c=>"C"+c.id).join(", ")||"none"}</strong></div><div><small>Processed</small><strong>${done}</strong></div><div><small>Processed twice</small><strong class="${dup?"badc":""}">${dup}</strong></div>`}
 ui.q("#pr").onclick=()=>{for(let i=0;i<6;i++){const k=users[Math.floor(Math.random()*users.length)],p=U.hash(k)%P;parts[p].m.push({k,n:true,s:seq++})}ui.log("Produced 6 events; each key hashed to its partition.");render()};
 ui.q("#ad").onclick=()=>{cons.push({id:cons.length+1,alive:true});const a=cons.filter(c=>c.alive).length;ui.log(a>P?`${a} consumers but only ${P} partitions: one sits idle.`:"Rebalance: partitions redistributed across the group.");render()};
 ui.q("#cr").onclick=()=>{const c=cons.find(c=>c.alive);if(!c)return;const mine=parts.map((_,i)=>i).filter(i=>owner(i)==c);c.alive=false;
  mine.forEach(i=>{const p=parts[i];if(p.off>p.com)ui.log(`C${c.id} crashed. Partition ${i} rewinds to committed offset ${p.com}: messages ${p.com}–${p.off-1} will be processed again.`,"bad");p.off=p.com});if(!mine.length)ui.log(`C${c.id} crashed (it owned no partitions).`);render()};
 ui.q("#rp").onclick=()=>{parts.forEach(p=>{p.off=0;p.com=0;p.hi=0});ui.log("A new consumer group starts at offset 0 and replays the whole log. Nothing was deleted.","ok");render()};
 L.loop((()=>{let acc=0;return dt=>{acc+=dt;if(acc<650)return;acc=0;let ch=false;parts.forEach((p,i)=>{if(!owner(i)||p.off>=p.m.length)return;if(p.off<p.hi)dup++;p.off++;p.hi=Math.max(p.hi,p.off);done++;ch=true;if(p.off-p.com>=3)p.com=p.off});if(ch)render()}})());
 reset();for(let i=0;i<9;i++){const k=users[i%users.length];parts[U.hash(k)%P].m.push({k,n:true,s:seq++})}render();return()=>L.stop();
};

/* ---------- 11b. Dual writes vs CDC ---------- */
SIMS.cdc=el=>{
 const L=U.life();let mode="dual",busy=false;
 const ui=U.frame(el,{title:"Keeping a search index in sync",hint:"Two clients update the same record at nearly the same time.",
 body:`<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn on" id=md>Dual writes</button><button class="btn" id=mc>Change data capture</button></div><svg viewBox="0 0 560 290" style="width:100%;display:block;margin-top:8px" id=sv></svg>`,
 ctl:`<button class="btn pri" id=go>Run the race</button>`});
 const sv=ui.q("#sv"),C1=[110,40],C2=[450,40],DB=[130,230],IX=[430,230],LG=[280,230];
 function draw(db="–",ix="–",lg=[]){const cdc=mode=="cdc",node=([x,y],t,v,f="var(--bg)")=>`<rect x="${x-70}" y="${y-30}" width="140" height="60" rx="10" fill="${f}" stroke="var(--ink)" stroke-width="1.5"/><text x="${x}" y="${y-8}" text-anchor="middle" font-size="12.5" font-weight="800">${t}</text><text x="${x}" y="${y+16}" text-anchor="middle" font-size="16" font-weight="800" class=mono>${v}</text>`;
  let s=node(C1,"client 1","sets A","var(--paper2)")+node(C2,"client 2","sets B","var(--paper2)")+node(DB,"database","name = "+db)+node(IX,"search index","name = "+ix);
  if(cdc)s+=`<rect x="${LG[0]-55}" y="${LG[1]-22}" width="110" height="44" rx="8" fill="var(--gold-s)" stroke="var(--ink)"/><text x="${LG[0]}" y="${LG[1]-4}" text-anchor="middle" font-size="11.5" font-weight="700">change log</text><text x="${LG[0]}" y="${LG[1]+13}" text-anchor="middle" font-size="12" class=mono>[${lg.join(",")}]</text>`;
  sv.innerHTML=s}
 const f=(a,b,ms,o)=>U.fly(sv,L,a[0],a[1]+30,b[0],b[1]-30,ms,o);
 ui.q("#go").onclick=async()=>{if(busy)return;busy=true;ui.clear();let db="–",ix="–",lg=[];draw();
  if(mode=="dual"){ui.log("Each client writes to the database AND to the index itself.");
   const a=f(C1,DB,500,{label:"A",fill:"var(--teal)"}).then(()=>{db="A";draw(db,ix)}),b=L.wait(250).then(()=>f(C2,DB,500,{label:"B",fill:"var(--claret)"})).then(()=>{db="B";draw(db,ix)}),
   c=L.wait(250).then(()=>f(C2,IX,450,{label:"B",fill:"var(--claret)"})).then(()=>{ix="B";draw(db,ix)}),d=L.wait(400).then(()=>f(C1,IX,1300,{label:"A",fill:"var(--teal)"})).then(()=>{ix="A";draw(db,ix)});
   await Promise.all([a,b,c,d]);ui.log("Database says B, index says A — permanently inconsistent, and no error was raised.","bad")}
  else{ui.log("Clients write only to the database. Its change log feeds the index in commit order.");
   await f(C1,DB,500,{label:"A",fill:"var(--teal)"});db="A";lg.push("A");draw(db,ix,lg);await f(C2,DB,500,{label:"B",fill:"var(--claret)"});db="B";lg.push("B");draw(db,ix,lg);
   for(const v of[...lg]){await U.fly(sv,L,LG[0]+55,LG[1],IX[0]-70,IX[1],500,{label:v,fill:v=="A"?"var(--teal)":"var(--claret)"});ix=v;draw(db,ix,lg)}
   ui.log("Index applied the changes in the same order as the database: both end at B.","ok")}busy=false};
 const set=m=>{mode=m;ui.q("#md").classList.toggle("on",m=="dual");ui.q("#mc").classList.toggle("on",m=="cdc");draw()};ui.q("#md").onclick=()=>set("dual");ui.q("#mc").onclick=()=>set("cdc");
 draw();return()=>L.stop();
};

/* ---------- 11c. Windows & event time ---------- */
SIMS.windows=el=>{
 const L=U.life(),T=60;let evs,clock=0,running=false,type="tumbling";
 const ui=U.frame(el,{title:"Windowing by event time, with late events",hint:"Events drop onto the timeline at their event time, but arrive in processing-time order. Windows close when the watermark passes them.",
 body:`<div style="display:flex;gap:6px;flex-wrap:wrap" id=ty>${["tumbling","hopping","sliding","session"].map(t=>`<button class=btn data-t=${t}>${t[0].toUpperCase()+t.slice(1)}</button>`).join("")}</div>
 <div class=grid2 style="margin-top:8px"><label class=f>Window size <output id=wo></output><input type=range id=w min=6 max=20 value=10></label><label class=f>Watermark lag (allowed lateness) <output id=lo></output><input type=range id=lg min=0 max=20 value=4></label></div>
 <div class=fig style="min-height:250px;margin-top:8px"><svg id=sv></svg></div><div class=stat id=st></div>`,
 ctl:`<button class="btn pri" id=go>Play stream</button>`});
 const sv=ui.q("#sv");
 function gen(){evs=[...Array(26)].map(()=>{const e=Math.random()*T,late=Math.random()<.15;return{e,p:e+(late?12+Math.random()*16:Math.random()*2.5),late}})}
 const W=()=>+ui.q("#w").value,LAG=()=>+ui.q("#lg").value,wm=()=>clock-LAG();
 function wins(arr){const w=W(),out=[];if(type=="tumbling")for(let s=0;s<T;s+=w)out.push([s,Math.min(T,s+w),0]);
  else if(type=="hopping")for(let s=-w/2;s<T;s+=w/2)out.push([Math.max(0,s),Math.min(T,s+w),out.length%2]);
  else if(type=="sliding"){const last=[...arr].sort((a,b)=>b.p-a.p)[0];if(last)out.push([Math.max(0,last.e-w),last.e,0])}
  else{const ts=arr.map(x=>x.e).sort((a,b)=>a-b);let st=null,pv=null;ts.forEach(t=>{if(st==null){st=t;pv=t}else if(t-pv>W()/2){out.push([st,pv+.5,0]);st=t}pv=t});if(st!=null)out.push([st,pv+.5,0])}return out}
 function draw(){const Wd=sv.clientWidth||600,H=sv.clientHeight||250,pad=20,X=t=>pad+t/T*(Wd-2*pad),base=H-50;ui.q("#wo").textContent=W()+" s";ui.q("#lo").textContent=LAG()+" s";
  const arr=evs.filter(x=>x.p<=clock),ws=wins(arr);let s="",dropped=0;
  ws.forEach(([a,b,row])=>{const closed=wm()>=b&&type!="sliding",y=40+row*34,n=arr.filter(x=>x.e>=a&&x.e<b&&(!closed||x.p<=b+LAG())).length;
   s+=`<rect x="${X(a)+1}" y="${y}" width="${Math.max(2,X(b)-X(a)-2)}" height="${base-y}" rx="6" fill="${closed?"var(--ink)":"var(--teal)"}" opacity="${closed?.1:.16}" stroke="${closed?"var(--ink)":"var(--teal)"}" stroke-opacity=".5"/>`;
   if(X(b)-X(a)>22)s+=`<text x="${(X(a)+X(b))/2}" y="${y+16}" text-anchor="middle" font-size="12" font-weight="800" style="fill:${closed?"var(--ink)":"var(--teal)"}">${n}${closed?" ✓":""}</text>`});
  s+=`<line x1="${pad}" x2="${Wd-pad}" y1="${base}" y2="${base}" stroke="var(--ink)" stroke-width="1.5"/>`;
  for(let t=0;t<=T;t+=10)if(Wd>480||t%20==0)s+=`<text x="${X(t)}" y="${base+18}" font-size="11" text-anchor="middle" style="fill:var(--mute)">${t}s</text>`;
  s+=`<text x="${pad}" y="${H-8}" font-size="11.5" style="fill:var(--mute)">event time →</text>`;
  arr.forEach(x=>{const tooLate=type!="sliding"&&ws.some(([a,b])=>x.e>=a&&x.e<b&&x.p>b+LAG());if(tooLate)dropped++;const age=clock-x.p,y=base-8-Math.max(0,8-age*20)*12;s+=`<circle cx="${X(x.e)}" cy="${Math.max(30,y)}" r="6" fill="${tooLate?"var(--claret)":x.late?"var(--gold)":"var(--teal)"}" stroke="var(--paper)" stroke-width="1.5"/>`});
  if(clock>0&&wm()>0&&wm()<=T)s+=`<line x1="${X(wm())}" x2="${X(wm())}" y1="22" y2="${base}" stroke="var(--claret)" stroke-width="2" stroke-dasharray="5 4"/><text x="${Math.min(Wd-80,X(wm())+4)}" y="18" font-size="12" font-weight="800" style="fill:var(--claret)">watermark</text>`;
  sv.innerHTML=s;ui.q("#st").innerHTML=`<div><small>Processing clock</small><strong>${clock.toFixed(1)} s</strong></div><div><small>Events arrived</small><strong>${arr.length} / ${evs.length}</strong></div><div><small>Stragglers (arrived late)</small><strong>${arr.filter(x=>x.late).length}</strong></div><div><small>Too late → dropped</small><strong class="${dropped?"badc":""}">${dropped}</strong></div>`}
 ui.qa("#ty button").forEach(b=>b.onclick=()=>{type=b.dataset.t;ui.qa("#ty button").forEach(x=>x.classList.toggle("on",x==b));draw()});ui.qa("#ty button")[0].classList.add("on");
 ui.q("#w").oninput=draw;ui.q("#lg").oninput=draw;
 ui.q("#go").onclick=()=>{if(running)return;running=true;gen();clock=0;ui.clear();ui.log("Gold dots are stragglers delayed in transit; red ones arrive after their window already closed.");
  L.loop(dt=>{clock+=dt/1000*6;draw();if(clock>=T+32){running=false;ui.log("Stream finished. Raise the watermark lag to accept more stragglers — at the cost of later results.","ok");return false}})};
 const ro=new ResizeObserver(draw);ro.observe(sv);gen();clock=T+32;draw();return()=>{L.stop();ro.disconnect()};
};
