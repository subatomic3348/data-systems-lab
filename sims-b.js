/* Simulations for chapters 5–9 */

/* ---------- 5a. Leader-follower replication ---------- */
SIMS.replication=el=>{
 const L=U.life();
 const ui=U.frame(el,{title:"Single-leader replication, lag and failover",hint:"Writes go to the leader and stream to followers. Watch what a lagging follower returns.",
 body:`<svg viewBox="0 0 560 300" style="width:100%;display:block" id=sv></svg>
 <div class=grid2 style="margin-top:8px"><label class=f>Replication mode<select id=mode><option value=async>Asynchronous (leader never waits)</option><option value=semi>Semi-synchronous (waits for node B)</option></select></label>
 <label class=f>Lag to node C <output id=lo></output><input type=range id=lag min=200 max=4000 step=100 value=2200></label></div>`,
 ctl:`<button class="btn pri" id=w>Write next value</button><button class="btn" id=rl>Read from leader</button><button class="btn" id=rc>Read from node C</button><button class="btn warn" id=kill>Crash leader</button><button class="btn" id=rst>Reset</button>`});
 const sv=ui.q("#sv"),POS={A:[270,150],B:[470,70],C:[470,230]},CL=[70,150];let S,leader,acked,ctr,dyn;
 function reset(){S={A:{log:[],alive:true},B:{log:[],alive:true},C:{log:[],alive:true}};leader="A";acked=0;ctr=0;draw()}
 const lagTo=n=>n=="C"?+ui.q("#lag").value:450;
 function draw(){let s=`<g id=dyn></g>`;const fol=Object.keys(S).filter(n=>n!=leader);
  fol.forEach(f=>{const[a,b]=POS[leader],[c,d]=POS[f];s+=`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="var(--line)" stroke-width="2" stroke-dasharray="5 4"/>`});
  s+=`<line x1="${CL[0]}" y1="${CL[1]}" x2="${POS[leader][0]}" y2="${POS[leader][1]}" stroke="var(--line)" stroke-width="2"/>`;
  s+=`<circle cx="${CL[0]}" cy="${CL[1]}" r="30" fill="var(--paper2)" stroke="var(--ink)"/><text x="${CL[0]}" y="${CL[1]+4}" text-anchor="middle" font-weight="800" font-size="13">client</text><text x="${CL[0]}" y="${CL[1]+50}" text-anchor="middle" font-size="12" style="fill:var(--mute)">last ack: ${acked||"–"}</text>`;
  Object.entries(S).forEach(([n,st])=>{const[x,y]=POS[n],isL=n==leader,v=st.log.length?st.log[st.log.length-1]:"–";
   s+=`<g opacity="${st.alive?1:.45}"><rect x="${x-62}" y="${y-38}" width="124" height="76" rx="12" fill="${!st.alive?"var(--claret-s)":isL?"var(--teal)":"var(--bg)"}" stroke="var(--ink)" stroke-width="1.5"/>
   <text x="${x}" y="${y-16}" text-anchor="middle" font-size="12.5" font-weight="800" style="fill:${isL&&st.alive?"#fff":"var(--ink)"}">Node ${n} · ${!st.alive?"crashed":isL?"leader":"follower"}</text>
   <text x="${x}" y="${y+8}" text-anchor="middle" font-size="19" font-weight="800" class=mono style="fill:${isL&&st.alive?"#fff":"var(--ink)"}">x = ${v}</text>
   <text x="${x}" y="${y+27}" text-anchor="middle" font-size="11" class=mono style="fill:${isL&&st.alive?"#fff":"var(--mute)"}">log [${st.log.slice(-5).join(",")}]</text></g>`});
  sv.innerHTML=s;dyn=sv.querySelector("#dyn");sv.appendChild(dyn)}
 const fly=(a,b,ms,o)=>U.fly(sv,L,a[0],a[1],b[0],b[1],ms,o);
 ui.q("#lag").oninput=()=>ui.q("#lo").textContent=(+ui.q("#lag").value/1000).toFixed(1)+" s";ui.q("#lag").oninput();
 ui.q("#w").onclick=async()=>{if(!S[leader].alive){ui.log("No leader! Writes are unavailable until failover.","bad");return}
  const v=++ctr,ld=leader;await fly(CL,POS[ld],380,{label:"x="+v,fill:"var(--claret)"});if(!S[ld].alive)return;S[ld].log.push(v);draw();ui.log(`Leader ${ld} applied x=${v}`);
  const fol=Object.keys(S).filter(n=>n!=ld),sync=ui.q("#mode").value=="semi"?(fol.includes("B")?"B":fol[0]):null;
  const reps=fol.map(f=>fly(POS[ld],POS[f],lagTo(f),{r:6,label:String(v)}).then(()=>{if(S[f].alive&&S[ld].alive&&f!=leader&&!S[f].log.includes(v)){S[f].log.push(v);draw()}return f}));
  if(sync){ui.log(`Waiting for synchronous follower ${sync}…`);await reps[fol.indexOf(sync)];if(!S[sync].alive){ui.log("Sync follower down: write blocked","bad");return}}
  if(!S[ld].alive){ui.log(`Leader crashed before acknowledging x=${v}`,"bad");return}
  await fly(POS[ld],CL,300,{r:6,fill:"var(--teal)",label:"ok"});acked=v;draw();ui.log(`Client got OK for x=${v}${sync?" (2 copies guaranteed)":" (only the leader is guaranteed to have it)"}`,"ok")};
 async function read(n){if(!S[n].alive){ui.log(`Node ${n} is down`,"bad");return}await fly(CL,POS[n],300,{r:6,fill:"var(--gold)"});const v=S[n].log.length?S[n].log[S[n].log.length-1]:0;await fly(POS[n],CL,300,{r:6,fill:"var(--gold)",label:"x="+(v||"–")});
  if(v<acked)ui.log(`Read from ${n} returned x=${v||"nothing"} but you already wrote x=${acked}: read-your-writes violated!`,"bad");else ui.log(`Read from ${n} returned x=${v||"nothing yet"} — up to date with what you wrote`,"ok")}
 ui.q("#rl").onclick=()=>read(leader);ui.q("#rc").onclick=()=>read("C");
 ui.q("#kill").onclick=async()=>{const old=leader;if(!S[old].alive)return;S[old].alive=false;draw();ui.log(`Leader ${old} crashed. Followers wait for a timeout…`,"bad");await L.wait(1200);
  const cand=Object.keys(S).filter(n=>S[n].alive).sort((a,b)=>S[b].log.length-S[a].log.length)[0];if(!cand)return;leader=cand;
  const lost=S[old].log.filter(v=>!S[cand].log.includes(v));draw();ui.log(`Failover: ${cand} has the most recent log and becomes leader.`,"ok");
  if(lost.length)ui.log(`Writes lost forever (never replicated): x=${lost.join(", x=")}${lost.some(v=>v<=acked)?" — including acknowledged ones!":""}`,"bad");
  Object.keys(S).filter(n=>n!=cand&&S[n].alive).forEach(f=>{S[f].log=[...S[cand].log]});draw()};
 ui.q("#rst").onclick=()=>{ui.clear();reset()};reset();return()=>L.stop();
};

