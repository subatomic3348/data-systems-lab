{
const $=s=>document.querySelector(s),main=$("#main"),side=$("#side");
const KEY="dsl-progress-v1";
let prog;try{prog=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){prog={}}
prog.quiz=prog.quiz||{};prog.mis=prog.mis||{};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(prog))}catch(e){}};
const esc=U.esc,partOf=n=>PARTS.find(p=>p.chs.includes(n));
const isDone=c=>(prog.quiz[c.n]||0)>=Math.ceil(c.quiz.length*.67)||c.missions.every((_,i)=>prog.mis[c.n+"-"+i]);
const chProg=c=>{const m=c.missions.filter((_,i)=>prog.mis[c.n+"-"+i]).length,q=prog.quiz[c.n]||0;return(m/c.missions.length*.5+q/c.quiz.length*.5)};
const ring=f=>`<svg class=ring width="30" height="30" viewBox="0 0 30 30" aria-label="${Math.round(f*100)}% complete"><circle cx="15" cy="15" r="12" fill="none" stroke="var(--line)" stroke-width="3"/><circle cx="15" cy="15" r="12" fill="none" stroke="var(--teal)" stroke-width="3" stroke-dasharray="${75.4*f} 76" transform="rotate(-90 15 15)" stroke-linecap="round"/></svg>`;
let destroyers=[],io=null;
function cleanup(){destroyers.forEach(d=>{try{d&&d()}catch(e){}});destroyers=[];if(io){io.disconnect();io=null}}

function renderSide(cur){side.innerHTML=PARTS.map(p=>`<h4>Part ${p.n} · ${p.title}</h4>${p.chs.map(n=>{const c=CH[n-1];return`<a href="#ch-${n}" ${cur==n?'aria-current="page"':""}><b>${n}</b><span>${c.short}</span><i class="dot ${isDone(c)?"done":""}"></i></a>`}).join("")}`).join("");
 $("#meter").style.width=(CH.filter(isDone).length/CH.length*100)+"%";
 document.querySelectorAll(".top nav a").forEach(a=>a.toggleAttribute("aria-current",a.dataset.r==(cur||location.hash.slice(1)||"home")));
 document.querySelectorAll(".top nav a[aria-current]").forEach(a=>a.setAttribute("aria-current","page"))}

function mountLazy(){io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const t=e.target;io.unobserve(t);
  if(t.dataset.viz&&SIMS[t.dataset.viz]){try{destroyers.push(SIMS[t.dataset.viz](t))}catch(err){t.innerHTML=`<p class=badc>This lab failed to load: ${esc(err.message)}</p>`;console.error(err)}}
  if(t.classList.contains("reveal"))t.classList.add("in")}),{rootMargin:"250px 0px"});
 document.querySelectorAll("[data-viz],.reveal").forEach(n=>io.observe(n))}

