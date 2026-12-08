/* Shared helpers + simulations for chapters 1–4 */
window.SIMS={};
window.U={
 esc:s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),
 frame(el,{title,hint,tag="Hands-on",body="",ctl="",log=true}){
  el.innerHTML=`<figure class="viz"><div class="viz-h"><b>${title}</b><span>${hint}</span><span class="tag">${tag}</span></div><div class="viz-b">${body}</div>${ctl?`<div class="viz-c">${ctl}</div>`:""}${log?`<figcaption class="viz-log" aria-live="polite"></figcaption>`:""}</figure>`;
  const q=s=>el.querySelector(s);
  return{q,qa:s=>[...el.querySelectorAll(s)],log(m,c=""){const L=q(".viz-log");if(!L)return;const d=document.createElement("div");d.className=c;d.textContent=m;L.prepend(d);while(L.children.length>40)L.lastChild.remove()},clear(){const L=q(".viz-log");if(L)L.innerHTML=""}};
 },
 life(){const ts=new Set();let alive=true;const o={
  get alive(){return alive},
  to(fn,ms){const id=setTimeout(()=>{ts.delete(id);if(alive)fn()},ms);ts.add(id);return id},
  wait(ms){return new Promise(r=>o.to(r,ms))},
  loop(fn){let last=performance.now();const f=now=>{if(!alive)return;const dt=Math.min(64,now-last);last=now;if(fn(dt,now)!==false)requestAnimationFrame(f)};requestAnimationFrame(f)},
  stop(){alive=false;ts.forEach(clearTimeout);ts.clear()}};return o},
 gauss(){let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)},
 fmt(n){n=Math.round(n);if(Math.abs(n)>=1e9)return(n/1e9).toFixed(1)+"B";if(Math.abs(n)>=1e6)return(n/1e6).toFixed(1)+"M";if(Math.abs(n)>=1e4)return(n/1e3).toFixed(0)+"K";if(Math.abs(n)>=1e3)return(n/1e3).toFixed(1)+"K";return String(n)},
 ns:"http://www.w3.org/2000/svg",
 /* animate a dot across an svg; resolves on arrival */
 fly(svg,L,x1,y1,x2,y2,ms,{r=7,fill="var(--teal)",label=""}={}){return new Promise(res=>{
  const g=document.createElementNS(U.ns,"g");g.innerHTML=`<circle r="${r}" fill="${fill}" stroke="var(--paper)" stroke-width="2"/>${label?`<text y="-11" text-anchor="middle" font-size="12" font-weight="700">${U.esc(label)}</text>`:""}`;svg.appendChild(g);
  let t=0;g.setAttribute("transform",`translate(${x1},${y1})`);
  L.loop(dt=>{t+=dt;const p=Math.min(1,t/ms),e=p<.5?2*p*p:1-((-2*p+2)**2)/2;g.setAttribute("transform",`translate(${x1+(x2-x1)*e},${y1+(y2-y1)*e})`);if(p>=1){g.remove();res();return false}});
  if(!L.alive)res();})},
 hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
};

/* ---------- 1a. Feed fan-out ---------- */
SIMS.fanout=el=>{
 const L=U.life();
 const ui=U.frame(el,{title:"Building a home feed: read-time merge vs write-time fan-out",hint:"Change the load parameters; animate one post either way.",
 body:`<svg viewBox="0 0 560 250" style="width:100%;display:block" id=sv></svg>
 <div class="grid3" style="margin-top:10px">
 <label class="f">Posts per second <output id=po></output><input type=range id=p min=500 max=20000 step=500 value=5000></label>
 <label class="f">Feed opens per second <output id=ro></output><input type=range id=r min=20000 max=600000 step=10000 value=250000></label>
 <label class="f">Average followers <output id=fo></output><input type=range id=f min=10 max=2000 step=10 value=200></label></div>
 <label style="display:flex;gap:8px;align-items:center;margin-top:8px;font-size:15px"><input type=checkbox id=cel style="width:20px;height:20px;accent-color:var(--claret)"> Add one celebrity with 30M followers posting every 2 seconds</label>
 <div class="stat" id=st></div>`,
 ctl:`<button class="btn pri" id=a>Animate write-time fan-out</button><button class="btn" id=b>Animate read-time merge</button>`});
 const sv=ui.q("#sv"),N=8;
 let base=`<text x="60" y="22" text-anchor="middle" font-size="13" font-weight="700">Author</text><circle cx="60" cy="125" r="26" fill="var(--claret)"/><text x="60" y="130" text-anchor="middle" font-size="13" fill="#fff" style="fill:#fff" font-weight="800">post</text>
 <rect x="215" y="95" width="110" height="60" rx="10" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.5"/><text x="270" y="122" text-anchor="middle" font-size="13" font-weight="700">posts table</text><text x="270" y="140" text-anchor="middle" font-size="11.5" style="fill:var(--mute)">one row per post</text>
 <text x="490" y="22" text-anchor="middle" font-size="13" font-weight="700">Followers' feeds</text>`;
 for(let i=0;i<N;i++){const y=36+i*26;base+=`<rect class=tl x="440" y="${y}" width="100" height="20" rx="5" fill="var(--bg)" stroke="var(--line)" stroke-width="1.5"/><text x="490" y="${y+14}" text-anchor="middle" font-size="11">feed #${i+1}</text>`}
 sv.innerHTML=base;
 const v=id=>+ui.q("#"+id).value;
 function calc(){const p=v("p"),r=v("r"),f=v("f"),cel=ui.q("#cel").checked;
  ui.q("#po").textContent=U.fmt(p);ui.q("#ro").textContent=U.fmt(r);ui.q("#fo").textContent=f;
  const celW=cel?30e6/2:0;
  const mergeOps=p+r*f,fanOps=p*f+celW+r;const winA=fanOps<mergeOps;
  ui.q("#st").innerHTML=`<div><small>Read-time merge: work/sec</small><strong class="${winA?"badc":"good"}">${U.fmt(mergeOps)}</strong></div><div><small>Write-time fan-out: work/sec</small><strong class="${winA?"good":"badc"}">${U.fmt(fanOps)}</strong></div><div><small>Cheaper here</small><strong>${winA?"Fan-out":"Merge"}</strong></div>`;
  return{winA}}
 ui.qa("input").forEach(i=>i.addEventListener("input",calc));calc();
 let busy=false;
 ui.q("#a").onclick=async()=>{if(busy)return;busy=true;ui.log("Post written once, then copied into every follower's feed.");
  await U.fly(sv,L,60,125,270,125,500,{fill:"var(--claret)"});
  await Promise.all([...Array(N)].map((_,i)=>U.fly(sv,L,325,125,440,46+i*26,500+i*60,{r:6})));
  ui.qa(".tl").forEach(t=>{t.style.fill="var(--teal-s)";L.to(()=>t.style.fill="",900)});ui.log("Reading a feed is now one cheap lookup.","ok");busy=false};
 ui.q("#b").onclick=async()=>{if(busy)return;busy=true;ui.log("Post written once to the posts table. Nothing else happens yet.");
  await U.fly(sv,L,60,125,270,125,500,{fill:"var(--claret)"});await L.wait(250);
  ui.log("A follower opens their feed: look up every account they follow and merge.");
  for(let k=0;k<4;k++){await U.fly(sv,L,325,110+k*10,440,46+2*26,320,{r:5,fill:"var(--gold)"})}
  ui.qa(".tl")[2].style.fill="var(--gold-s)";L.to(()=>ui.qa(".tl")[2].style.fill="",900);ui.log("Each feed open pays for many reads.","bad");busy=false};
 return()=>L.stop();
};