/* ---------- 5b. Quorums ---------- */
SIMS.quorum=el=>{
 const L=U.life();let n=5,w=3,r=3,ver=[],down=new Set(),latest=0;
 const ui=U.frame(el,{title:"Leaderless quorums: w + r > n",hint:"Write to w replicas, read from r. Click a replica to take it down.",
 body:`<svg viewBox="0 0 560 220" style="width:100%;display:block" id=sv></svg><div class=grid3><label class=f>Replicas n <output id=no></output><input type=range id=n min=3 max=7 value=5></label><label class=f>Write quorum w <output id=wo></output><input type=range id=w min=1 max=5 value=3></label><label class=f>Read quorum r <output id=ro></output><input type=range id=r min=1 max=5 value=3></label></div><div class=stat id=st></div>`,
 ctl:`<button class="btn pri" id=wr>Write new version</button><button class="btn" id=rd>Read</button><button class="btn" id=tr>Run 1,000 random trials</button>`});
 const sv=ui.q("#sv"),X=i=>60+i*(440/(n-1)),CY=150,top=[280,34];
 const pick=(k,pool)=>{const a=[...pool].sort(()=>Math.random()-.5);return a.slice(0,k)};
 function draw(hl=new Set(),cls=""){let s=`<rect x="230" y="14" width="100" height="40" rx="20" fill="var(--paper2)" stroke="var(--ink)"/><text x="280" y="39" text-anchor="middle" font-weight="800" font-size="13">client</text>`;
  for(let i=0;i<n;i++){const d=down.has(i),fresh=ver[i]==latest&&latest>0;s+=`<g data-i=${i} style="cursor:pointer"><circle cx="${X(i)}" cy="${CY}" r="28" fill="${d?"var(--claret-s)":fresh?"var(--teal)":"var(--bg)"}" stroke="${hl.has(i)?(cls||"var(--gold)"):"var(--ink)"}" stroke-width="${hl.has(i)?5:1.5}" opacity="${d?.5:1}"/><text x="${X(i)}" y="${CY+5}" text-anchor="middle" font-weight="800" font-size="14" class=mono style="fill:${fresh&&!d?"#fff":"var(--ink)"}">v${ver[i]}</text><text x="${X(i)}" y="${CY+50}" text-anchor="middle" font-size="12" style="fill:var(--mute)">${d?"down":"replica "+(i+1)}</text></g>`}
  sv.innerHTML=s;sv.querySelectorAll("[data-i]").forEach(g=>g.onclick=()=>{const i=+g.dataset.i;down.has(i)?down.delete(i):down.add(i);draw()});
  const ok=w+r>n;ui.q("#st").innerHTML=`<div><small>w + r</small><strong>${w+r} ${ok?">":"≤"} ${n}</strong></div><div><small>Overlap guaranteed?</small><strong class="${ok?"good":"badc"}">${ok?"Yes":"No"}</strong></div><div><small>Tolerates down (writes)</small><strong>${n-w}</strong></div><div><small>Tolerates down (reads)</small><strong>${n-r}</strong></div>`}
 function sync(){n=+ui.q("#n").value;["w","r"].forEach(k=>{const e=ui.q("#"+k);e.max=n;if(+e.value>n)e.value=n});w=+ui.q("#w").value;r=+ui.q("#r").value;ui.q("#no").textContent=n;ui.q("#wo").textContent=w;ui.q("#ro").textContent=r;
  while(ver.length<n)ver.push(latest>0?Math.max(0,latest-1):0);ver.length=n;[...down].forEach(i=>i>=n&&down.delete(i));draw()}
 ["n","w","r"].forEach(k=>ui.q("#"+k).oninput=sync);let busy=false;
 ui.q("#wr").onclick=async()=>{if(busy)return;const alive=[...Array(n).keys()].filter(i=>!down.has(i));if(alive.length<w){ui.log(`Only ${alive.length} replicas up; need w=${w}. Write fails.`,"bad");return}busy=true;
  latest++;const tgt=pick(w,alive);ui.log(`Writing v${latest} to replicas ${tgt.map(i=>i+1).join(", ")} (others miss it)`);
  await Promise.all(tgt.map(i=>U.fly(sv,L,top[0],top[1],X(i),CY,450,{r:6,fill:"var(--teal)"}).then(()=>{ver[i]=latest;draw()})));busy=false};
 ui.q("#rd").onclick=async()=>{if(busy)return;const alive=[...Array(n).keys()].filter(i=>!down.has(i));if(alive.length<r){ui.log(`Only ${alive.length} up; need r=${r}. Read fails.`,"bad");return}busy=true;
  const tgt=pick(r,alive);draw(new Set(tgt));await Promise.all(tgt.map(i=>U.fly(sv,L,X(i),CY,top[0],top[1],450,{r:6,fill:"var(--gold)",label:"v"+ver[i]})));
  const got=Math.max(...tgt.map(i=>ver[i]));draw(new Set(tgt),got==latest?"var(--teal)":"var(--claret)");
  ui.log(`Read from ${tgt.map(i=>i+1).join(", ")} → newest seen v${got}${got==latest?" ✓ fresh":` ✗ stale (latest is v${latest})`}`,got==latest?"ok":"bad");
  const stale=tgt.filter(i=>ver[i]<got);if(stale.length&&got==latest){stale.forEach(i=>ver[i]=got);L.to(()=>{draw();ui.log(`Read repair: pushed v${got} to replica ${stale.map(i=>i+1).join(", ")}`)},700)}busy=false};
 ui.q("#tr").onclick=()=>{let stale=0;const all=[...Array(n).keys()];for(let t=0;t<1000;t++){const W=new Set(pick(w,all)),R=pick(r,all);if(!R.some(i=>W.has(i)))stale++}
  ui.log(`1,000 trials with n=${n}, w=${w}, r=${r}: ${stale} stale reads (${(stale/10).toFixed(1)}%)`,stale?"bad":"ok")};
 sync();return()=>L.stop();
};

