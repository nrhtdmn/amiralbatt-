'use strict';
const $=s=>document.querySelector(s),KEY='amiralbatti.v1',VER='1.1.1',N=10,L='ABCDEFGHIJ',PAL=['#22d3ee','#f59e0b','#a78bfa','#34d399','#f472b6','#f87171'];
const SHIPS=[['Uçak Gemisi',5],['Zırhlı',4],['Kruvazör',3],['Kruvazör',3],['Denizaltı',2],['Muhrip',1]];
const def=()=>({players:[],games:[],set:{sound:true,touch:true},tour:null,cur:null,saved:null});
const load=()=>{try{const d={...def(),...JSON.parse(localStorage.getItem(KEY))},r=d.cur&&d.cur.res;if(r&&!r.list)d.cur.res={i:r.i,list:[{t:r.t,r:r.r,n:r.n||'',el:!!r.el}]};return d}catch(e){return def()}};
let db=load(),view=db.cur?'game':'menu',ui={pass:true,n:2,sel:[],rounds:3};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Tarayıcı depolaması dolu veya kapalı: kayıt yapılamadı.')}};
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const coord=i=>L[i%N]+(~~(i/N)+1),alive=g=>g.pids.filter(i=>!g.out.includes(i)),pct=x=>x.toFixed(0)+'%';
const nm=(id,g)=>(g&&g.names&&g.names[id])||(db.players.find(p=>p.id===id)||{}).name||'?';
const fd=ms=>{const s=Math.round(ms/1000);return ~~(s/60)+':'+String(s%60).padStart(2,'0')};
let ac;const beep=(f,d=.12,t='sine',w=0)=>setTimeout(()=>{if(!db.set.sound)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.type=t;o.frequency.value=f;g.gain.value=.07;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}},w);
const SND={ISKA:()=>beep(200,.18),VURULDU:()=>beep(520,.2,'square'),BATTI:()=>{beep(300,.2,'sawtooth');beep(150,.5,'sawtooth',200)},WIN:()=>[523,659,784,1047].forEach((f,i)=>beep(f,.25,'triangle',i*180))};
function toast(m){const t=$('#toast');t.textContent=m;t.className='show';clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='',2000)}
/* ---- istatistik ---- */
function stats(pid){const s={g:0,w:0,s:0,h:0,k:0,best:0,vs:{}};let run=0;
 [...db.games].reverse().forEach(g=>{if(!g.pids.includes(pid))return;const x=g.st[pid];s.g++;s.s+=x.s;s.h+=x.h;s.k+=x.k;
  if(g.win===pid){s.w++;run++;s.best=Math.max(s.best,run);g.pids.forEach(o=>o!==pid&&(s.vs[o]=(s.vs[o]||0)+1))}else run=0});
 s.l=s.g-s.w;s.acc=s.s?s.h/s.s*100:0;s.wr=s.g?s.w/s.g*100:0;return s}
const BADGES=[['İlk Zafer','İlk oyununu kazan',s=>s.w>=1],['Keskin Nişancı','%70 isabet (en az 20 atış)',s=>s.s>=20&&s.acc>=70],['Amiral','10 oyun kazan',s=>s.w>=10],['Filo Avcısı','25 gemi batır',s=>s.k>=25],['Yenilmez','Art arda 5 oyun kazan',s=>s.best>=5],['Denizlerin Hâkimi','50 oyun kazan',s=>s.w>=50]];
const leaders=()=>db.players.map(p=>({p,s:stats(p.id)})).filter(x=>x.s.g).sort((a,b)=>b.s.w-a.s.w||b.s.acc-a.s.acc);
function tourRows(t){const gs=t.games.map(id=>db.games.find(g=>g.id===id)).filter(Boolean);
 return t.pids.map(id=>{let w=0,k=0,s=0,h=0,p=0;gs.forEach(g=>{const x=g.st[id]||{s:0,h:0,k:0};s+=x.s;h+=x.h;k+=x.k;if(g.win===id)w++;p+=(g.win===id?3:0)+x.k+(x.s?x.h/x.s*10:0)});
  return{id,w,k,s,h,acc:s?h/s*100:0,p:Math.round(p*10)/10}}).sort((a,b)=>b.p-a.p||b.w-a.w||b.acc-a.acc)}