/* ---------- 1b. Latency percentiles ---------- */
SIMS.latency=el=>{
 const L=U.life();
 const ui=U.frame(el,{title:"Response time is a distribution",hint:"Bars count requests per latency bucket; lines mark percentiles.",
 body:`<div class="fig" style="min-height:230px"><svg id=sv></svg></div><div class="stat" id=st></div>
 <div class="grid2" style="margin-top:14px"><div style="display:grid;gap:10px">
 <label class="f">Typical latency <output id=bo></output><input type=range id=base min=20 max=200 value=60></label>
 <label class="f">Share of slow requests (GC pause, cache miss, retry) <output id=so></output><input type=range id=slow min=0 max=10 step=.5 value=2></label></div>
 <div class="box"><h5>Tail amplification</h5><label class="f">Backend calls per page <output id=ko></output><input type=range id=k min=1 max=100 value=20></label>
 <div style="font-size:15px;margin-top:8px">Pages that wait on at least one call slower than p99: <b id=amp class=badc></b></div><div class="meter" style="width:100%;height:10px;margin-top:6px"><i id=ampb style="background:var(--claret)"></i></div></div></div>`,
 ctl:`<button class="btn pri" id=run>Play 600 requests</button><span style="font-size:13.5px;color:var(--mute)">Each sample is one request's response time.</span>`,log:false});
 const sv=ui.q("#sv");let data=[];
 const sample=()=>{const b=+ui.q("#base").value,s=+ui.q("#slow").value;let x=b*Math.exp(.32*U.gauss());if(Math.random()<s/100)x*=5+Math.random()*12;return x};
 const pct=(a,q)=>a[Math.min(a.length-1,Math.floor(q*(a.length-1)))];
 function draw(){const W=sv.clientWidth||600,H=sv.clientHeight||230;if(!data.length){sv.innerHTML="";return}
  const s=[...data].sort((a,b)=>a-b),P={p50:pct(s,.5),p95:pct(s,.95),p99:pct(s,.99),p999:pct(s,.999)};
  const max=Math.max(P.p999*1.08,+ui.q("#base").value*3),B=Math.max(16,Math.min(48,Math.floor(W/14))),c=new Array(B).fill(0);
  s.forEach(x=>c[Math.min(B-1,Math.floor(x/max*B))]++);const cm=Math.max(...c),pad=24,bw=(W-pad*2)/B,top=58;
  let h="";c.forEach((n,i)=>{const bh=(H-top-24)*n/cm;h+=`<rect x="${pad+i*bw+1}" y="${H-24-bh}" width="${Math.max(1,bw-2)}" height="${bh}" rx="2" fill="var(--teal)" opacity=".85"/>`});
  h+=`<line x1="${pad}" x2="${W-pad}" y1="${H-24}" y2="${H-24}" stroke="var(--ink)"/>`;
  [0,.25,.5,.75,1].forEach(f=>{if(W<520&&(f==.25||f==.75))return;h+=`<text x="${pad+f*(W-pad*2)}" y="${H-6}" font-size="12" text-anchor="middle" style="fill:var(--mute)">${Math.round(f*max)} ms</text>`});
  [["p50",P.p50,14,"var(--ink)"],["p95",P.p95,32,"var(--gold)"],["p99",P.p99,50,"var(--claret)"]].forEach(([n,v,y,col])=>{const x=pad+v/max*(W-pad*2);h+=`<line x1="${x}" x2="${x}" y1="${y+4}" y2="${H-24}" stroke="${col}" stroke-width="2" stroke-dasharray="4 3"/><text x="${Math.min(W-60,x+4)}" y="${y}" font-size="12.5" font-weight="800" style="fill:${col}">${n} ${Math.round(v)}ms</text>`});
  sv.innerHTML=h;
  const mean=s.reduce((a,b)=>a+b,0)/s.length;
  ui.q("#st").innerHTML=`<div><small>Requests</small><strong>${s.length}</strong></div><div><small>Mean</small><strong>${Math.round(mean)} ms</strong></div><div><small>Median p50</small><strong>${Math.round(P.p50)} ms</strong></div><div><small>p99</small><strong class=badc>${Math.round(P.p99)} ms</strong></div><div><small>p99 ÷ p50</small><strong>${(P.p99/P.p50).toFixed(1)}×</strong></div>`}
 function amp(){const k=+ui.q("#k").value,p=1-Math.pow(.99,k);ui.q("#ko").textContent=k;ui.q("#amp").textContent=(p*100).toFixed(1)+"%";ui.q("#ampb").style.width=(p*100)+"%"}
 function regen(){ui.q("#bo").textContent=ui.q("#base").value+" ms";ui.q("#so").textContent=ui.q("#slow").value+"%";data=Array.from({length:600},sample);draw()}
 ui.q("#base").oninput=regen;ui.q("#slow").oninput=regen;ui.q("#k").oninput=amp;
 let playing=false;ui.q("#run").onclick=()=>{if(playing)return;playing=true;data=[];L.loop(()=>{for(let i=0;i<6;i++)data.push(sample());draw();if(data.length>=600){playing=false;return false}})};
 const ro=new ResizeObserver(draw);ro.observe(sv);regen();amp();
 return()=>{L.stop();ro.disconnect()};
};