/* ---------- 6a. Partitioning strategies ---------- */
SIMS.partition=el=>{
 const L=U.life(),P=4;let counts,sent=0,t0=1700000000;
 const ui=U.frame(el,{title:"Key-range vs hash partitioning",hint:"Stream keys into 4 partitions. Watch for a hot spot.",
 body:`<div class=grid2><label class=f>Key type<select id=kt><option value=ts>Timestamps (always increasing)</option><option value=uid>Random user IDs</option></select></label><label class=f>Strategy<select id=st><option value=range>Key range</option><option value=hash>Hash of key</option></select></label></div>
 <div style="display:flex;gap:16px;flex-wrap:wrap;margin:8px 0;font-size:15px"><label><input type=checkbox id=cel style="accent-color:var(--claret);width:18px;height:18px"> 60% of writes hit one celebrity key</label><label><input type=checkbox id=sfx style="accent-color:var(--teal);width:18px;height:18px"> Add random 0–9 suffix to celebrity key</label></div>
 <svg viewBox="0 0 560 250" style="width:100%;display:block" id=sv></svg><div class=stat id=out></div>`,
 ctl:`<button class="btn pri" id=go>Stream 80 writes</button><button class="btn" id=rs>Reset counts</button>`});
 const sv=ui.q("#sv"),X=i=>80+i*133;
 const label=i=>{if(ui.q("#st").value=="hash")return`hash ${i*25}–${i*25+24}%`;return ui.q("#kt").value=="ts"?["older","…","recent","now →"][i]:["0–2499","2500–4999","5000–7499","7500–9999"][i]};
 function draw(){const mx=Math.max(1,...counts);let s=`<rect x="240" y="6" width="80" height="28" rx="14" fill="var(--paper2)" stroke="var(--ink)"/><text x="280" y="25" text-anchor="middle" font-size="12.5" font-weight="700">writes</text>`;
  for(let i=0;i<P;i++){const h=150*counts[i]/mx,hot=counts[i]/Math.max(1,sent)>.45&&sent>8;s+=`<rect x="${X(i)-45}" y="70" width="90" height="150" rx="8" fill="var(--bg)" stroke="var(--line)"/><rect x="${X(i)-45}" y="${220-h}" width="90" height="${h}" rx="8" fill="${hot?"var(--claret)":"var(--teal)"}" opacity=".85"/><text x="${X(i)}" y="62" text-anchor="middle" font-size="12.5" font-weight="800">P${i+1}: ${counts[i]}</text><text x="${X(i)}" y="240" text-anchor="middle" font-size="11" style="fill:var(--mute)">${label(i)}</text>`}
  sv.innerHTML=s;const hot=Math.max(...counts)/Math.max(1,sent);ui.q("#out").innerHTML=`<div><small>Writes</small><strong>${sent}</strong></div><div><small>Hottest partition's share</small><strong class="${hot>.4?"badc":"good"}">${Math.round(hot*100)}%</strong></div><div><small>Ideal share</small><strong>25%</strong></div>`}
 function key(i){if(ui.q("#cel").checked&&Math.random()<.6)return ui.q("#sfx").checked?"user:4242_"+Math.floor(Math.random()*10):"user:4242";return ui.q("#kt").value=="ts"?String(t0+i):"user:"+Math.floor(Math.random()*10000)}
 function part(k){if(ui.q("#st").value=="hash")return U.hash(k)%P;if(k.startsWith("user:4242"))return 1;if(ui.q("#kt").value=="ts")return 3;return Math.min(3,Math.floor(parseInt(k.slice(5))/2500))}
 function reset(){counts=new Array(P).fill(0);sent=0;draw()}
 let busy=false;ui.q("#go").onclick=()=>{if(busy)return;busy=true;let i=0,acc=0;const first=key(0);ui.log(`Example key: ${first} → P${part(first)+1}`);
  L.loop(dt=>{acc+=dt;while(acc>40&&i<80){acc-=40;const k=key(sent+i),p=part(k);i++;U.fly(sv,L,280,34,X(p),70,420,{r:4,fill:k.startsWith("user:4242")?"var(--claret)":"var(--gold)"}).then(()=>{counts[p]++;sent++;draw()})}if(i>=80){L.to(()=>{busy=false},500);return false}})};
 ui.q("#rs").onclick=reset;["kt","st","cel","sfx"].forEach(id=>ui.q("#"+id).onchange=()=>{reset();ui.clear()});
 reset();return()=>L.stop();
};

/* ---------- 6b. Rebalancing ---------- */
SIMS.rebalance=el=>{
 const K=240,PN=24,COL=["var(--teal)","var(--claret)","var(--gold)","#4f7fc9","#6f8f2a","#b35c1e","#7b6a63"];
 let N=4,mode="mod",assign=[...Array(PN)].map((_,p)=>p%N),prev=null;
 const keys=[...Array(K)].map((_,i)=>U.hash("key"+i*7919));
 const ui=U.frame(el,{title:"Rebalancing: hash mod N vs a fixed number of partitions",hint:"Each square is a key, coloured by the node that stores it. Outlined squares just moved.",
 body:`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><button class="btn on" id=m1>hash(key) mod N</button><button class="btn" id=m2>Fixed 24 partitions</button></div><div id=g style="display:grid;grid-template-columns:repeat(24,minmax(0,1fr));gap:3px"></div><div class=legend id=lg></div><div class=stat id=st></div>`,
 ctl:`<button class="btn pri" id=add>Add a node</button><button class="btn" id=rm>Remove a node</button>`});
 const nodeOf=k=>mode=="mod"?k%N:assign[k%PN];
 function render(){const cur=keys.map(nodeOf);let moved=0;ui.q("#g").innerHTML=cur.map((n,i)=>{const m=prev&&prev[i]!=n;if(m)moved++;return`<i style="aspect-ratio:1;border-radius:3px;background:${COL[n%COL.length]};${m?"outline:2px solid var(--ink);outline-offset:-1px;animation:pop .5s ease":"opacity:.75"}"></i>`}).join("");
  ui.q("#lg").innerHTML=[...Array(N)].map((_,n)=>`<span style="--c:${COL[n%COL.length]}">node ${n+1}: ${cur.filter(x=>x==n).length} keys</span>`).join("");
  ui.q("#st").innerHTML=`<div><small>Nodes</small><strong>${N}</strong></div><div><small>Keys moved by last change</small><strong class="${prev&&moved/K>.4?"badc":"good"}">${prev?Math.round(moved/K*100)+"%":"–"}</strong></div><div><small>Minimum possible</small><strong>${prev?Math.round(100/Math.max(N,prev.n||N))+"%":"–"}</strong></div>`;
  if(prev)ui.log(`${mode=="mod"?"mod N":"fixed partitions"}: ${moved} of ${K} keys moved (${Math.round(moved/K*100)}%)`,moved/K>.4?"bad":"ok")}
 function change(d){const before=keys.map(nodeOf);before.n=Math.max(N,N+d);if(d>0){if(N>=7)return;N++;const want=Math.floor(PN/N);for(let t=0;t<want;t++){const cnt=[...Array(N-1)].map((_,n)=>assign.filter(a=>a==n).length),donor=cnt.indexOf(Math.max(...cnt));assign[assign.lastIndexOf(donor)]=N-1}}
  else{if(N<=2)return;N--;for(let p=0;p<PN;p++)if(assign[p]==N){const cnt=[...Array(N)].map((_,n)=>assign.filter(a=>a==n).length);assign[p]=cnt.indexOf(Math.min(...cnt))}}
  prev=before;render()}
 ui.q("#add").onclick=()=>change(1);ui.q("#rm").onclick=()=>change(-1);
 const setMode=m=>{mode=m;prev=null;ui.q("#m1").classList.toggle("on",m=="mod");ui.q("#m2").classList.toggle("on",m=="fixed");ui.clear();render()};
 ui.q("#m1").onclick=()=>setMode("mod");ui.q("#m2").onclick=()=>setMode("fixed");render();return()=>{};
};