/* ---- oyun motoru ---- */
const cellsOf=(r,c,len,h)=>Array.from({length:len},(_,i)=>h?[r,c+i]:[r+i,c]);
function valid(ships,cs){
 if(cs.some(([r,c])=>r<0||c<0||r>=N||c>=N))return 'Gemi tahtanın dışına taşıyor';
 const occ=new Set(ships.flatMap(s=>s.cells));
 for(const[r,c]of cs){if(occ.has(r*N+c))return 'Başka bir gemiyle çakışıyor';
  if(!db.set.touch)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const y=r+a,x=c+b;if(y>=0&&x>=0&&y<N&&x<N&&occ.has(y*N+x))return 'Gemiler birbirine değemez'}}
 return ''}
function randomFleet(){for(let t=0;t<300;t++){const ships=[];let ok=true;
 for(const[n,len]of SHIPS){let p=false;for(let k=0;k<200&&!p;k++){const h=Math.random()<.5,cs=cellsOf(~~(Math.random()*N),~~(Math.random()*N),len,h);if(!valid(ships,cs)){ships.push({n,len,cells:cs.map(([a,b])=>a*N+b),hits:0});p=true}}if(!p){ok=false;break}}
 if(ok)return ships}return[]}
function newGame(pids,tid){const ps=pids.map(id=>db.players.find(p=>p.id===id));
 db.cur={id:uid(),pids:[...pids],names:Object.fromEntries(ps.map(p=>[p.id,p.name])),colors:Object.fromEntries(ps.map(p=>[p.id,p.color])),b:{},phase:'place',pi:0,turn:0,t0:Date.now(),st:{},out:[],tid:tid||null,log:[],res:null,over:false};
 pids.forEach(i=>{db.cur.b[i]={ships:[],shots:{}};db.cur.st[i]={s:0,h:0,k:0}});view='game';ui={pass:true};save();render()}
function place(i){const g=db.cur,bd=g.b[g.pids[g.pi]],k=bd.ships.length;if(k>=SHIPS.length)return;
 const[n,len]=SHIPS[k],cs=cellsOf(~~(i/N),i%N,len,!ui.vert),e=valid(bd.ships,cs);if(e)return toast(e);
 bd.ships.push({n,len,cells:cs.map(([a,b])=>a*N+b),hits:0});save();render()}
function fire(i){const g=db.cur,me=g.pids[g.turn],S=g.st[me];if(g.res)return;const list=[];
 for(const t of alive(g).filter(x=>x!==me)){const bd=g.b[t];if(bd.shots[i])continue;
  const sh=bd.ships.find(s=>s.cells.includes(i));let r='ISKA';S.s++;
  if(sh){sh.hits++;S.h++;r='VURULDU';if(sh.hits===sh.len){r='BATTI';S.k++}}
  bd.shots[i]={by:me,hit:!!sh};list.push({t,r,n:r==='BATTI'?sh.n:'',el:false});g.log.unshift({by:me,t,i,r})}
 if(!list.length)return;
 list.forEach(x=>{if(g.b[x.t].ships.every(s=>s.hits===s.len)){g.out.push(x.t);x.el=true}});
 g.res={i,list};g.over=alive(g).length<2;g.log=g.log.slice(0,30);
 SND[list.some(x=>x.r==='BATTI')?'BATTI':list.some(x=>x.r==='VURULDU')?'VURULDU':'ISKA']();save();render()}
function nextTurn(){const g=db.cur;g.res=null;do{g.turn=(g.turn+1)%g.pids.length}while(g.out.includes(g.pids[g.turn]));ui={pass:true};save();render()}
function finish(){const g=db.cur,w=alive(g)[0],rec={id:g.id,date:Date.now(),dur:Date.now()-g.t0,pids:g.pids,names:g.names,win:w,st:g.st,out:g.out,tid:g.tid};
 db.games.unshift(rec);if(g.tid&&db.tour&&db.tour.id===g.tid)db.tour.games.push(rec.id);
 db.cur=null;save();ui={last:rec};view='win';SND.WIN();render()}