/* ---------- 2a. Same data, three models ---------- */
SIMS.models=el=>{
 const users=[{id:1,name:"Asha Rao",city:10},{id:2,name:"Leo Park",city:11}],cities={10:"Pune",11:"Seoul"},orgs={500:"Northwind Labs",501:"Kestrel Bank"},
 jobs=[{id:100,user:1,title:"Data engineer",org:500},{id:101,user:1,title:"Analyst",org:501},{id:102,user:2,title:"SRE",org:500}];
 const ui=U.frame(el,{title:"One dataset, three shapes",hint:"Switch model. Click a person to follow their relationships.",
 body:`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px" id=tabs><button class="btn on" data-t=rel>Relational</button><button class="btn" data-t=doc>Document</button><button class="btn" data-t=gr>Graph</button></div><div id=out></div>`});
 const out=ui.q("#out");let tab="rel",sel=1;
 const tb=(name,cols,rows,hl)=>`<div class=box><h5>${name}</h5><table class=cmp style="margin:0;font-size:13.5px"><tr>${cols.map(c=>`<th>${c}</th>`).join("")}</tr>${rows.map(r=>`<tr data-u="${r.u||""}" style="${hl(r)?"background:var(--teal-s)":""};cursor:${r.u?"pointer":"default"}">${r.c.map(x=>`<td>${U.esc(x)}</td>`).join("")}</tr>`).join("")}</table></div>`;
 function render(){const me=users.find(u=>u.id==sel),myJobs=jobs.filter(j=>j.user==sel),myOrgs=new Set(myJobs.map(j=>j.org));
  if(tab=="rel"){out.innerHTML=`<div class=grid2>${tb("users",["id","name","city_id"],users.map(u=>({u:u.id,c:[u.id,u.name,u.city],id:u.id})),r=>r.id==sel)}${tb("cities",["id","name"],Object.entries(cities).map(([k,v])=>({c:[k,v],id:+k})),r=>r.id==me.city)}${tb("positions",["id","user_id","title","org_id"],jobs.map(j=>({c:[j.id,j.user,j.title,j.org],uid:j.user})),r=>r.uid==sel)}${tb("organisations",["id","name"],Object.entries(orgs).map(([k,v])=>({c:[k,v],id:+k})),r=>myOrgs.has(r.id))}</div>`;
   ui.log(`${me.name}: 3 joins — users→cities, users→positions, positions→organisations. "Northwind Labs" is stored once.`,"ok")}
  else if(tab=="doc"){out.innerHTML=`<div class=grid2>${users.map(u=>{const js=jobs.filter(j=>j.user==u.id);return`<pre class="box mono" style="margin:0;font-size:13px;line-height:1.5;${u.id==sel?"border-color:var(--teal)":""}" data-u="${u.id}">{
  "name": "${u.name}",
  "city": "${cities[u.city]}",
  "positions": [${js.map(j=>`
    { "title": "${j.title}",
      "org": <span style="background:${j.org==500?"var(--claret-s)":"transparent"}">"${orgs[j.org]}"</span> }`).join(",")}
  ]
}</pre>`}).join("")}</div>`;
   ui.log(`${me.name}'s whole profile loads in one read — great locality. But "Northwind Labs" is now copied into two documents.`,"bad")}
  else{const P={u1:[90,70],u2:[90,230],c10:[260,30],c11:[260,280],o500:[470,110],o501:[470,200]};
   const E=[["u1","c10","LIVES_IN"],["u2","c11","LIVES_IN"],...jobs.map(j=>["u"+j.user,"o"+j.org,j.title.toUpperCase().replace(" ","_")])];
   let s=`<svg viewBox="0 0 560 310" style="width:100%;display:block">`;
   E.forEach(([a,b,l])=>{const on=a=="u"+sel,[x1,y1]=P[a],[x2,y2]=P[b];s+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${on?"var(--teal)":"var(--line)"}" stroke-width="${on?3:1.5}"/><text x="${(x1+x2)/2}" y="${(y1+y2)/2-6}" text-anchor="middle" font-size="11" style="fill:${on?"var(--teal)":"var(--mute)"}" font-weight="700">${l}</text>`});
   const lab={u1:"Asha Rao",u2:"Leo Park",c10:"Pune",c11:"Seoul",o500:"Northwind Labs",o501:"Kestrel Bank"};
   Object.entries(P).forEach(([k,[x,y]])=>{const isU=k[0]=="u",on=k=="u"+sel;s+=`<g data-u="${isU?k.slice(1):""}" style="cursor:${isU?"pointer":"default"}"><rect x="${x-58}" y="${y-17}" width="116" height="34" rx="17" fill="${on?"var(--teal)":isU?"var(--claret-s)":"var(--bg)"}" stroke="var(--ink)" stroke-width="1.2"/><text x="${x}" y="${y+5}" text-anchor="middle" font-size="13" font-weight="700" style="fill:${on?"#fff":"var(--ink)"}">${lab[k]}</text></g>`});
   out.innerHTML=s+"</svg>";ui.log(`${me.name}: relationships are first-class edges; traversing them needs no join tables.`,"ok")}
  out.firstElementChild.style.animation="pop .4s ease";
  out.querySelectorAll("[data-u]").forEach(n=>{if(n.dataset.u)n.addEventListener("click",()=>{sel=+n.dataset.u;render()})})}
 ui.qa("#tabs button").forEach(b=>b.onclick=()=>{tab=b.dataset.t;ui.qa("#tabs button").forEach(x=>x.classList.toggle("on",x==b));render()});
 render();return()=>{};
};

/* ---------- 2b. Graph traversal ---------- */
SIMS.graph=el=>{
 const L=U.life();
 const N={asia:["Asia",110,34,"loc"],eu:["Europe",420,34,"loc"],in:["India",110,100,"loc"],de:["Germany",320,100,"loc"],uk:["United Kingdom",470,100,"loc"],mh:["Maharashtra",50,166,"loc"],ka:["Karnataka",175,166,"loc"],en:["England",470,166,"loc"],pune:["Pune",50,232,"loc"],blr:["Bengaluru",175,232,"loc"],ber:["Berlin",320,232,"loc"],lon:["London",470,232,"loc"],meera:["Meera",130,300,"p"],kabir:["Kabir",300,300,"p"],sam:["Sam",450,300,"p"]};
 const W=[["in","asia"],["de","eu"],["uk","eu"],["mh","in"],["ka","in"],["en","uk"],["pune","mh"],["blr","ka"],["ber","de"],["lon","en"]];
 const P=[["meera","pune","BORN_IN"],["meera","ber","LIVES_IN"],["kabir","blr","BORN_IN"],["kabir","lon","LIVES_IN"],["sam","lon","BORN_IN"],["sam","lon","LIVES_IN"]];
 const ui=U.frame(el,{title:"Variable-depth graph traversal",hint:"Watch the engine walk 'within' edges, however many hops it takes.",
 body:`<svg viewBox="0 0 560 330" style="width:100%;display:block" id=sv></svg><pre class="box mono" id=qt style="margin:10px 0 0;font-size:13px;white-space:pre-wrap"></pre>`,
 ctl:`<button class="btn pri" id=q1>Who lives in Europe?</button><button class="btn" id=q2>Born in Asia, living in Europe?</button>`});
 const sv=ui.q("#sv");let st={};
 function draw(){let s="";W.forEach(([a,b])=>{const[,x1,y1]=N[a],[,x2,y2]=N[b],on=st["e"+a];s+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${on?"var(--teal)":"var(--line)"}" stroke-width="${on?3:1.5}"/>`});
  P.forEach(([a,b,l])=>{const[,x1,y1]=N[a],[,x2,y2]=N[b],on=st["p"+a+l];s+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${on?(l=="BORN_IN"?"var(--gold)":"var(--teal)"):"var(--line)"}" stroke-width="${on?3:1.2}" stroke-dasharray="${l=="BORN_IN"?"5 4":""}"/>`});
  Object.entries(N).forEach(([k,[t,x,y,ty]])=>{const v=st[k],fill=v=="res"?"var(--claret)":v=="a"?"var(--gold-s)":v?"var(--teal-s)":ty=="p"?"var(--paper2)":"var(--bg)",w=t.length*7.4+18;
   s+=`<rect x="${x-w/2}" y="${y-13}" width="${w}" height="26" rx="${ty=="p"?13:5}" fill="${fill}" stroke="var(--ink)" stroke-width="1.1"/><text x="${x}" y="${y+4.5}" text-anchor="middle" font-size="12.5" font-weight="${ty=="p"?800:600}" style="fill:${v=="res"?"#fff":"var(--ink)"}">${t}</text>`});
  sv.innerHTML=s+`<text x="10" y="324" font-size="11" style="fill:var(--mute)">solid: lives in · dashed: born in</text>`}
 async function spread(root,mark){let front=[root],seen=new Set([root]);st[root]=mark;draw();
  while(front.length){await L.wait(520);const nx=[];W.forEach(([a,b])=>{if(front.includes(b)&&!seen.has(a)){seen.add(a);nx.push(a);st[a]=mark;st["e"+a]=1}});if(nx.length)ui.log(`hop → ${nx.map(k=>N[k][0]).join(", ")}`);draw();front=nx}return seen}
 let busy=false;
 ui.q("#q1").onclick=async()=>{if(busy)return;busy=true;st={};ui.clear();ui.q("#qt").textContent="MATCH (p:Person)-[:LIVES_IN]->()-[:WITHIN*0..]->(:Location {name:'Europe'})\nRETURN p.name";
  const eu=await spread("eu","t");await L.wait(400);const res=[];P.forEach(([p,c,l])=>{if(l=="LIVES_IN"&&eu.has(c)){st["p"+p+l]=1;st[p]="res";res.push(N[p][0])}});draw();ui.log("Result: "+res.join(", "),"ok");busy=false};
 ui.q("#q2").onclick=async()=>{if(busy)return;busy=true;st={};ui.clear();ui.q("#qt").textContent="MATCH (p:Person)-[:BORN_IN]->()-[:WITHIN*0..]->(:Location {name:'Asia'}),\n      (p)-[:LIVES_IN]->()-[:WITHIN*0..]->(:Location {name:'Europe'})\nRETURN p.name";
  const as=await spread("asia","a");const eu=await spread("eu","t");await L.wait(400);const res=[];
  Object.keys(N).filter(k=>N[k][3]=="p").forEach(p=>{const b=P.find(x=>x[0]==p&&x[2]=="BORN_IN"),l=P.find(x=>x[0]==p&&x[2]=="LIVES_IN");if(as.has(b[1])&&eu.has(l[1])){st[p]="res";st["p"+p+"BORN_IN"]=1;st["p"+p+"LIVES_IN"]=1;res.push(N[p][0])}});
  draw();ui.log("Result: "+res.join(", ")+" — found without knowing how many hops each path had.","ok");busy=false};
 draw();return()=>L.stop();
};

/* ---------- 3a. Append-only log + hash index ---------- */
SIMS.hashlog=el=>{
 const L=U.life(),SEG=5;let segs=[[]],idx=new Map();
 const ui=U.frame(el,{title:"Append-only log with an in-memory hash index",hint:"Every write appends; the hash map remembers where each key's latest value lives.",
 body:`<div class=grid2 style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)"><div><h5 style="margin:0 0 6px;font-size:13px;color:var(--mute)">Segments on disk (oldest first)</h5><div id=sg style="display:grid;gap:8px"></div></div><div class=box><h5>Hash index (in memory)</h5><div id=ix style="font:13px/1.8 var(--mono)"></div></div></div>`,
 ctl:`<input type=text id=k value="home" aria-label="key" style="width:110px"><input type=text id=v value="42" aria-label="value" style="width:80px"><button class="btn pri" id=set>Set</button><button class="btn" id=get>Get</button><button class="btn warn" id=del>Delete</button><button class="btn" id=rnd>5 random writes</button><button class="btn" id=cmp>Compact</button>`});
 const keys=["home","cart","faq","about","login"];
 function render(hk,hc){ui.q("#sg").innerHTML=segs.map((s,si)=>`<div class=box style="padding:6px 8px"><div style="font-size:12px;color:var(--mute);margin-bottom:4px">segment ${si}${si==segs.length-1?" · active":" · frozen"}</div><div class=lane>${s.map((r,i)=>{const live=idx.get(r.k);const isLive=live&&live.s==si&&live.i==i;return`<span class="cell ${r.del?"bad":""} ${hc&&hc[0]==si&&hc[1]==i?"hot":""} ${!isLive&&!r.del?"dead":""} ${r.fresh?"new":""}">${U.esc(r.k)}:${r.del?"✕":U.esc(r.v)}</span>`}).join("")}</div></div>`).join("");
  segs.forEach(s=>s.forEach(r=>r.fresh=false));
  ui.q("#ix").innerHTML=[...idx].map(([k,p])=>`<div style="${k==hk?"background:var(--teal-s);border-radius:4px":""}">${U.esc(k)} → seg ${p.s}, #${p.i}</div>`).join("")||"<i>empty</i>"}
 function put(k,v,del=false){let s=segs[segs.length-1];if(s.length>=SEG){segs.push([]);s=segs[segs.length-1];ui.log(`Segment full → new segment ${segs.length-1}`)}s.push({k,v,del,fresh:true});if(del)idx.delete(k);else idx.set(k,{s:segs.length-1,i:s.length-1})}
 ui.q("#set").onclick=()=>{const k=ui.q("#k").value.trim(),v=ui.q("#v").value.trim();if(!k)return;put(k,v);ui.log(`append ${k}=${v} (sequential write, O(1))`,"ok");render(k)};
 ui.q("#del").onclick=()=>{const k=ui.q("#k").value.trim();if(!k)return;put(k,"",true);ui.log(`append tombstone for ${k}; index entry removed`,"bad");render()};
 ui.q("#rnd").onclick=()=>{for(let i=0;i<5;i++){const k=keys[Math.floor(Math.random()*keys.length)];put(k,String(Math.floor(Math.random()*90+10)))}ui.log("5 appends. Old values of rewritten keys are now dead weight.");render()};
 ui.q("#get").onclick=async()=>{const k=ui.q("#k").value.trim(),p=idx.get(k);render(k);if(!p){ui.log(`get ${k}: not in index → not found (no scan needed)`,"bad");return}await L.wait(350);render(k,[p.s,p.i]);ui.log(`get ${k}: index says seg ${p.s} #${p.i} → one disk seek → ${segs[p.s][p.i].v}`,"ok")};
 ui.q("#cmp").onclick=()=>{const before=segs.flat().length,latest=new Map();segs.flat().forEach(r=>latest.set(r.k,r));const kept=[...latest.values()].filter(r=>!r.del);segs=[];idx=new Map();
  for(let i=0;i<kept.length;i+=SEG)segs.push(kept.slice(i,i+SEG).map(r=>({...r,fresh:true})));if(!segs.length)segs=[[]];segs.forEach((s,si)=>s.forEach((r,i)=>idx.set(r.k,{s:si,i})));
  ui.log(`Compaction: ${before} records → ${kept.length}. Overwritten values and tombstones discarded.`,"ok");render()};
 [["home","1"],["cart","3"],["home","2"],["faq","7"],["home","3"],["cart","4"]].forEach(([k,v])=>put(k,v));render();
 return()=>L.stop();
};

/* ---------- 3b. LSM tree ---------- */
SIMS.lsm=el=>{
 const L=U.life(),CAP=4,BITS=16;let mem=new Map(),wal=[],l0=[],l1=null,seq=0;
 const words=["apple","fig","kiwi","lime","mango","pear","plum","date","guava","melon","olive","peach"];
 const bf=keys=>{const b=new Array(BITS).fill(0);keys.forEach(k=>{b[U.hash(k)%BITS]=1;b[U.hash(k+"#")%BITS]=1});return b};
 const mayHave=(b,k)=>b[U.hash(k)%BITS]&&b[U.hash(k+"#")%BITS];
 const ui=U.frame(el,{title:"LSM-tree: memtable, SSTables, compaction, Bloom filters",hint:"Writes land in memory; full memtables flush to sorted files; files merge in the background.",
 body:`<div class=grid2><div class=box><h5>Memtable (sorted, in memory) · flushes at ${CAP}</h5><div class=lane id=mem></div></div><div class=box><h5>Write-ahead log (crash safety)</h5><div class=lane id=wal></div></div></div>
 <div class=box style="margin-top:10px"><h5>Level 0 SSTables (newest first) · compact at 3</h5><div id=l0 style="display:grid;gap:6px"></div></div>
 <div class=box style="margin-top:10px"><h5>Level 1 (merged)</h5><div id=l1></div></div>`,
 ctl:`<input type=text id=k value="kiwi" aria-label=key style="width:110px"><input type=text id=v value="9" aria-label=value style="width:70px"><button class="btn pri" id=w>Write</button><button class="btn" id=r>Read</button><button class="btn" id=r4>4 random writes</button><button class="btn" id=c>Compact now</button>`});
 const tbl=(t,hl)=>`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:4px;border-radius:8px;${hl?`background:${hl}`:""}"><span class=lane style="flex:1 1 220px">${t.rows.map(([k,v])=>`<span class="cell ${t.fresh?"new":""}">${k}:${v===null?"✕":v}</span>`).join("")}</span><span title="Bloom filter bits" class="mono" style="font-size:11px;letter-spacing:1px;color:var(--mute)">${t.bloom.map(b=>b?"■":"□").join("")}</span></div>`;
 function render(h={}){ui.q("#mem").innerHTML=[...mem].sort().map(([k,v])=>`<span class="cell ${h.mem==k?"hot":""}">${k}:${v===null?"✕":v}</span>`).join("")||"<i style='color:var(--mute)'>empty</i>";
  ui.q("#wal").innerHTML=wal.slice(-8).map(x=>`<span class=cell style="font-size:11px">${x}</span>`).join("")||"<i style='color:var(--mute)'>empty</i>";
  ui.q("#l0").innerHTML=l0.map((t,i)=>tbl(t,h.t==="0-"+i?h.c:"")).join("")||"<i style='color:var(--mute)'>none</i>";
  ui.q("#l1").innerHTML=l1?tbl(l1,h.t==="1"?h.c:""):"<i style='color:var(--mute)'>none</i>";[...l0,l1].forEach(t=>t&&(t.fresh=false))}
 const mk=rows=>({rows,bloom:bf(rows.map(r=>r[0])),fresh:true});
 function flush(){const rows=[...mem].sort((a,b)=>a[0]<b[0]?-1:1);l0.unshift(mk(rows));mem=new Map();wal=[];ui.log(`Memtable full → flushed as a new sorted SSTable (${rows.length} keys). WAL cleared.`,"ok");if(l0.length>=3)L.to(compact,700)}
 function compact(){if(!l0.length)return;const m=new Map();(l1?l1.rows:[]).forEach(([k,v])=>m.set(k,v));[...l0].reverse().forEach(t=>t.rows.forEach(([k,v])=>m.set(k,v)));
  const rows=[...m].filter(([,v])=>v!==null).sort((a,b)=>a[0]<b[0]?-1:1);const n=l0.reduce((a,t)=>a+t.rows.length,0)+(l1?l1.rows.length:0);l1=mk(rows);l0=[];ui.log(`Compaction: merge-sorted ${n} entries → ${rows.length}. Newest value wins, tombstones dropped.`,"ok");render()}
 function write(k,v){mem.set(k,v);wal.push(`${k}=${v===null?"✕":v}`);if(mem.size>=CAP)flush()}
 ui.q("#w").onclick=()=>{const k=ui.q("#k").value.trim().toLowerCase();if(!k)return;write(k,ui.q("#v").value.trim()||"0");ui.log(`write ${k} → WAL append + memtable insert`);render({mem:k})};
 ui.q("#r4").onclick=()=>{for(let i=0;i<4;i++)write(words[Math.floor(Math.random()*words.length)],Math.floor(Math.random()*90+10));render()};
 ui.q("#c").onclick=()=>compact();
 let busy=false;
 ui.q("#r").onclick=async()=>{if(busy)return;busy=true;const k=ui.q("#k").value.trim().toLowerCase();ui.log(`read ${k}:`);
  if(mem.has(k)){render({mem:k});ui.log(`  found in memtable → ${mem.get(k)??"deleted"}`,"ok");busy=false;return}
  ui.log("  not in memtable");const tabs=[...l0.map((t,i)=>["0-"+i,t]),...(l1?[["1",l1]]:[])];
  for(const[id,t]of tabs){render({t:id,c:"var(--gold-s)"});await L.wait(500);if(!mayHave(t.bloom,k)){ui.log(`  table ${id}: Bloom filter says definitely absent → skipped`);continue}
   const r=t.rows.find(x=>x[0]==k);if(r){render({t:id,c:"var(--teal-s)"});ui.log(`  table ${id}: found → ${r[1]}`,"ok");busy=false;return}ui.log(`  table ${id}: Bloom said maybe (false positive) → searched, not there`,"bad")}
  render();ui.log(`  ${k} does not exist`,"bad");busy=false};
 ["apple","kiwi","pear","fig","mango","kiwi","lime","plum"].forEach((k,i)=>write(k,i+1));render();
 return()=>L.stop();
};

/* ---------- 3c. B-tree ---------- */
SIMS.btree=el=>{
 const L=U.life(),MAX=3;let root={keys:[],kids:[]},splits=0,hl=new Set(),spl=new Set();
 const ui=U.frame(el,{title:"B-tree insertions and page splits",hint:"Each box is a page holding up to 3 keys. Overflow splits a page and pushes the middle key up.",
 body:`<div style="overflow-x:auto"><svg id=sv style="display:block;margin:auto"></svg></div><div class=stat id=st></div>`,
 ctl:`<input type=number id=n value=42 aria-label="number" style="width:90px"><button class="btn pri" id=ins>Insert</button><button class="btn" id=srch>Search</button><button class="btn" id=rnd>Insert 5 random</button><button class="btn" id=seq>Insert 1–15 in order</button><button class="btn warn" id=rst>Reset</button>`});
 const leaf=n=>!n.kids.length;
 function ins(n,k){if(n.keys.includes(k))return false;if(leaf(n)){n.keys.push(k);n.keys.sort((a,b)=>a-b);return true}
  let i=n.keys.findIndex(x=>k<x);if(i<0)i=n.keys.length;const ok=ins(n.kids[i],k);if(n.kids[i].keys.length>MAX)split(n,i);return ok}
 function split(p,i){const c=p.kids[i],m=Math.floor(c.keys.length/2),a={keys:c.keys.slice(0,m),kids:c.kids.slice(0,m+1)},b={keys:c.keys.slice(m+1),kids:c.kids.slice(m+1)};p.keys.splice(i,0,c.keys[m]);p.kids.splice(i,1,a,b);splits++;spl.add(a);spl.add(b);ui.log(`Page [${c.keys.join(",")}] overflowed → split; ${c.keys[m]} moves up`,"bad")}
 function insert(k){spl=new Set();if(!ins(root,k)){ui.log(`${k} already present`);return}if(root.keys.length>MAX){const r={keys:[],kids:[root]};split(r,0);root=r;ui.log("Root split → tree grows one level taller","bad")}}
 function draw(){const KW=28,lv=[];(function walk(n,d){(lv[d]=lv[d]||[]).push(n);n.d=d;n.kids.forEach(c=>walk(c,d+1))})(root,0);
  let x=10;(function place(n){if(leaf(n)){n.w=Math.max(1,n.keys.length)*KW+8;n.x=x;x+=n.w+14}else{n.kids.forEach(place);const f=n.kids[0],l=n.kids[n.kids.length-1];n.w=Math.max(1,n.keys.length)*KW+8;n.x=(f.x+l.x+l.w)/2-n.w/2}})(root);
  const W=Math.max(x,200),H=lv.length*76+16;let s="";
  lv.forEach(row=>row.forEach(n=>n.kids.forEach((c,i)=>{s+=`<line x1="${n.x+4+i*KW}" y1="${16+n.d*76+30}" x2="${c.x+c.w/2}" y2="${16+c.d*76}" stroke="var(--line)" stroke-width="1.5"/>`})));
  lv.forEach(row=>row.forEach(n=>{const y=16+n.d*76,f=hl.has(n)?"var(--teal-s)":spl.has(n)?"var(--claret-s)":"var(--bg)";s+=`<rect x="${n.x}" y="${y}" width="${n.w}" height="30" rx="6" fill="${f}" stroke="var(--ink)" stroke-width="1.3"/>`;
   n.keys.forEach((k,i)=>{s+=`<text x="${n.x+4+i*KW+KW/2}" y="${y+20}" text-anchor="middle" font-size="13" font-weight="700" class=mono>${k}</text>`;if(i)s+=`<line x1="${n.x+4+i*KW}" x2="${n.x+4+i*KW}" y1="${y+5}" y2="${y+25}" stroke="var(--line)"/>`})}));
  const sv=ui.q("#sv");sv.setAttribute("viewBox",`0 0 ${W} ${H}`);sv.setAttribute("width",W);sv.setAttribute("height",H);sv.innerHTML=s;
  let cnt=0;(function c(n){cnt+=n.keys.length;n.kids.forEach(c)})(root);
  ui.q("#st").innerHTML=`<div><small>Keys</small><strong>${cnt}</strong></div><div><small>Depth</small><strong>${lv.length}</strong></div><div><small>Page splits so far</small><strong class=badc>${splits}</strong></div><div><small>Reads per lookup</small><strong>${lv.length} pages</strong></div>`}
 ui.q("#ins").onclick=()=>{const k=parseInt(ui.q("#n").value);if(isNaN(k))return;hl=new Set();insert(k);ui.log(`insert ${k}`,"ok");draw()};
 ui.q("#rnd").onclick=()=>{hl=new Set();for(let i=0;i<5;i++)insert(Math.floor(Math.random()*99)+1);draw()};
 ui.q("#seq").onclick=async()=>{root={keys:[],kids:[]};splits=0;ui.clear();for(let k=1;k<=15;k++){hl=new Set();insert(k);draw();await L.wait(380)}ui.log("Sequential inserts always split the rightmost page.")};
 ui.q("#rst").onclick=()=>{root={keys:[],kids:[]};splits=0;spl=new Set();hl=new Set();ui.clear();draw()};
 ui.q("#srch").onclick=async()=>{const k=parseInt(ui.q("#n").value);let n=root,path=[];spl=new Set();hl=new Set();while(n){hl.add(n);draw();path.push(`[${n.keys.join(",")}]`);await L.wait(450);if(n.keys.includes(k)){ui.log(`found ${k} after reading ${path.length} page(s): ${path.join(" → ")}`,"ok");return}if(leaf(n))break;let i=n.keys.findIndex(x=>k<x);if(i<0)i=n.keys.length;n=n.kids[i]}ui.log(`${k} not found; read ${path.length} page(s)`,"bad")};
 [50,20,80,10,30,60,90,25].forEach(insert);spl=new Set();splits=0;ui.clear();draw();
 return()=>L.stop();
};

/* ---------- 3d. Row vs column storage ---------- */
SIMS.columns=el=>{
 const L=U.life(),cols=["date","product","store","qty","price"],cc=["var(--mute)","var(--claret)","var(--gold)","var(--teal)","var(--ink)"];
 const prods=["apple","kiwi","fig"];let rows=[...Array(12)].map((_,i)=>({date:"d"+(1+Math.floor(i/3)),product:prods[(i*7)%3],store:"S"+(1+i%2),qty:1+(i*5)%9,price:[3,5,2][(i*7)%3]}));
 let layout="row",sorted=false;
 const ui=U.frame(el,{title:"Row-oriented vs column-oriented storage",hint:"Each square is one stored value. Run the query and see which squares must be read.",
 body:`<div class="legend">${cols.map((c,i)=>`<span style="--c:${cc[i]}">${c}</span>`).join("")}</div><div id=disk class=bytes style="margin:10px 0;gap:3px"></div>
 <pre class="box mono" style="margin:0;font-size:13px">SELECT SUM(qty) FROM sales WHERE product = 'kiwi'</pre><div class=stat id=st></div>
 <div class=box style="margin-top:12px"><h5>Compressing the product column: bitmaps + run-length</h5><div id=bm class=mono style="font-size:13px;line-height:1.8;overflow-x:auto"></div></div>`,
 ctl:`<button class="btn on" id=lr>Row layout</button><button class="btn" id=lc>Column layout</button><button class="btn pri" id=run>Run query</button><button class="btn" id=srt>Sort rows by product</button>`});
 const cells=()=>layout=="row"?rows.flatMap((r,ri)=>cols.map((c,ci)=>({ri,ci}))):cols.flatMap((c,ci)=>rows.map((r,ri)=>({ri,ci})));
 function render(lit=new Set()){ui.q("#disk").innerHTML=cells().map(({ri,ci},i)=>`<i style="background:${cc[ci]};opacity:${lit.size?(lit.has(i)?1:.18):.8};outline:${lit.has(i)?"2px solid var(--ink)":"none"}" title="row ${ri+1} · ${cols[ci]} = ${rows[ri][cols[ci]]}">${String(rows[ri][cols[ci]]).slice(0,2)}</i>`).join("");
  ui.qa("#lr,#lc").forEach(b=>b.classList.toggle("on",b.id==(layout=="row"?"lr":"lc")));
  ui.q("#bm").innerHTML=prods.map(p=>{const bits=rows.map(r=>r.product==p?1:0),runs=[];let cur=0,n=0;bits.forEach(b=>{if(b==cur)n++;else{runs.push(n);cur=b;n=1}});runs.push(n);return`${p.padEnd(6," ")} bitmap ${bits.join("")}  →  runs ${runs.join(",")}`}).join("<br>")}
 ui.q("#lr").onclick=()=>{layout="row";render()};ui.q("#lc").onclick=()=>{layout="col";render()};
 ui.q("#srt").onclick=()=>{rows.sort((a,b)=>prods.indexOf(a.product)-prods.indexOf(b.product));sorted=true;render();ui.log("Rows sorted by product: each bitmap becomes a few long runs — tiny after run-length encoding.","ok")};
 let busy=false;ui.q("#run").onclick=async()=>{if(busy)return;busy=true;const cs=cells(),lit=new Set(),need=layout=="row"?cs.map((_,i)=>i):cs.map((c,i)=>c.ci==1||c.ci==3?i:-1).filter(i=>i>=0);
  for(let j=0;j<need.length;j+=layout=="row"?5:2){for(let q=j;q<Math.min(need.length,j+(layout=="row"?5:2));q++)lit.add(need[q]);render(lit);await L.wait(55)}
  const sum=rows.filter(r=>r.product=="kiwi").reduce((a,r)=>a+r.qty,0);
  ui.q("#st").innerHTML=`<div><small>Values read</small><strong class="${layout=="row"?"badc":"good"}">${need.length} / ${cs.length}</strong></div><div><small>Result</small><strong>${sum}</strong></div><div><small>Layout</small><strong>${layout=="row"?"Row":"Column"}</strong></div>`;
  ui.log(layout=="row"?`Row layout read every column of every row (${need.length} values) to use 2 columns.`:`Column layout read only product + qty (${need.length} values).`,layout=="row"?"bad":"ok");busy=false};
 render();return()=>L.stop();
};

/* ---------- 4a. Byte-level encodings ---------- */
SIMS.encode=el=>{
 const te=new TextEncoder(),C={name:"var(--claret)",tag:"var(--claret)",len:"var(--gold)",data:"var(--teal)",punct:"#8a7a73"};
 const ui=U.frame(el,{title:"The same record, four encodings",hint:"Every square is one byte. Hover a byte to see its hex value.",
 body:`<div class=grid3><label class=f>handle<input type=text id=u value="Asha"></label><label class=f>luckyNumber<input type=number id=fn value=1337></label><label class=f>tags (comma separated)<input type=text id=it value="chess,rust"></label></div>
 <div class=legend><span style="--c:var(--claret)">field names / tags</span><span style="--c:var(--gold)">lengths & type markers</span><span style="--c:var(--teal)">actual data</span><span style="--c:#8a7a73">punctuation</span></div><div id=out style="display:grid;gap:14px;margin-top:12px"></div>`,log:false});
 const vint=n=>{const o=[];n=Math.max(0,Math.floor(n));while(n>=128){o.push((n&127)|128);n=Math.floor(n/128)}o.push(n);return o};
 const zz=n=>vint(n>=0?n*2:-n*2-1);
 const P=(bytes,r)=>({bytes:[...bytes],r});
 function enc(rec){const s=str=>[...te.encode(str)];
  const json=[P(s("{"),"punct"),P(s('"handle"'),"name"),P(s(":"),"punct"),P(s(JSON.stringify(rec.u)),"data"),P(s(","),"punct"),P(s('"luckyNumber"'),"name"),P(s(":"),"punct"),P(s(String(rec.n)),"data"),P(s(","),"punct"),P(s('"tags"'),"name"),P(s(":["),"punct"),...rec.i.flatMap((x,j)=>[...(j?[P(s(","),"punct")]:[]),P(s(JSON.stringify(x)),"data")]),P(s("]}"),"punct")];
  const fstr=x=>{const b=s(x);return[P(b.length<32?[0xa0|b.length]:[0xd9,b.length],"len"),P(b,"data")]};
  const mint=n=>n>=0&&n<128?[P([n],"data")]:n>=0&&n<65536?[P([0xcd],"len"),P([n>>8,n&255],"data")]:[P([0xd2],"len"),P([(n>>24)&255,(n>>16)&255,(n>>8)&255,n&255],"data")];
  const fkey=x=>{const b=s(x);return[P([0xa0|b.length],"len"),P(b,"name")]};
  const mp=[P([0x83],"len"),...fkey("handle"),...fstr(rec.u),...fkey("luckyNumber"),...mint(rec.n),...fkey("tags"),P([0x90|Math.min(15,rec.i.length)],"len"),...rec.i.flatMap(fstr)];
  const pb=[P([0x0a],"tag"),P(vint(s(rec.u).length),"len"),P(s(rec.u),"data"),P([0x10],"tag"),P(zz(rec.n),"data"),...rec.i.flatMap(x=>[P([0x1a],"tag"),P(vint(s(x).length),"len"),P(s(x),"data")])];
  const av=[P(zz(s(rec.u).length),"len"),P(s(rec.u),"data"),P(zz(rec.n),"data"),...(rec.i.length?[P(zz(rec.i.length),"len"),...rec.i.flatMap(x=>[P(zz(s(x).length),"len"),P(s(x),"data")])]:[]),P([0],"len")];
  return[["JSON (text)",json,"Field names spelled out in every record."],["MessagePack (binary JSON)",mp,"Binary, but still carries every field name."],["Protocol Buffers",pb,"Field names replaced by 1-byte tags (field number + type)."],["Avro",av,"No names, no tags: values in schema order. Needs the writer's schema to decode."]]}
 function render(){const rec={u:ui.q("#u").value,n:parseInt(ui.q("#fn").value)||0,i:ui.q("#it").value.split(",").map(x=>x.trim()).filter(Boolean)};
  const all=enc(rec),maxN=Math.max(...all.map(([,p])=>p.reduce((a,x)=>a+x.bytes.length,0)));
  ui.q("#out").innerHTML=all.map(([n,parts,d])=>{const tot=parts.reduce((a,x)=>a+x.bytes.length,0);return`<div><div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><b>${n}</b><span class=mono style="font-weight:800;color:var(--teal)">${tot} bytes</span><span style="font-size:13.5px;color:var(--mute)">${d}</span></div>
   <div class=meter style="width:100%;height:6px;margin:6px 0"><i style="width:${tot/maxN*100}%"></i></div><div class=bytes>${parts.flatMap(p=>p.bytes.map(b=>`<i style="background:${C[p.r]}" title="0x${b.toString(16).padStart(2,"0")} · ${p.r}">${b.toString(16).padStart(2,"0")}</i>`)).join("")}</div></div>`}).join("")}
 ui.qa("input").forEach(i=>i.addEventListener("input",render));render();return()=>{};
};

/* ---------- 4b. Schema evolution ---------- */
SIMS.evolve=el=>{
 const L=U.life();
 const CH=[
  {l:"Add optional field with default",d:"+ optional string avatarUrl = 4 [default \"\"]",b:1,f:1,why:"New code reading old data fills in the default. Old code skips the unknown tag 4."},
  {l:"Add required field (no default)",d:"+ required string email = 4",b:0,f:1,why:"Old records lack 'email', so new code can't decode them. Old code still ignores tag 4."},
  {l:"Remove optional field",d:"- optional int64 luckyNumber = 2",b:1,f:1,why:"Safe as long as tag 2 is never reused. Old code just sees the field as missing and uses its default."},
  {l:"Remove required field",d:"- required string handle = 1",b:1,f:0,why:"New data no longer contains field 1, and old code insists on it."},
  {l:"Widen int32 → int64",d:"~ int64 luckyNumber = 2  (was int32)",b:1,f:0,why:"New code reads old 32-bit values fine; old code truncates large 64-bit values."},
  {l:"Reuse a deleted tag number",d:"+ optional string nickname = 2  (tag 2 used to be luckyNumber)",b:0,f:0,why:"Bytes tagged 2 now mean two different things depending on who wrote them."},
  {l:"Avro: rename field via alias",d:"~ \"name\": \"displayName\", \"aliases\": [\"handle\"]",b:1,f:0,why:"The reader's schema can map the old name through the alias; an old reader doesn't know the new name."}];
 const ui=U.frame(el,{title:"Schema evolution: who can still read whom?",hint:"Pick a change. Envelopes carry data between an old and a new version of the service.",
 body:`<div style="display:flex;flex-wrap:wrap;gap:6px" id=bs>${CH.map((c,i)=>`<button class="btn" data-i=${i}>${c.l}</button>`).join("")}</div>
 <pre class="box mono" id=df style="margin:12px 0 0;font-size:13px;white-space:pre-wrap">message Person { required string handle = 1; optional int64 luckyNumber = 2; repeated string tags = 3; }</pre>
 <svg viewBox="0 0 560 190" style="width:100%;display:block;margin-top:8px" id=sv></svg><div class=grid2 id=res></div>`});
 const sv=ui.q("#sv");
 const base=`<rect x="20" y="60" width="130" height="70" rx="12" fill="var(--paper2)" stroke="var(--ink)"/><text x="85" y="92" text-anchor="middle" font-weight="800" font-size="14">Old code v1</text><text x="85" y="112" text-anchor="middle" font-size="12" style="fill:var(--mute)">original schema</text>
 <rect x="410" y="60" width="130" height="70" rx="12" fill="var(--teal-s)" stroke="var(--ink)"/><text x="475" y="92" text-anchor="middle" font-weight="800" font-size="14">New code v2</text><text x="475" y="112" text-anchor="middle" font-size="12" style="fill:var(--mute)">changed schema</text>
 <path d="M150 78 C 260 30, 300 30, 410 78" fill="none" stroke="var(--line)" stroke-width="2" stroke-dasharray="5 5"/><path d="M410 112 C 300 160, 260 160, 150 112" fill="none" stroke="var(--line)" stroke-width="2" stroke-dasharray="5 5"/>
 <text x="280" y="30" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--mute)">old data → new reader (backward)</text><text x="280" y="180" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--mute)">new data → old reader (forward)</text>`;
 sv.innerHTML=base;let busy=false;
 async function env(x1,y1,x2,y2,ok){const g=document.createElementNS(U.ns,"g");g.innerHTML=`<rect x="-16" y="-11" width="32" height="22" rx="3" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.4"/><path d="M-16 -11 L0 2 L16 -11" fill="none" stroke="var(--ink)" stroke-width="1.4"/>`;sv.appendChild(g);
  let t=0;await new Promise(r=>L.loop(dt=>{t+=dt;const p=Math.min(1,t/900),cx=x1+(x2-x1)*p,cy=y1+(y2-y1)*p-Math.sin(p*Math.PI)*45*(y1<100?1:-1);g.setAttribute("transform",`translate(${cx},${cy})`);if(p>=1){r();return false}}));
  g.querySelector("rect").setAttribute("fill",ok?"var(--teal)":"var(--claret)");g.insertAdjacentHTML("beforeend",`<text y="32" text-anchor="middle" font-size="12" font-weight="800" style="fill:${ok?"var(--teal)":"var(--claret)"}">${ok?"decoded":"breaks"}</text>`);L.to(()=>g.remove(),1600)}
 ui.qa("#bs button").forEach(b=>b.onclick=async()=>{if(busy)return;busy=true;const c=CH[b.dataset.i];ui.qa("#bs button").forEach(x=>x.classList.toggle("on",x==b));
  ui.q("#df").textContent="Change:  "+c.d;ui.q("#res").innerHTML="";sv.innerHTML=base;
  await Promise.all([env(150,78,410,78,c.b),env(410,112,150,112,c.f)]);
  ui.q("#res").innerHTML=`<div class=box><h5>Backward compatible?</h5><b class="${c.b?"good":"badc"}">${c.b?"Yes":"No"}</b></div><div class=box><h5>Forward compatible?</h5><b class="${c.f?"good":"badc"}">${c.f?"Yes":"No"}</b></div>`;
  ui.log(c.why,c.b&&c.f?"ok":"bad");busy=false});
 return()=>L.stop();
};