/* ---------- 7. Isolation level stepper ---------- */
SIMS.isolation=el=>{
 const LV={none:"No isolation",rc:"Read committed",si:"Snapshot isolation",ser:"Serializable"};
 const SC={
 dirty:{t:"Dirty read",db:"balance = 100",steps:[["A","UPDATE balance = 50 (not yet committed)","Row now holds 50, uncommitted."],["B","SELECT balance",{none:["Sees 50 — uncommitted data","bad"],rc:["Sees 100, the last committed value","ok"],si:["Sees 100 from its snapshot","ok"],ser:["Sees 100","ok"]}],["A","ROLLBACK","Balance is back to 100."],["B","Approves a refund based on its read",{none:["Acted on a value that never existed","bad"],rc:["Acted on 100","ok"],si:["Acted on 100","ok"],ser:["Acted on 100","ok"]}]],
  v:{none:[0,"Dirty read: B trusted data that was rolled back."],rc:[1,"Read committed hides uncommitted writes."],si:[1,"Snapshots only contain committed data."],ser:[1,"Serializable includes all weaker guarantees."]}},
 lost:{t:"Lost update",db:"page_views = 10",steps:[["A","SELECT page_views → 10","Reads 10."],["B","SELECT page_views → 10","Reads 10."],["A","UPDATE page_views = 11; COMMIT","Counter = 11."],["B","UPDATE page_views = 11; COMMIT",{none:["Counter = 11. A's increment vanished","bad"],rc:["Counter = 11. A's increment vanished","bad"],si:["Engine detects a concurrent update → B aborts, retries, writes 12","ok"],ser:["Conflict detected → B aborts, retries, writes 12","ok"]}]],
  v:{none:[0,"Lost update. Fix with UPDATE … SET v = v + 1, FOR UPDATE, or compare-and-set."],rc:[0,"Read committed does not prevent lost updates."],si:[1,"Some snapshot-isolation engines detect and abort lost updates (not all do!)."],ser:[1,"Prevented."]}},
 skew:{t:"Read skew",db:"savings = 500, checking = 500",steps:[["A","Backup: SELECT savings → 500","Reads 500."],["B","Transfer 100: savings −100, checking +100; COMMIT","savings = 400, checking = 600"],["A","Backup: SELECT checking",{none:["Reads 600. Backup totals 1,100","bad"],rc:["Reads 600 (committed). Backup totals 1,100","bad"],si:["Reads 500 from its snapshot. Total 1,000","ok"],ser:["Total 1,000","ok"]}]],
  v:{none:[0,"Read skew: money appears from nowhere in the backup."],rc:[0,"Each read is committed, but from different moments."],si:[1,"The whole transaction sees one moment in time."],ser:[1,"Prevented."]}},
 write:{t:"Write skew (meeting room)",db:"bookings for room Banyan, 2pm: none",steps:[["A","SELECT bookings WHERE room = Banyan AND 2pm → 0 rows","Room looks free."],["B","SELECT bookings WHERE room = Banyan AND 2pm → 0 rows","Room looks free."],["A","INSERT booking (Priya, Banyan, 2pm); COMMIT","Committed."],["B","INSERT booking (Tom, Banyan, 2pm); COMMIT",{none:["Committed — room double-booked","bad"],rc:["Committed — room double-booked","bad"],si:["Committed — snapshots don't notice: different rows were written","bad"],ser:["SSI sees B's premise was changed by A → B aborts","ok"]}]],
  v:{none:[0,"Write skew via a phantom."],rc:[0,"Nothing to lock: the conflicting row didn't exist yet."],si:[0,"Snapshot isolation allows write skew."],ser:[1,"Only serializable isolation (or materialised conflicts) catches it."]}}};
 let sc="dirty",lv="none",step=0;
 const ui=U.frame(el,{title:"Two transactions, four isolation levels",hint:"Pick an anomaly and an isolation level, then step through time.",
 body:`<div style="display:flex;gap:6px;flex-wrap:wrap" id=scs>${Object.entries(SC).map(([k,s])=>`<button class=btn data-s=${k}>${s.t}</button>`).join("")}</div>
 <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px" id=lvs>${Object.entries(LV).map(([k,s])=>`<button class=btn data-l=${k}>${s}</button>`).join("")}</div>
 <div class=box style="margin-top:12px"><h5>Initial state</h5><b class=mono id=db></b></div>
 <div id=tl style="display:grid;gap:8px;margin-top:12px"></div><div id=vd style="margin-top:12px"></div>`,
 ctl:`<button class="btn pri" id=nx>Next step</button><button class="btn" id=all>Play all</button><button class="btn" id=rs>Restart</button>`,log:false});
 const L=U.life();
 function render(){const s=SC[sc];ui.q("#db").textContent=s.db;ui.qa("#scs button").forEach(b=>b.classList.toggle("on",b.dataset.s==sc));ui.qa("#lvs button").forEach(b=>b.classList.toggle("on",b.dataset.l==lv));
  ui.q("#tl").innerHTML=s.steps.map(([tx,op,res],i)=>{const shown=i<step,r=typeof res=="string"?[res,""]:res[lv];return`<div style="display:grid;grid-template-columns:28px minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:start;opacity:${shown?1:.3};transition:opacity .3s">
  <b style="color:var(--mute);font-size:13px;padding-top:9px">t${i+1}</b>
  <div class=box style="${tx=="A"?"border-color:var(--teal)":"opacity:.35"}">${tx=="A"?`<h5>Transaction A</h5><span class=mono style="font-size:13px">${op}</span>`:""}</div>
  <div class=box style="${tx=="B"?"border-color:var(--claret)":"opacity:.35"}">${tx=="B"?`<h5>Transaction B</h5><span class=mono style="font-size:13px">${op}</span>`:""}</div>
  ${shown?`<div></div><div style="grid-column:2/4;font-size:14.5px;animation:pop .35s" class="${r[1]=="bad"?"badc":r[1]=="ok"?"good":""}">→ ${r[0]}</div>`:""}</div>`}).join("");
  const done=step>=s.steps.length,v=s.v[lv];ui.q("#vd").innerHTML=done?`<div class="callout ${v[0]?"":"warn"}" style="animation:pop .4s"><b>${v[0]?"Anomaly prevented":"Anomaly occurred"} under ${LV[lv]}</b>${v[1]}</div>`:"";ui.q("#nx").disabled=done}
 ui.qa("#scs button").forEach(b=>b.onclick=()=>{sc=b.dataset.s;step=0;render()});ui.qa("#lvs button").forEach(b=>b.onclick=()=>{lv=b.dataset.l;step=0;render()});
 ui.q("#nx").onclick=()=>{step++;render()};ui.q("#rs").onclick=()=>{step=0;render()};
 ui.q("#all").onclick=async()=>{step=0;render();for(let i=0;i<SC[sc].steps.length;i++){await L.wait(700);step++;render()}};
 render();return()=>L.stop();
};