/* ---- görünümler ---- */
const passScr=(t,s,b)=>`<div class="card pass"><div class="big">🔒</div><h2>${t}</h2><p>${s}</p><button class="btn pri" data-a="ready">${b}</button></div>`;
function grid(bd,mode,opp){const g=db.cur||{},dis=mode==='view'||(mode==='att'&&g.res),live=(opp||[]).filter(t=>!g.out.includes(t));let h='<div class="grid"><i></i>'+[...L].map(l=>`<b>${l}</b>`).join('');
 for(let r=0;r<N;r++){h+=`<b>${r+1}</b>`;for(let c=0;c<N;c++){const i=r*N+c;let cl='c',t='',off=dis;
  if(mode==='att'){let hit=0,miss=0,sk=false;
   opp.forEach(o=>{const b=g.b[o],x=b.shots[i];if(!x)return;if(x.hit){hit++;const sh=b.ships.find(s=>s.cells.includes(i));if(sh&&sh.hits===sh.len)sk=true}else miss++});
   if(hit){cl+=sk?' s':' h';t=(sk?'▣':'✖')+(hit>1?hit:'')}else if(miss){cl+=' m';t='•'}
   if(live.length&&live.every(o=>g.b[o].shots[i]))off=true;
   if(g.res&&g.res.i===i)cl+=' new'}
  else{const x=bd.shots[i],sh=bd.ships.find(s=>s.cells.includes(i));if(sh)cl+=' ship';if(x){if(x.hit){const sk=sh&&sh.hits===sh.len;cl+=sk?' s':' h';t=sk?'▣':'✖'}else{cl+=' m';t='•'}}}
  h+=`<button class="${cl}" data-a="cell" data-v="${i}" aria-label="${coord(i)}" ${off?'disabled':''}>${t}</button>`}}
 return h+'</div>'}