/* ---------------- HOME ---------------- */
const MAP={1:[80,235],2:[230,100],3:[230,235],4:[230,370],5:[395,100],6:[395,235],7:[395,370],8:[555,75],9:[555,185],10:[555,295],11:[555,405]};
const WIRES=[[1,2],[1,3],[1,4],[3,5],[3,6],[3,7],[4,5],[5,8],[6,9],[7,9],[6,10],[5,11],[2,3]];
const LBL={1:["Reliable","& scalable"],2:["Data","models"],3:["Storage","engines"],4:["Encoding","& schemas"],5:["Replication",""],6:["Partitioning",""],7:["Transactions",""],8:["Networks","& clocks"],9:["Consensus",""],10:["Batch","jobs"],11:["Streams",""]};
function home(){
 const last=prog.last&&CH[prog.last-1];
 const wires=WIRES.map(([a,b],i)=>{const[x1,y1]=MAP[a],[x2,y2]=MAP[b],mx=(x1+x2)/2;return`<path id=w${i} class=wire d="M${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}"/>`}).join("");
 const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const packets=reduce?"":WIRES.map((_,i)=>`<circle r="4.5" fill="${i%3==0?"var(--claret)":i%3==1?"var(--teal)":"var(--gold)"}"><animateMotion dur="${2.6+(i%4)*.6}s" begin="${(i*.37)%2.4}s" repeatCount="indefinite"><mpath href="#w${i}"/></animateMotion></circle>`).join("");
 const nodes=Object.entries(MAP).map(([n,[x,y]])=>`<g class=node tabindex=0 role=link aria-label="Chapter ${n}: ${CH[n-1].title}" data-go="${n}"><rect x="${x-62}" y="${y-26}" width="124" height="52" rx="10"/><text class=n x="${x-52}" y="${y-8}">${n}</text><text x="${x}" y="${y+(LBL[n][1]?-1:5)}" text-anchor="middle">${LBL[n][0]}</text>${LBL[n][1]?`<text x="${x}" y="${y+15}" text-anchor="middle">${LBL[n][1]}</text>`:""}</g>`).join("");
 main.innerHTML=`
 <section class="band"><div class="wide hero">
  <div><h1>See how data systems actually work.</h1>
  <p class=lede>A hands-on companion to <i>Designing Data-Intensive Applications</i>. Every chapter becomes plain-language notes, machines you can poke, missions to complete and a quiz to check yourself.</p>
  <div class=cta>${last?`<a class="btn pri" href="#ch-${last.n}">Resume chapter ${last.n}</a><a class=btn href="#ch-1">Start from chapter 1</a>`:`<a class="btn pri" href="#ch-1">Start with chapter 1</a><a class=btn href="#practice">Practice hub</a>`}</div>
  <div class=stat style="margin-top:22px;max-width:440px"><div><small>Chapters</small><strong>11</strong></div><div><small>Live labs</small><strong>${CH.reduce((a,c)=>a+c.sections.filter(s=>s.viz).length,0)}</strong></div><div><small>Quiz questions</small><strong>${CH.reduce((a,c)=>a+c.quiz.length,0)}</strong></div></div></div>
  <div class=map><svg viewBox="0 0 640 470" aria-label="System map: click a component to open its chapter">${wires}${packets}${nodes}</svg></div>
 </div></section>
 <section class="band" style="padding-top:0"><div class=wide><h2 style="font-size:26px">Every chapter runs the same loop</h2><div class=how>
  <div><h3>Read</h3><p>Short concept notes in plain language, each building on the last.</p></div>
  <div><h3>Watch</h3><p>Animated machines show the mechanism moving, step by step.</p></div>
  <div><h3>Do</h3><p>Missions ask you to break things on purpose and explain what happened.</p></div>
  <div><h3>Test</h3><p>A quiz with explanations. Pass it and the chapter turns teal.</p></div></div></div></section>
 <section class="band" style="background:var(--paper2)"><div class="wide parts">${PARTS.map(p=>`<div class=part><span class=k>Part ${p.n}</span><h3>${p.title}</h3><p>${p.blurb}</p>${p.chs.map(n=>{const c=CH[n-1];return`<a class=ch href="#ch-${n}"><b>${n}</b><span>${c.short}<small>${c.sections.length} concepts · ${c.sections.filter(s=>s.viz).length} labs</small></span>${ring(chProg(c))}</a>`}).join("")}</div>`).join("")}</div></section>
 <footer>A personal study companion. Explanations and simulations here are original summaries; the book itself, by Martin Kleppmann (O'Reilly), has the full depth, references and nuance.</footer>`;
 main.querySelectorAll("[data-go]").forEach(g=>{const go=()=>location.hash="ch-"+g.dataset.go;g.addEventListener("click",go);g.addEventListener("keydown",e=>{if(e.key=="Enter"||e.key==" "){e.preventDefault();go()}})});
}

/* ---------------- QUIZ ---------------- */
function quizHTML(qs,id){return`<div class=quiz data-quiz="${id}">${qs.map((q,i)=>`<div class=q data-i=${i}><p>${i+1}. ${esc(q.q)}</p><div class=opts>${q.o.map((o,j)=>`<button class=o data-j=${j}>${esc(o)}</button>`).join("")}</div><div class=why>${esc(q.w)}</div></div>`).join("")}<div class=score aria-live=polite></div></div>`}
function bindQuiz(root,qs,onDone){let right=0,ans=0;const sc=root.querySelector(".score");
 root.querySelectorAll(".q").forEach(qe=>{const q=qs[+qe.dataset.i];qe.querySelectorAll(".o").forEach(b=>b.onclick=()=>{if(qe.classList.contains("done"))return;qe.classList.add("done");ans++;const j=+b.dataset.j;
  qe.querySelectorAll(".o")[q.a].classList.add("right");if(j==q.a)right++;else b.classList.add("wrong");
  sc.textContent=`${right} / ${ans} correct${ans==qs.length?` — ${right>=Math.ceil(qs.length*.67)?"chapter mastered":"review the explanations and retry"}`:""}`;if(ans==qs.length&&onDone)onDone(right)})})}