/* ---------- 8a. Timeouts ---------- */
SIMS.timeout=el=>{
 const L=U.life();let dead=false,deadAt=0,now=0,flagged=0,pings=0;
 const rtt=()=>{let x=40*Math.exp(.5*U.gauss());if(Math.random()<.05)x*=4+Math.random()*10;return x};
 const ui=U.frame(el,{title:"Choosing a timeout",hint:"Pings go out every 400 ms. Replies slower than the timeout look like a dead node.",
 body:`<svg viewBox="0 0 560 150" style="width:100%;display:block" id=sv></svg><label class=f style="margin-top:8px">Timeout <output id=to></output><input type=range id=t min=40 max=1500 step=10 value=150></label><div class=fig style="min-height:150px;margin-top:8px"><svg id=hs></svg></div><div class=stat id=st></div>`,
 ctl:`<button class="btn warn" id=kill>Kill the node</button><button class="btn" id=rev>Revive</button>`});
 const sv=ui.q("#sv"),hs=ui.q("#hs");
 sv.innerHTML=`<rect x="10" y="45" width="100" height="60" rx="10" fill="var(--paper2)" stroke="var(--ink)"/><text x="60" y="80" text-anchor="middle" font-weight="800" font-size="13">monitor</text><rect id=nd x="450" y="45" width="100" height="60" rx="10" fill="var(--bg)" stroke="var(--ink)"/><text x="500" y="80" text-anchor="middle" font-weight="800" font-size="13" id=ndt>node</text><line x1="110" x2="450" y1="75" y2="75" stroke="var(--line)" stroke-dasharray="4 4"/><text x="280" y="140" text-anchor="middle" font-size="12" id=stt style="fill:var(--mute)"></text>`;
 const samp=Array.from({length:3000},rtt);
 function stats(){const T=+ui.q("#t").value;ui.q("#to").textContent=T+" ms";const fp=samp.filter(x=>x>T).length/samp.length;
  ui.q("#st").innerHTML=`<div><small>Healthy replies slower than timeout</small><strong class="${fp>.01?"badc":"good"}">${(fp*100).toFixed(2)}%</strong></div><div><small>False alarms/hour, 100 nodes, 1 check/s</small><strong>${U.fmt(fp*100*3600)}</strong></div><div><small>Time to detect a real crash</small><strong>≈ ${(T/1000+.4).toFixed(2)} s</strong></div>`;
  const W=hs.clientWidth||600,H=hs.clientHeight||150,B=60,mx=600,c=new Array(B).fill(0);samp.forEach(x=>c[Math.min(B-1,Math.floor(x/mx*B))]++);const cm=Math.max(...c);let s="";
  c.forEach((n,i)=>{const h=(H-30)*n/cm,x0=i/B*mx;s+=`<rect x="${10+i*(W-20)/B}" y="${H-20-h}" width="${(W-20)/B-1}" height="${h}" fill="${x0>=T?"var(--claret)":"var(--teal)"}" opacity=".85"/>`});
  const tx=10+Math.min(1,T/mx)*(W-20);s+=`<line x1="${tx}" x2="${tx}" y1="8" y2="${H-20}" stroke="var(--ink)" stroke-width="2"/><text x="${Math.min(W-90,tx+4)}" y="16" font-size="12" font-weight="800">timeout</text><text x="10" y="${H-4}" font-size="11" style="fill:var(--mute)">0 ms</text><text x="${W-10}" y="${H-4}" font-size="11" text-anchor="end" style="fill:var(--mute)">${mx}+ ms</text>`;hs.innerHTML=s}
 ui.q("#t").oninput=stats;const ro=new ResizeObserver(stats);ro.observe(hs);stats();
 function ping(){if(!L.alive)return;const T=+ui.q("#t").value,r=dead?Infinity:rtt(),sc=3,id=++pings;const sent=performance.now();
  U.fly(sv,L,110,68,450,68,Math.min(r,2000)*sc/2,{r:5,fill:"var(--gold)"}).then(()=>{if(dead||r==Infinity)return;U.fly(sv,L,450,82,110,82,r*sc/2,{r:5,fill:"var(--teal)"})});
  L.to(()=>{const t=ui.q("#stt");if(dead){t.textContent=`no reply within timeout → declared dead (${((performance.now()-deadAt)/1000/sc).toFixed(2)} s after crash, in sim time)`;t.style.fill="var(--claret)"}
   else if(r>T){flagged++;t.textContent=`reply took ${Math.round(r)} ms > ${T} ms → wrongly declared dead`;t.style.fill="var(--claret)";ui.log(`False positive: node alive but replied in ${Math.round(r)} ms`,"bad")}
   else{t.textContent=`reply in ${Math.round(r)} ms ✓`;t.style.fill="var(--teal)"}},Math.min(r,T)*sc);
  L.to(ping,1200)}
 ui.q("#kill").onclick=()=>{dead=true;deadAt=performance.now();ui.q("#nd").setAttribute("fill","var(--claret-s)");ui.q("#ndt").textContent="crashed";ui.log("Node crashed. Only the timeout can reveal it.","bad")};
 ui.q("#rev").onclick=()=>{dead=false;ui.q("#nd").setAttribute("fill","var(--bg)");ui.q("#ndt").textContent="node"};
 ping();return()=>{L.stop();ro.disconnect()};
};

/* ---------- 8b. Clock skew + LWW ---------- */
SIMS.clocks=el=>{
 const L=U.life();
 const ui=U.frame(el,{title:"Last-write-wins with skewed clocks",hint:"Client 2 writes 40 ms after Client 1 — and after seeing its value. Which write survives?",
 body:`<label class=f>Node B's clock is off by <output id=so></output><input type=range id=s min=-150 max=150 step=5 value=0></label><svg viewBox="0 0 560 250" style="width:100%;display:block;margin-top:8px" id=sv></svg>`,
 ctl:`<button class="btn pri" id=go>Replay</button>`});
 const sv=ui.q("#sv");let busy=false;
 async function run(){if(busy)return;busy=true;const sk=+ui.q("#s").value;ui.q("#so").textContent=(sk>0?"+":"")+sk+" ms";
  const ta=1000,tb=1040+sk,win=tb>ta?2:1;const X=t=>70+t*4.5;
  let s=`<text x="10" y="20" font-size="12" style="fill:var(--mute)">real time →</text>${[0,20,40,60,80,100].map(t=>`<text x="${X(t)}" y="20" font-size="11" text-anchor="middle" style="fill:var(--mute)">${t}ms</text>`).join("")}
  ${["Node A","Node B","Replica"].map((n,i)=>`<text x="10" y="${64+i*75}" font-size="13" font-weight="800">${n}</text><line x1="${X(0)-10}" x2="${X(100)}" y1="${60+i*75}" y2="${60+i*75}" stroke="var(--line)" stroke-width="2"/>`).join("")}`;
  sv.innerHTML=s;await L.wait(300);
  sv.insertAdjacentHTML("beforeend",`<circle cx="${X(0)}" cy="60" r="7" fill="var(--teal)"/><text x="${X(0)+10}" y="50" font-size="12" font-weight="700">x=1 · ts ${ta}</text>`);
  await U.fly(sv,L,X(0),60,X(20),210,600,{r:6,fill:"var(--teal)",label:"x=1"});sv.insertAdjacentHTML("beforeend",`<circle cx="${X(20)}" cy="210" r="6" fill="var(--teal)"/>`);
  sv.insertAdjacentHTML("beforeend",`<circle cx="${X(40)}" cy="135" r="7" fill="var(--claret)"/><text x="${X(40)+10}" y="125" font-size="12" font-weight="700">x=2 · ts ${tb}${sk?` (clock ${sk>0?"+":""}${sk})`:""}</text>`);
  await U.fly(sv,L,X(40),135,X(60),210,600,{r:6,fill:"var(--claret)",label:"x=2"});
  sv.insertAdjacentHTML("beforeend",`<rect x="${X(64)}" y="192" width="170" height="36" rx="8" fill="${win==2?"var(--teal-s)":"var(--claret-s)"}" stroke="var(--ink)"/><text x="${X(64)+85}" y="215" text-anchor="middle" font-size="13" font-weight="800">kept x=${win} (ts ${Math.max(ta,tb)})</text>`);
  ui.log(win==2?"The later write has the larger timestamp and wins.":`Node B's clock is ${-sk} ms behind, so the causally later x=2 got a smaller timestamp and was silently discarded.`,win==2?"ok":"bad");busy=false}
 ui.q("#s").oninput=()=>{ui.q("#so").textContent=(+ui.q("#s").value>0?"+":"")+ui.q("#s").value+" ms"};ui.q("#s").onchange=run;ui.q("#go").onclick=run;run();return()=>L.stop();
};