const pickUI=()=>`<div class="seg">${[2,3,4].map(n=>`<button class="btn ${ui.n===n?'pri':''}" data-a="n" data-v="${n}">${n} Oyuncu</button>`).join('')}</div>${db.players.length?db.players.map(p=>`<button class="row ${ui.sel.includes(p.id)?'on':''}" data-a="pick" data-v="${p.id}"><i style="background:${p.color}"></i><span>${esc(p.name)}</span>${ui.sel.includes(p.id)?'✔':''}</button>`).join(''):'<p class="mu">Önce Oyuncular bölümünden oyuncu ekleyin.</p>'}`;
const M=[['new','🚢 Yeni Oyun'],['tour','🏆 Turnuva'],['players','👥 Oyuncular'],['stats','📊 İstatistikler'],['badges','🎖 Başarılar'],['hist','📜 Oyun Geçmişi'],['rules','📖 Oyun Kuralları'],['set','⚙ Ayarlar'],['about','ℹ Hakkında']];
const RULES=[['Amiral Battı nedir?','Gizli deniz haritasındaki gemileri tahmin ederek batırmaya çalıştığınız bir strateji oyunudur.'],['Oyunun amacı','Rakiplerin tüm gemilerini batırıp ayakta kalan son oyuncu olmak.'],['Kaç kişiyle oynanır?','2, 3 veya 4 kişi aynı cihazda sırayla oynar.'],['Gemiler nelerdir?',SHIPS.map(s=>`${s[0]} (${s[1]} kare)`).join(', ')+'. Herkesin kendi 10×10 haritası ve filosu vardır.'],['Gemiler nasıl yerleştirilir?','Sırası gelen oyuncu haritaya dokunur; dokunulan kare geminin ilk karesi olur. Yön düğmesi yatay/dikey seçer. 🎲 Rastgele tek tuşla dizer, sonra elle değiştirebilirsiniz. Gemiler üst üste binemez, haritadan taşamaz.'],['Oyun nasıl başlar?','Herkes filosunu gizlice yerleştirince ilk oyuncu başlar. Her sırada tek atış yapılır, sonra cihaz sıradaki oyuncuya devredilir.'],['Nasıl atış yapılır?','Radardaki bir kareye dokunun (ör. C5). Atış, hayatta kalan TÜM rakiplerin haritasında aynı koordinata gider; hangisinde gemi varsa o vurulur. Bir rakibin haritasında vurulmuş kare o rakip için tekrar vurulmaz; kareye ✖2 gibi bir işaret görünürse iki rakipte isabet var demektir.'],['Iska ne demektir?','Atış boş denize düştü. Karede • işareti görünür.'],['Vuruldu ne demektir?','Bir gemiye isabet ettiniz. Karede ✖ işareti görünür.'],['Gemi nasıl batar?','Geminin tüm kareleri vurulunca BATTI denir ve kareler ▣ ile işaretlenir.'],['Oyun nasıl kazanılır?','Tüm gemileri batan oyuncu elenir. Hayatta kalan son oyuncu kazanır.'],['3 ve 4 kişilik oyun','Her atış tüm rakipleri aynı anda tarar; aynı atışta birden fazla rakibi vurabilir veya eleyebilirsiniz. Elenen oyuncu atış almaz ve sırası atlanır.']];
const V={};
V.menu=()=>{const l=leaders()[0],g=db.games[0];return `<h1 class="logo">⚓ AMİRAL BATTI</h1><div class="card info"><div><small>Toplam oyun</small><b>${db.games.length}</b></div><div><small>En başarılı</small><b>${l?esc(l.p.name):'—'}</b></div><div><small>Son şampiyon</small><b>${g?esc(nm(g.win,g)):'—'}</b></div><div><small>Son oyun</small><b>${g?new Date(g.date).toLocaleDateString('tr-TR'):'—'}</b></div></div><div class="menu">${db.cur?'<button class="btn pri" data-a="resume">▶ Yarım Oyuna Devam Et</button>':''}${M.map(([k,t])=>`<button class="btn" data-a="go" data-v="${k}">${t}</button>`).join('')}</div>`};
V.new=()=>`<h2>Yeni Oyun</h2>${pickUI()}<button class="btn pri" data-a="start" ${ui.sel.length===ui.n?'':'disabled'}>Oyunu Başlat (${ui.sel.length}/${ui.n})</button>`;
V.tour=()=>{const t=db.tour;
 if(!t)return `<h2>🏆 Turnuva</h2><p class="mu">Aynı oyuncular birden fazla maç oynar; puan tablosuna göre şampiyon belirlenir.</p>${pickUI()}<div class="seg">${[3,5,7].map(r=>`<button class="btn ${ui.rounds===r?'pri':''}" data-a="rounds" data-v="${r}">${r} Maç</button>`).join('')}</div><button class="btn pri" data-a="tstart" ${ui.sel.length===ui.n?'':'disabled'}>Turnuvayı Başlat</button>`;
 const rows=tourRows(t),done=t.games.length>=t.rounds;
 return `<h2>🏆 Turnuva</h2><p>Maç: ${t.games.length}/${t.rounds}</p>${done?`<div class="res BATTI">👑 Şampiyon: ${esc(t.names[rows[0].id])}</div>`:''}<div class="tw"><table><tr><th>#</th><th>Oyuncu</th><th>G</th><th>Batan</th><th>İsabet%</th><th>Puan</th></tr>${rows.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(t.names[r.id])}</td><td>${r.w}</td><td>${r.k}</td><td>${pct(r.acc)}</td><td><b>${r.p}</b></td></tr>`).join('')}</table></div><p class="mu">Puan: galibiyet 3 + batırılan her gemi 1 + her maçta isabet% ÷ 10.</p>${done?'':'<button class="btn pri" data-a="tnext">▶ Sonraki Maç</button>'}<button class="btn" data-a="tdel">Turnuvayı Sil</button>`};
V.players=()=>`<h2>Oyuncular</h2><div class="card seg"><input id="pn" maxlength="16" placeholder="Oyuncu adı" autocomplete="off"><input id="pc" type="color" value="${PAL[db.players.length%PAL.length]}"><button class="btn pri" data-a="padd">+ Ekle</button></div>${db.players.map(p=>{const s=stats(p.id);return `<div class="row"><input type="color" data-col="${p.id}" value="${p.color}"><span>${esc(p.name)}<small>${s.g} oyun · ${s.w} galibiyet · ${pct(s.acc)} isabet</small></span><button class="btn sm" data-a="pedit" data-v="${p.id}">✎</button><button class="btn sm" data-a="pdel" data-v="${p.id}">🗑</button></div>`}).join('')||'<p class="mu">Henüz oyuncu yok.</p>'}`;
V.stats=()=>{const rows=db.players.map(p=>({p,s:stats(p.id)})).sort((a,b)=>b.s.w-a.s.w||b.s.acc-a.s.acc);
 return `<h2>İstatistikler ve Sıralama</h2>${rows.length?`<div class="tw"><table><tr><th>#</th><th>Oyuncu</th><th>O</th><th>G</th><th>K</th><th>G%</th><th>Atış</th><th>İsabet</th><th>Iska</th><th>İsabet%</th><th>Batan</th><th>Seri</th><th>En çok yendiği</th></tr>${rows.map(({p,s},i)=>{const v=Object.entries(s.vs).sort((a,b)=>b[1]-a[1])[0];return `<tr><td>${i+1}</td><td style="color:${p.color}">${esc(p.name)}</td><td>${s.g}</td><td>${s.w}</td><td>${s.l}</td><td>${pct(s.wr)}</td><td>${s.s}</td><td>${s.h}</td><td>${s.s-s.h}</td><td>${pct(s.acc)}</td><td>${s.k}</td><td>${s.best}</td><td>${v?esc(nm(v[0]))+' ('+v[1]+')':'—'}</td></tr>`}).join('')}</table></div><p class="mu">O: oynanan · G: galibiyet · K: kayıp · Seri: en uzun galibiyet serisi</p>`:'<p class="mu">Henüz oyuncu yok.</p>'}`};
V.badges=()=>`<h2>Başarılar</h2>${db.players.map(p=>{const s=stats(p.id);return `<div class="card"><b style="color:${p.color}">${esc(p.name)}</b><div class="bg">${BADGES.map(([n,d,f])=>`<div class="b ${f(s)?'on':''}">${f(s)?'🏅':'🔒'} <b>${n}</b><small>${d}</small></div>`).join('')}</div></div>`}).join('')||'<p class="mu">Henüz oyuncu yok.</p>'}`;
V.hist=()=>`<h2>Oyun Geçmişi</h2>${db.games.map(g=>`<div class="card"><button class="row" data-a="open" data-v="${g.id}"><span>${new Date(g.date).toLocaleString('tr-TR')}<small>${g.pids.map(i=>esc(nm(i,g))).join(' · ')}</small></span><b>🏆 ${esc(nm(g.win,g))}</b></button>${ui.open===g.id?`<div>Süre: ${fd(g.dur)}<br>${g.pids.map(i=>`${esc(nm(i,g))}: ${g.st[i].s} atış, ${g.st[i].h} isabet, ${g.st[i].k} gemi batırdı`).join('<br>')}<br>Sıralama (eleme): ${g.out.map(i=>esc(nm(i,g))).join(' → ')||'—'} → ${esc(nm(g.win,g))} (kazanan)</div>`:''}</div>`).join('')||'<p class="mu">Henüz tamamlanmış oyun yok.</p>'}`;
V.rules=()=>`<h2>Oyun Kuralları</h2><div class="card lgd"><span class="c">&nbsp;</span>Bilinmeyen <span class="c m">•</span>Iska <span class="c h">✖</span>Vuruldu <span class="c s">▣</span>Batık</div>${RULES.map(([q,a])=>`<details class="card"><summary>${q}</summary><p>${a}</p></details>`).join('')}`;
V.set=()=>`<h2>Ayarlar</h2><div class="card"><button class="btn" data-a="snd">🔊 Ses: ${db.set.sound?'Açık':'Kapalı'}</button><button class="btn" data-a="tch">⚓ Gemiler birbirine değebilir: ${db.set.touch?'Evet (klasik)':'Hayır'}</button><small>Temas kuralı yeni yerleştirmelerde geçerlidir.</small></div><div class="card"><b>Yedekleme</b><small>Son yedek: ${db.saved?new Date(db.saved).toLocaleString('tr-TR'):'Hiç alınmadı'}</small><button class="btn" data-a="exp">⬇ JSON Olarak Dışa Aktar</button><button class="btn" data-a="impm">⬆ İçe Aktar (Birleştir)</button><button class="btn" data-a="impo">⬆ İçe Aktar (Üzerine Yaz)</button><input id="imp" type="file" accept=".json,application/json" hidden><button class="btn" data-a="wipe" style="color:#f87171">🗑 Tüm Verileri Sıfırla</button></div>`;
V.about=()=>`<h2>Hakkında</h2><div class="card">Amiral Battı v${VER}<br>Sunucu yok; tüm veriler yalnızca bu tarayıcıda saklanır. Cihaz değiştirirken Ayarlar'dan yedek alın.</div>`;
V.place=()=>{const g=db.cur,id=g.pids[g.pi],bd=g.b[id],k=bd.ships.length,done=k>=SHIPS.length;
 if(ui.pass)return passScr(ui.msg||'Gemi yerleştirme',`${esc(g.names[id])} cihazı devralsın. Diğer oyuncular ekrana bakmasın.`,'Devam Et');
 return `<h2 style="color:${g.colors[id]}">⚓ ${esc(g.names[id])}: Filonu Yerleştir</h2><p>${done?'Tüm gemiler yerleşti. Onaylayın veya değiştirin.':`Sıradaki: <b>${SHIPS[k][0]}</b> (${SHIPS[k][1]} kare). Dokunduğunuz kare geminin ilk karesi olur.`}</p>${grid(bd,'place')}<div class="seg"><button class="btn" data-a="orient">↔ ${ui.vert?'Dikey':'Yatay'}</button><button class="btn" data-a="rand">🎲 Rastgele</button><button class="btn" data-a="undo">↩ Geri Al</button><button class="btn" data-a="clr">🗑 Sıfırla</button></div><div class="fl">${SHIPS.map((s,j)=>`<span class="${j<k?'dn':''}">${s[0]} ${'■'.repeat(s[1])}</span>`).join('')}</div><button class="btn pri" data-a="ok" ${done?'':'disabled'}>Filo Hazır ✔</button>`};