/* ---------------- CHAPTER ---------------- */
function chapter(n){const c=CH[n-1];if(!c)return home();prog.last=n;save();const p=partOf(n),labs=c.sections.filter(s=>s.viz).length;
 main.innerHTML=`<header class="chead band"><div class=wrap><div class=k>Part ${p.n} · ${p.title} · Chapter ${n}</div><h1>${c.title}</h1><p>${c.idea}</p><div class=modes><span>${c.sections.length} concepts</span><span>${labs} live labs</span><span>${c.missions.length} missions</span><span>${c.quiz.length}-question quiz</span></div></div><div class=num aria-hidden=true>${n}</div></header>
 <nav class=toc aria-label="On this page">${c.sections.map((s,i)=>`<a href="#ch-${n}" data-to="s-${s.id}">${i+1}. ${s.h.split(":")[0]}</a>`).join("")}<a href="#ch-${n}" data-to="takeaways">Takeaways</a><a href="#ch-${n}" data-to="missions">Missions</a><a href="#ch-${n}" data-to="quiz">Quiz</a></nav>
 ${c.sections.map((s,i)=>`<section class="sec reveal" id="s-${s.id}"><div class=wrap><h2><small>Concept ${i+1} of ${c.sections.length}${s.viz?" · has a live lab":""}</small>${s.h}</h2><div class=prose>${s.b}</div>${s.viz?`<div data-viz="${s.viz}" style="min-height:200px"></div>`:""}</div></section>`).join("")}
 <section class=sec id=takeaways><div class=wrap><h2><small>Remember</small>Four things to take away</h2><div class=take>${c.take.map(t=>`<div>${t}</div>`).join("")}</div></div></section>
 <section class=sec id=missions><div class=wrap><h2><small>Hands-on</small>Missions</h2><p style="color:var(--mute);margin:0 0 12px">Use the labs above. Tick each one off when you can explain the result in your own words.</p><ul class=missions>${c.missions.map((m,i)=>`<li><label><input type=checkbox data-m="${n}-${i}" ${prog.mis[n+"-"+i]?"checked":""}><span>${m}</span></label></li>`).join("")}</ul></div></section>
 <section class=sec id=quiz><div class=wrap><h2><small>Check yourself${prog.quiz[n]!=null?` · best so far ${prog.quiz[n]}/${c.quiz.length}`:""}</small>Chapter quiz</h2>${quizHTML(c.quiz,n)}<button class=btn id=rq style="margin-top:12px">Retry quiz</button>
 <div class=pager>${n>1?`<a href="#ch-${n-1}"><small>Previous</small><b>${n-1}. ${CH[n-2].short}</b></a>`:`<a href="#home"><small>Back</small><b>Home</b></a>`}${n<CH.length?`<a class=next href="#ch-${n+1}"><small>Next</small><b>${n+1}. ${CH[n].short}</b></a>`:`<a class=next href="#practice"><small>Next</small><b>Practice hub</b></a>`}</div></div></section>`;
 main.querySelectorAll("[data-to]").forEach(a=>a.onclick=e=>{e.preventDefault();document.getElementById(a.dataset.to).scrollIntoView({behavior:"smooth"})});
 main.querySelectorAll("[data-m]").forEach(cb=>cb.onchange=()=>{prog.mis[cb.dataset.m]=cb.checked;save();renderSide(n)});
 const bq=()=>bindQuiz(main.querySelector("[data-quiz]"),c.quiz,r=>{prog.quiz[n]=Math.max(prog.quiz[n]||0,r);save();renderSide(n)});bq();
 $("#rq").onclick=()=>{const old=main.querySelector("[data-quiz]");old.outerHTML=quizHTML(c.quiz,n);bq()};
 const links=[...main.querySelectorAll(".toc a")];const so=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){links.forEach(l=>l.classList.toggle("active",l.dataset.to==e.target.id));const a=links.find(l=>l.dataset.to==e.target.id);if(a)a.scrollIntoView({block:"nearest",inline:"center"})}}),{rootMargin:"-40% 0px -55% 0px"});
 main.querySelectorAll(".sec").forEach(s=>so.observe(s));destroyers.push(()=>so.disconnect());
 mountLazy()}