/* ---------- 8c. Fencing tokens ---------- */
SIMS.fencing=el=>{
 const L=U.life();
 const ui=U.frame(el,{title:"Process pause + lease expiry, with and without fencing",hint:"Lanes are participants; time flows downward.",
 body:`<label style="display:flex;gap:8px;align-items:center;font-size:15px"><input type=checkbox id=fc checked style="width:20px;height:20px;accent-color:var(--teal)"> Storage checks fencing tokens</label><svg viewBox="0 0 560 360" style="width:100%;display:block;margin-top:8px" id=sv></svg>`,
 ctl:`<button class="btn pri" id=go>Play</button>`});
 const sv=ui.q("#sv"),X=[70,210,350,490],names=["Client 1","Lock service","Client 2","Storage"];
 const arrow=(a,b,y,t,col="var(--ink)")=>`<g style="animation:pop .4s"><line x1="${X[a]}" x2="${X[b]+(b>a?-6:6)}" y1="${y}" y2="${y+14}" stroke="${col}" stroke-width="2" marker-end="url(#ah)"/><text x="${(X[a]+X[b])/2}" y="${y+2}" text-anchor="middle" font-size="12" font-weight="700" style="fill:${col}">${t}</text></g>`;
 let busy=false;
 async function play(){if(busy)return;busy=true;ui.clear();const fence=ui.q("#fc").checked;
  sv.innerHTML=`<defs><marker id=ah viewBox="0 0 10 10" refX=9 refY=5 markerWidth=7 markerHeight=7 orient=auto><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>`+names.map((n,i)=>`<text x="${X[i]}" y="20" text-anchor="middle" font-weight="800" font-size="13">${n}</text><line x1="${X[i]}" x2="${X[i]}" y1="30" y2="350" stroke="var(--line)" stroke-width="2"/>`).join("");
  const add=h=>sv.insertAdjacentHTML("beforeend",h),st=async(h,m,c,ms=800)=>{add(h);if(m)ui.log(m,c);await L.wait(ms)};
  await st(arrow(0,1,45,"acquire lock"),"Client 1 asks for the lock");
  await st(arrow(1,0,72,"OK, token 33, lease 10s","var(--teal)"),"Granted with fencing token 33");
  await st(`<rect x="${X[0]-14}" y="100" width="28" height="140" rx="4" fill="var(--gold-s)" stroke="var(--gold)" style="animation:pop .4s"/><text x="${X[0]+20}" y="175" font-size="12" font-weight="700" style="fill:var(--gold)">GC pause</text>`,"Client 1 freezes in a stop-the-world GC pause…","bad");
  await st(`<text x="${X[1]}" y="135" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--claret)">lease expired</text>`,"Lease expires. The lock service assumes Client 1 is gone.");
  await st(arrow(2,1,150,"acquire lock"),"");await st(arrow(1,2,175,"OK, token 34","var(--teal)"),"Client 2 gets the lock with token 34");
  await st(arrow(2,3,205,"write (token 34)","var(--teal)"),"Client 2 writes; storage now remembers 34","ok");
  await st(`<text x="${X[0]+20}" y="258" font-size="12" font-weight="700">wakes up, thinks it still holds the lock</text>`,"Client 1 resumes — unaware any time passed");
  await st(arrow(0,3,280,"write (token 33)","var(--claret)"),"Zombie write with stale token 33…");
  await st(`<rect x="${X[3]-80}" y="305" width="160" height="34" rx="8" fill="${fence?"var(--teal-s)":"var(--claret-s)"}" stroke="var(--ink)" style="animation:pop .4s"/><text x="${X[3]}" y="327" text-anchor="middle" font-size="13" font-weight="800">${fence?"rejected: 33 < 34":"accepted → data corrupted"}</text>`,fence?"Storage rejects the stale token. Safety preserved.":"Without fencing, two clients both believed they held the lock.",fence?"ok":"bad",10);busy=false}
 ui.q("#go").onclick=play;ui.q("#fc").onchange=play;play();return()=>L.stop();
};

/* ---------- 9a. Lamport clocks ---------- */
SIMS.lamport=el=>{
 const L=U.life();let ev=[],c=[0,0,0],x=80;
 const ui=U.frame(el,{title:"Lamport timestamps",hint:"Create events and messages. Click any event to highlight everything that happened before it.",
 body:`<div style="overflow-x:auto"><svg id=sv height="270" style="display:block"></svg></div><div class=box style="margin-top:8px"><h5>Resulting total order (counter, then process ID)</h5><div class=lane id=ord></div></div>`,
 ctl:`${[1,2,3].map(p=>`<button class=btn data-e=${p}>Event on P${p}</button>`).join("")}${[[1,2],[2,3],[3,1],[1,3],[2,1],[3,2]].map(([a,b])=>`<button class="btn pri" data-m="${a}${b}">P${a}→P${b}</button>`).join("")}<button class="btn warn" id=rs>Reset</button>`});
 const sv=ui.q("#sv"),Y=p=>40+(p-1)*95;let sel=null;
 function past(e){const s=new Set();const st=[e];while(st.length){const v=st.pop();if(s.has(v))continue;s.add(v);if(v.prev)st.push(v.prev);if(v.from)st.push(v.from)}s.delete(e);return s}
 function draw(){const W=Math.max(560,x+60);sv.setAttribute("width",W);sv.setAttribute("viewBox",`0 0 ${W} 270`);const P=sel?past(sel):new Set();
  let s=[1,2,3].map(p=>`<text x="10" y="${Y(p)+5}" font-weight="800" font-size="14">P${p}</text><line x1="45" x2="${W-10}" y1="${Y(p)}" y2="${Y(p)}" stroke="var(--line)" stroke-width="2"/>`).join("");
  ev.forEach(e=>{if(e.from)s+=`<line x1="${e.from.x}" y1="${Y(e.from.p)}" x2="${e.x}" y2="${Y(e.p)}" stroke="${P.has(e.from)||sel==e?"var(--teal)":"var(--mute)"}" stroke-width="1.8" marker-end="url(#am)"/>`});
  s=`<defs><marker id=am viewBox="0 0 10 10" refX=14 refY=5 markerWidth=6 markerHeight=6 orient=auto><path d="M0 0L10 5L0 10z" fill="var(--mute)"/></marker></defs>`+s;
  ev.forEach(e=>{const isS=sel==e,inP=P.has(e);s+=`<g data-id=${e.id} style="cursor:pointer"><circle cx="${e.x}" cy="${Y(e.p)}" r="${isS?11:9}" fill="${isS?"var(--claret)":inP?"var(--teal)":e.kind=="send"?"var(--gold)":"var(--bg)"}" stroke="var(--ink)" stroke-width="1.5"/><text x="${e.x}" y="${Y(e.p)-16}" text-anchor="middle" font-size="12.5" font-weight="800" class=mono>${e.c}</text></g>`});
  sv.innerHTML=s;sv.querySelectorAll("[data-id]").forEach(g=>g.onclick=()=>{const e=ev.find(v=>v.id==+g.dataset.id);sel=sel==e?null:e;draw();if(sel){const n=past(sel).size,con=ev.length-1-n-ev.filter(v=>past(v).has(sel)).length;ui.log(`Event (${sel.c}, P${sel.p}): ${n} events happened before it; ${con} are concurrent with it.`)}});
  ui.q("#ord").innerHTML=[...ev].sort((a,b)=>a.c-b.c||a.p-b.p).map(e=>`<span class="cell ${sel==e?"bad":P.has(e)?"hot":""}">(${e.c},P${e.p})</span>`).join("")}
 const last=p=>[...ev].reverse().find(e=>e.p==p);let id=0;
 function local(p){c[p-1]++;ev.push({id:id++,p,c:c[p-1],x,kind:"local",prev:last(p)});x+=44;draw();ui.log(`P${p} local event → counter ${c[p-1]}`)}
 async function msg(a,b){c[a-1]++;const s={id:id++,p:a,c:c[a-1],x,kind:"send",prev:last(a)};ev.push(s);draw();const sx=x;x+=58;
  await U.fly(sv,L,sx,Y(a),x,Y(b),550,{r:6,fill:"var(--gold)",label:String(s.c)});const before=c[b-1];c[b-1]=Math.max(c[b-1],s.c)+1;
  ev.push({id:id++,p:b,c:c[b-1],x,kind:"recv",from:s,prev:last(b)});x+=44;draw();ui.log(`P${b} receives ${s.c}: max(${before}, ${s.c}) + 1 = ${c[b-1]}`,"ok")}
 ui.qa("[data-e]").forEach(b=>b.onclick=()=>local(+b.dataset.e));ui.qa("[data-m]").forEach(b=>b.onclick=()=>msg(+b.dataset.m[0],+b.dataset.m[1]));
 ui.q("#rs").onclick=()=>{ev=[];c=[0,0,0];x=80;sel=null;ui.clear();draw()};
 (async()=>{local(1);local(1);local(3);await msg(1,2);local(3);await msg(2,3)})();
 return()=>L.stop();
};