V.play=()=>{const g=db.cur,me=g.pids[g.turn],R=g.res;
 if(ui.pass)return passScr(`Sıra: ${esc(g.names[me])}`,'Sıradaki oyuncu cihazı devralsın. Diğer oyuncular ekrana bakmasın.','Hazırım');
 const opp=[...new Set([...alive(g).filter(i=>i!==me),...(R?R.list.map(x=>x.t):[])])],best=R?(R.list.some(x=>x.r==='BATTI')?'BATTI':R.list.some(x=>x.r==='VURULDU')?'VURULDU':'ISKA'):'';
 return `<h2 style="color:${g.colors[me]}">🎯 ${esc(g.names[me])} atış sırası</h2><div class="plist">${g.pids.map(i=>{const sh=g.b[i].ships,tot=sh.reduce((a,s)=>a+s.len,0),hit=sh.reduce((a,s)=>a+s.hits,0),left=sh.filter(s=>s.hits<s.len).length,sk=sh.filter(s=>s.hits===s.len),o=g.out.includes(i);return `<div class="pl ${i===me?'me':''} ${o?'out':''}"><b><i style="background:${g.colors[i]}"></i>${esc(g.names[i])}</b><small>${o?'☠ Elendi':i===me?'🎯 Sırada':'Hayatta'}</small><div class="bar"><u style="width:${tot?(tot-hit)/tot*100:0}%"></u></div><small>${left}/${sh.length} gemi · ${hit}/${tot} kare vuruldu</small><small>Atış ${g.st[i].s} · isabet ${g.st[i].h}</small>${sk.length?`<small>Batan: ${sk.map(x=>esc(x.n)+' '+x.len).join(', ')}</small>`:''}</div>`}).join('')}</div><div class="radar">${grid(null,'att',opp)}</div>${R?`<div class="res ${best}">${coord(R.i)} atışı${R.list.map(x=>`<div>${esc(g.names[x.t])}: ${x.r==='BATTI'?'💥 BATTI '+esc(x.n):x.r==='VURULDU'?'🔥 VURULDU':'💧 ISKA'}${x.el?' ☠ elendi':''}</div>`).join('')}</div><button class="btn pri" data-a="end">${g.over?'🏆 Sonucu Gör':'Sırayı Devret ➜'}</button>`:'<p class="mu">Bir kareye dokunun: atış, hayatta kalan tüm rakiplerin haritasında aynı koordinata gider.</p>'}<div class="card"><b>Radar günlüğü</b>${g.log.slice(0,9).map(x=>`<div class="lg"><i style="background:${g.colors[x.by]}"></i>${esc(g.names[x.by])} → ${esc(g.names[x.t])} ${coord(x.i)}<em class="${x.r}">${x.r}</em></div>`).join('')||'<p class="mu">Henüz atış yok.</p>'}</div><button class="btn sm" data-a="fleet">${ui.fleet?'Filomu Gizle':'Filomu Göster'}</button>${ui.fleet?`<div class="mini">${grid(g.b[me],'view')}</div>`:''}`};