/* ---------------- PRACTICE ---------------- */
function practice(){const all=CH.flatMap(c=>c.quiz.map(q=>({...q,ch:c.n}))),cards=CH.flatMap(c=>c.gloss.map(([t,d])=>({t,d,ch:c.n})));let ci=0,deck=[...cards];
 main.innerHTML=`<section class=band><div class=wrap><h1 style="font-size:clamp(32px,4.5vw,48px)">Practice hub</h1><p style="color:var(--mute);font-size:18px;max-width:36em">Mix chapters together: a random quiz, flashcards for every key term, and design scenarios that make you combine ideas.</p></div></section>
 <section class=band style="padding-top:0"><div class=wrap><h2 style="font-size:28px;margin-bottom:12px">Flashcards</h2><p style="color:var(--mute);margin:0">Tap the card to flip it. Arrow keys work too.</p>
 <div class=flash><div class=card id=fc tabindex=0 role=button aria-label="Flip card"><div class="face front" id=ff></div><div class="face back" id=fb></div></div></div>
 <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class=btn id=fp>Previous</button><button class="btn pri" id=fn>Next</button><button class=btn id=fs>Shuffle</button><span id=fi style="color:var(--mute);font-size:14px"></span></div></div></section>
 <section class=band style="background:var(--paper2)"><div class=wrap><h2 style="font-size:28px;margin-bottom:12px">Mixed quiz</h2><div id=mq></div><button class="btn pri" id=nq style="margin-top:14px">New random set</button></div></section>
 <section class=band><div class=wrap><h2 style="font-size:28px;margin-bottom:6px">Design scenarios</h2><p style="color:var(--mute);margin:0 0 16px">Sketch your answer first — storage, replication, partitioning, consistency — then compare.</p><div style="display:grid;gap:12px">${SCENARIOS.map(s=>`<div class=scen><h3>${s.t}</h3><p style="margin:0">${s.q}</p><details><summary>Show one good answer</summary><p style="margin:8px 0 0">${s.a}</p></details></div>`).join("")}</div></div></section>`;
 const show=()=>{const c=deck[ci];$("#fc").classList.remove("flip");$("#ff").textContent=c.t;$("#fb").innerHTML=`<div>${esc(c.d)}<br><small style="opacity:.7">Chapter ${c.ch}</small></div>`;$("#fi").textContent=`${ci+1} / ${deck.length}`};
 $("#fc").onclick=()=>$("#fc").classList.toggle("flip");$("#fn").onclick=()=>{ci=(ci+1)%deck.length;show()};$("#fp").onclick=()=>{ci=(ci-1+deck.length)%deck.length;show()};$("#fs").onclick=()=>{deck.sort(()=>Math.random()-.5);ci=0;show()};
 const kd=e=>{if(e.target.tagName=="INPUT")return;if(e.key=="ArrowRight")$("#fn").click();if(e.key=="ArrowLeft")$("#fp").click();if(e.key==" "&&document.activeElement==$("#fc")){e.preventDefault();$("#fc").click()}};document.addEventListener("keydown",kd);destroyers.push(()=>document.removeEventListener("keydown",kd));
 const nq=()=>{const qs=[...all].sort(()=>Math.random()-.5).slice(0,10);$("#mq").innerHTML=quizHTML(qs.map(q=>({...q,q:`[Ch ${q.ch}] ${q.q}`})),"mix");bindQuiz($("#mq .quiz"),qs)};
 $("#nq").onclick=nq;nq();show()}

/* ---------------- GLOSSARY ---------------- */
function glossary(){const terms=CH.flatMap(c=>c.gloss.map(([t,d])=>({t,d,ch:c.n}))).sort((a,b)=>a.t.localeCompare(b.t));
 main.innerHTML=`<section class=band><div class=wrap><h1 style="font-size:clamp(32px,4.5vw,48px)">Glossary</h1><p style="color:var(--mute);font-size:18px">${terms.length} terms across all chapters.</p><input type=text id=gq placeholder="Filter terms… e.g. quorum" aria-label="Filter glossary" style="width:100%;max-width:480px;margin:12px 0 20px"><div class=gl id=gl></div></div></section>`;
 const r=()=>{const q=$("#gq").value.toLowerCase();const f=terms.filter(t=>(t.t+" "+t.d).toLowerCase().includes(q));$("#gl").innerHTML=f.map(t=>`<div><b>${esc(t.t)}</b><span>${esc(t.d)} <a href="#ch-${t.ch}">Chapter ${t.ch}</a></span></div>`).join("")||"<p>No matching terms.</p>"};
 $("#gq").oninput=r;r()}

/* ---------------- ROUTER ---------------- */
function route(){cleanup();const h=location.hash.slice(1)||"home",m=h.match(/^ch-(\d+)$/);
 if(m){chapter(+m[1]);renderSide(+m[1])}else if(h=="practice"){practice();renderSide()}else if(h=="glossary"){glossary();renderSide()}else{home();renderSide()}
 window.scrollTo(0,0);document.title=m?`Ch ${m[1]} · Data Systems Lab`:"Data Systems Lab"}
addEventListener("hashchange",route);route();
}