/* ---------- 9b. Two-phase commit ---------- */
SIMS.twopc=el=>{
 const L=U.life();
 const ui=U.frame(el,{title:"Two-phase commit",hint:"Phase 1 asks every participant to promise; phase 2 delivers the decision.",
 body:`<div style="display:flex;gap:16px;flex-wrap:wrap;font-size:15px"><label><input type=checkbox id=no style="width:18px;height:18px;accent-color:var(--claret)"> Participant 2 votes NO</label><label><input type=checkbox id=cr style="width:18px;height:18px;accent-color:var(--claret)"> Coordinator crashes after logging its decision</label></div><svg viewBox="0 0 560 290" style="width:100%;display:block;margin-top:8px" id=sv></svg>`,
 ctl:`<button class="btn pri" id=go>Run transaction</button><button class="btn" id=rec disabled>Recover coordinator</button>`});
 const sv=ui.q("#sv"),C=[280,50],PX=[100,280,460],PY=225;let st,co,dec,busy=false;
 function draw(){let s=PX.map(x=>`<line x1="${C[0]}" y1="${C[1]+22}" x2="${x}" y2="${PY-30}" stroke="var(--line)" stroke-width="1.5" stroke-dasharray="4 4"/>`).join("");
  s+=`<rect x="${C[0]-90}" y="${C[1]-24}" width="180" height="48" rx="10" fill="${co=="crashed"?"var(--claret-s)":"var(--paper2)"}" stroke="var(--ink)" stroke-width="1.5"/><text x="${C[0]}" y="${C[1]-3}" text-anchor="middle" font-weight="800" font-size="13">Coordinator${co=="crashed"?" — crashed":""}</text><text x="${C[0]}" y="${C[1]+14}" text-anchor="middle" font-size="11.5" class=mono style="fill:var(--mute)">log: ${dec||"–"}</text>`;
  st.forEach((p,i)=>{const col={idle:"var(--bg)",prepared:"var(--gold-s)",committed:"var(--teal)",aborted:"var(--claret)",doubt:"var(--gold)"}[p];const lock=p=="prepared"||p=="doubt";
   s+=`<rect x="${PX[i]-70}" y="${PY-30}" width="140" height="60" rx="10" fill="${col}" stroke="var(--ink)" stroke-width="1.5"/><text x="${PX[i]}" y="${PY-8}" text-anchor="middle" font-weight="800" font-size="13" style="fill:${p=="committed"||p=="aborted"?"#fff":"var(--ink)"}">Participant ${i+1}</text><text x="${PX[i]}" y="${PY+12}" text-anchor="middle" font-size="12" style="fill:${p=="committed"||p=="aborted"?"#fff":"var(--ink)"}">${p=="doubt"?"IN DOUBT":p}</text>`;
   if(lock)s+=`<g transform="translate(${PX[i]+50},${PY-40})"><path d="M-6 0 v-6 a6 6 0 0 1 12 0 v6" fill="none" stroke="var(--ink)" stroke-width="2"/><rect x="-9" y="0" width="18" height="13" rx="2" fill="var(--ink)"/></g>`});
  sv.innerHTML=s}
 const reset=()=>{st=["idle","idle","idle"];co="ok";dec=null;draw()};
 async function phase2(){const d=dec=="COMMIT";await Promise.all(PX.map((x,i)=>U.fly(sv,L,C[0],C[1]+24,x,PY-30,700,{r:6,fill:d?"var(--teal)":"var(--claret)",label:d?"commit":"abort"}).then(()=>{st[i]=d?"committed":"aborted";draw()})));
  ui.log(d?"All participants committed; locks released.":"All participants rolled back; locks released.",d?"ok":"bad");busy=false}
 ui.q("#go").onclick=async()=>{if(busy)return;busy=true;reset();ui.clear();ui.q("#rec").disabled=true;ui.log("Phase 1: coordinator sends PREPARE");
  await Promise.all(PX.map(x=>U.fly(sv,L,C[0],C[1]+24,x,PY-30,700,{r:6,fill:"var(--gold)",label:"prepare"})));const no=ui.q("#no").checked;
  st=st.map((_,i)=>no&&i==1?"aborted":"prepared");draw();ui.log(no?"Participant 2 can't commit (e.g. constraint violation) and votes NO":"Each participant writes data to disk, takes locks, and promises YES");
  await Promise.all(PX.map((x,i)=>U.fly(sv,L,x,PY-30,C[0],C[1]+24,700,{r:6,fill:no&&i==1?"var(--claret)":"var(--teal)",label:no&&i==1?"no":"yes"})));
  dec=no?"ABORT":"COMMIT";draw();ui.log(`Coordinator writes ${dec} to its log — the point of no return.`,"ok");await L.wait(500);
  if(ui.q("#cr").checked){co="crashed";st=st.map(p=>p=="prepared"?"doubt":p);draw();ui.log("Coordinator crashed before sending the decision. Participants voted yes, so they cannot decide alone: in doubt, holding locks.","bad");ui.q("#rec").disabled=false;return}
  ui.log("Phase 2: coordinator sends the decision");await phase2()};
 ui.q("#rec").onclick=async()=>{ui.q("#rec").disabled=true;co="ok";draw();ui.log(`Coordinator restarts, reads ${dec} from its log, and resends it.`,"ok");await L.wait(400);await phase2()};
 reset();return()=>L.stop();
};