V.win=()=>{const r=ui.last||db.games[0];if(!r)return V.menu();return `<div class="card pass"><div class="big">🏆</div><h2>${esc(nm(r.win,r))} kazandı!</h2><p>Süre ${fd(r.dur)}</p>${r.pids.map(i=>`<div>${esc(nm(i,r))}: ${r.st[i].s} atış · ${r.st[i].h} isabet · ${r.st[i].k} gemi</div>`).join('')}</div>${r.tid&&db.tour&&db.tour.id===r.tid?'<button class="btn pri" data-a="go" data-v="tour">Turnuva Tablosu</button>':''}<button class="btn" data-a="go" data-v="new">Yeni Oyun</button>`};
function render(){const f=view==='game'?V[db.cur?db.cur.phase:'menu']:V[view];$('#app').innerHTML=(view==='menu'?'':'<button class="btn sm" data-a="go" data-v="menu">‹ Menü</button>')+f()}
/* ---- yedek ---- */
function exp(){const d={app:'amiral-batti',ver:VER,date:new Date().toISOString(),players:db.players,games:db.games,tour:db.tour},a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,1)],{type:'application/json'}));a.download='amiral-batti-yedek-'+d.date.slice(0,10)+'.json';a.click();db.saved=d.date;save();render()}
function doImport(file,mode){const rd=new FileReader();rd.onload=()=>{let d;try{d=JSON.parse(rd.result)}catch(e){return alert('Geçersiz JSON dosyası. Veriler değiştirilmedi.')}
 const ok=d&&d.app==='amiral-batti'&&Array.isArray(d.players)&&Array.isArray(d.games)&&d.players.every(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&/^#[0-9a-f]{6}$/i.test(p.color))&&d.games.every(g=>g&&typeof g.id==='string'&&typeof g.date==='number'&&typeof g.dur==='number'&&Array.isArray(g.pids)&&Array.isArray(g.out)&&g.st&&g.pids.every(i=>g.st[i]&&typeof g.st[i].s==='number'&&typeof g.st[i].h==='number'&&typeof g.st[i].k==='number'))&&(!d.tour||(Array.isArray(d.tour.pids)&&Array.isArray(d.tour.games)&&d.tour.names&&typeof d.tour.id==='string'&&+d.tour.rounds>0));
 if(!ok)return alert('Bu dosya geçerli bir Amiral Battı yedeği değil. Veriler değiştirilmedi.');
 if(!confirm(`Dosyada ${d.players.length} oyuncu ve ${d.games.length} oyun var (yedek: ${d.date?new Date(d.date).toLocaleString('tr-TR'):'?'}). ${mode==='merge'?'Mevcut verilerle birleştirilsin mi?':'MEVCUT VERİLERİN ÜZERİNE YAZILSIN mı?'}`))return;
 if(mode==='merge'){const pi=new Set(db.players.map(p=>p.id)),gi=new Set(db.games.map(g=>g.id));db.players.push(...d.players.filter(p=>!pi.has(p.id)));db.games.push(...d.games.filter(g=>!gi.has(g.id)));db.games.sort((a,b)=>b.date-a.date);if(!db.tour&&d.tour)db.tour=d.tour}
 else{db.players=d.players;db.games=d.games;db.tour=d.tour||null}
 save();render();toast('İçe aktarıldı')};rd.readAsText(file)}
/* ---- eylemler ---- */
const A={
go(v){view=v;ui={n:2,sel:[],rounds:3};render();scrollTo(0,0)},
resume(){view='game';ui={pass:true};render()},
ready(){ui.pass=false;render()},
n(v){ui.n=+v;ui.sel=ui.sel.slice(0,ui.n);render()},
pick(v){const i=ui.sel.indexOf(v);if(i>=0)ui.sel.splice(i,1);else if(ui.sel.length<ui.n)ui.sel.push(v);else toast('Oyuncu sayısı doldu');render()},
start(){if(ui.sel.length!==ui.n||(db.cur&&!confirm('Yarım kalan oyun silinecek. Devam edilsin mi?')))return;newGame(ui.sel)},
rounds(v){ui.rounds=+v;render()},
tstart(){if(ui.sel.length!==ui.n)return;const ps=ui.sel.map(i=>db.players.find(p=>p.id===i));db.tour={id:uid(),pids:[...ui.sel],names:Object.fromEntries(ps.map(p=>[p.id,p.name])),rounds:ui.rounds,games:[]};save();render()},
tnext(){if(db.cur&&!confirm('Yarım kalan oyun silinecek. Devam edilsin mi?'))return;if(db.tour.pids.some(i=>!db.players.find(p=>p.id===i)))return toast('Turnuva oyuncularından biri silinmiş');newGame(db.tour.pids,db.tour.id)},
tdel(){if(confirm('Turnuva silinsin mi? Oyun geçmişi korunur.')){db.tour=null;save();render()}},
padd(){const n=$('#pn').value.trim();if(!n)return toast('Bir ad yazın');if(db.players.some(p=>p.name.toLowerCase()===n.toLowerCase()))return toast('Bu ad zaten kayıtlı');db.players.push({id:uid(),name:n,color:$('#pc').value});save();render()},
pedit(v){const p=db.players.find(x=>x.id===v),n=(prompt('Yeni ad:',p.name)||'').trim().slice(0,16);if(!n)return;if(db.players.some(x=>x.id!==v&&x.name.toLowerCase()===n.toLowerCase()))return toast('Bu ad zaten kayıtlı');p.name=n;save();render()},
pdel(v){const p=db.players.find(x=>x.id===v);if(confirm(`${p.name} silinsin mi? Geçmiş oyun kayıtları korunur.`)){db.players=db.players.filter(x=>x.id!==v);save();render()}},
cell(v){db.cur.phase==='place'?place(+v):fire(+v)},
orient(){ui.vert=!ui.vert;render()},
rand(){const g=db.cur,f=randomFleet();if(!f.length)return toast('Yerleşim bulunamadı, tekrar deneyin');g.b[g.pids[g.pi]].ships=f;save();render()},
undo(){const g=db.cur;g.b[g.pids[g.pi]].ships.pop();save();render()},
clr(){const g=db.cur;g.b[g.pids[g.pi]].ships=[];save();render()},
ok(){const g=db.cur;if(g.pi<g.pids.length-1){g.pi++;ui={pass:true,msg:'Filo hazır. Sıradaki oyuncuya cihazı devret.'}}else{g.phase='play';g.turn=0;ui={pass:true}}save();render()},
fleet(){ui.fleet=!ui.fleet;render()},
end(){db.cur.over?finish():nextTurn()},
open(v){ui.open=ui.open===v?null:v;render()},
snd(){db.set.sound=!db.set.sound;save();render()},tch(){db.set.touch=!db.set.touch;save();render()},
exp,impm(){ui.mode='merge';$('#imp').click()},impo(){ui.mode='over';$('#imp').click()},
wipe(){if(confirm('Tüm oyuncular, istatistikler ve geçmiş silinecek. Emin misiniz?')&&confirm('Bu işlem geri alınamaz. Önce yedek aldınız mı? Yine de silinsin mi?')){db=def();save();view='menu';ui={};render()}}};
$('#app').addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(t&&!t.disabled&&A[t.dataset.a])A[t.dataset.a](t.dataset.v)});
$('#app').addEventListener('change',e=>{const t=e.target;if(t.dataset.col){const p=db.players.find(x=>x.id===t.dataset.col);if(p){p.color=t.value;save();render()}}if(t.id==='imp'&&t.files[0]){doImport(t.files[0],ui.mode);t.value=''}});
render();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