/* ---------- 9c. Raft-style leader election ---------- */
SIMS.raft=el=>{
 const L=U.life(),N=5,HB=700,TR=380;let nodes,msgs,commit,clock=0;
 const ui=U.frame(el,{title:"Consensus: leader election and log replication (Raft-style)",hint:"Click a node to crash or revive it. Rings show each follower's election timer draining.",
 body:`<svg viewBox="0 0 560 330" style="width:100%;display:block" id=sv></svg><div class=stat id=st></div>`,
 ctl:`<button class="btn pri" id=cw>Client write</button><button class="btn warn" id=kl>Crash the leader</button><button class="btn" id=rs>Reset</button>`});
 const sv=ui.q("#sv"),pos=i=>[280+130*Math.sin(i/N*2*Math.PI),165-130*Math.cos(i/N*2*Math.PI)];
 const rto=()=>2200+Math.random()*1800;
 function reset(){nodes=[...Array(N)].map(()=>({role:"follower",term:0,voted:null,timer:rto(),max:0,alive:true,log:0,votes:0,hb:0,match:{}}));nodes.forEach(n=>n.max=n.timer);msgs=[];commit=0;ui.clear();ui.log("All nodes start as followers, waiting for a leader's heartbeat.")}
 const send=(f,t,m)=>{if(nodes[f].alive)msgs.push({f,t,...m,el:0})};
 const majority=Math.floor(N/2)+1;
 function deliver(m){const n=nodes[m.t];if(!n.alive)return;if(m.term>n.term){n.term=m.term;n.role="follower";n.voted=null}
  if(m.type=="vote?"){const ok=m.term==n.term&&(n.voted==null||n.voted==m.f)&&m.log>=n.log;if(ok){n.voted=m.f;n.timer=n.max=rto()}send(m.t,m.f,{type:"vote",term:n.term,ok})}
  else if(m.type=="vote"){if(n.role=="candidate"&&m.term==n.term&&m.ok){n.votes++;if(n.votes>=majority){n.role="leader";n.hb=0;n.match={};ui.log(`Node ${m.t+1} wins term ${n.term} with ${n.votes} votes and becomes leader.`,"ok")}}}
  else if(m.type=="append"){if(m.term>=n.term){n.term=m.term;if(n.role!="follower")n.role="follower";n.timer=n.max=rto();n.log=m.log;commit=Math.max(commit,Math.min(m.commit,n.log))}send(m.t,m.f,{type:"ack",term:n.term,log:n.log})}
  else if(m.type=="ack"){if(n.role=="leader"&&m.term==n.term){n.match[m.f]=m.log;const reps=[n.log,...Object.values(n.match)].sort((a,b)=>b-a);const c=reps[majority-1]||0;if(c>commit){commit=c;ui.log(`Entry ${c} stored on a majority → committed.`,"ok")}}}}
 function step(dt){clock+=dt;nodes.forEach((n,i)=>{if(!n.alive)return;if(n.role=="leader"){n.hb-=dt;if(n.hb<=0){n.hb=HB;nodes.forEach((_,j)=>j!=i&&send(i,j,{type:"append",term:n.term,log:n.log,commit}))}}
  else{n.timer-=dt;if(n.timer<=0){n.role="candidate";n.term++;n.voted=i;n.votes=1;n.timer=n.max=rto();ui.log(`Node ${i+1} timed out → candidate for term ${n.term}, requests votes.`);nodes.forEach((_,j)=>j!=i&&send(i,j,{type:"vote?",term:n.term,log:n.log}))}}});
  msgs.forEach(m=>m.el+=dt);msgs.filter(m=>m.el>=TR).forEach(deliver);msgs=msgs.filter(m=>m.el<TR)}
 function draw(){let s="";for(let i=0;i<N;i++)for(let j=i+1;j<N;j++){const[a,b]=pos(i),[c,d]=pos(j);s+=`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="var(--line)" stroke-width="1"/>`}
  msgs.forEach(m=>{const[a,b]=pos(m.f),[c,d]=pos(m.t),p=m.el/TR,col=m.type=="append"?"var(--teal)":m.type=="ack"?"var(--mute)":m.type=="vote?"?"var(--gold)":m.ok?"var(--teal)":"var(--claret)";s+=`<circle cx="${a+(c-a)*p}" cy="${b+(d-b)*p}" r="${m.type=="ack"?3:5}" fill="${col}"/>`});
  nodes.forEach((n,i)=>{const[x,y]=pos(i),R=34,circ=2*Math.PI*(R+6),f=n.role=="follower"&&n.alive?Math.max(0,n.timer/n.max):0,fill=!n.alive?"var(--claret-s)":n.role=="leader"?"var(--teal)":n.role=="candidate"?"var(--gold)":"var(--bg)",tc=n.alive&&n.role!="follower"?"#fff":"var(--ink)";
   s+=`<g data-i=${i} style="cursor:pointer" opacity="${n.alive?1:.5}"><circle cx="${x}" cy="${y}" r="${R+6}" fill="none" stroke="var(--gold)" stroke-width="4" stroke-dasharray="${circ*f} ${circ}" transform="rotate(-90 ${x} ${y})"/><circle cx="${x}" cy="${y}" r="${R}" fill="${fill}" stroke="var(--ink)" stroke-width="1.5"/>
   <text x="${x}" y="${y-6}" text-anchor="middle" font-size="12.5" font-weight="800" style="fill:${tc}">N${i+1} ${!n.alive?"down":n.role=="leader"?"leader":n.role=="candidate"?"cand.":""}</text><text x="${x}" y="${y+10}" text-anchor="middle" font-size="11" style="fill:${tc}">term ${n.term}</text>
   ${[...Array(Math.min(8,n.log))].map((_,k)=>`<rect x="${x-24+k*6}" y="${y+16}" width="5" height="7" fill="${k<commit?"var(--ink)":"var(--mute)"}" style="${n.role=="leader"&&n.alive?"fill:#fff":""}"/>`).join("")}</g>`});
  sv.innerHTML=s;sv.querySelectorAll("[data-i]").forEach(g=>g.onclick=()=>toggle(+g.dataset.i));
  const ld=nodes.findIndex(n=>n.alive&&n.role=="leader"),alive=nodes.filter(n=>n.alive).length;
  ui.q("#st").innerHTML=`<div><small>Leader</small><strong>${ld>=0?"N"+(ld+1):"none"}</strong></div><div><small>Highest term</small><strong>${Math.max(...nodes.map(n=>n.term))}</strong></div><div><small>Nodes alive</small><strong class="${alive<majority?"badc":""}">${alive} / ${N}</strong></div><div><small>Committed entries</small><strong>${commit}</strong></div>`}
 function toggle(i){const n=nodes[i];n.alive=!n.alive;if(n.alive){n.role="follower";n.timer=n.max=rto();ui.log(`Node ${i+1} restarts as a follower.`)}else{ui.log(`Node ${i+1} crashed.`,"bad");if(nodes.filter(x=>x.alive).length<majority)ui.log("No majority alive: no leader can be elected, the cluster stops making progress (but stays safe).","bad")}}
 ui.q("#cw").onclick=()=>{const ld=nodes.find(n=>n.alive&&n.role=="leader");if(!ld){ui.log("No leader right now — write rejected. Try again shortly.","bad");return}ld.log++;ui.log(`Leader appends entry ${ld.log}; replicates with next heartbeat.`)};
 ui.q("#kl").onclick=()=>{const i=nodes.findIndex(n=>n.alive&&n.role=="leader");if(i>=0)toggle(i);else ui.log("No leader to crash yet.")};ui.q("#rs").onclick=reset;
 reset();L.loop(dt=>{step(dt);draw()});return()=>L.stop();
};
