const ranges=[
 ['Aset Lancar',1,19],['Aset Tetap',20,32],['Aset Takberwujud',33,37],['Investasi',38,39],
 ['Liabilitas Jangka Pendek',40,51],['Liabilitas Jangka Panjang',52,54],['Ekuitas',55,60],
 ['Pendapatan',61,72],['Beban',73,100],['Akun Kontra'],['Lanjutan',101,133]
];
const contra=[11,27,28,29,30,31,32,59,60,71,72,87,88,129,130,131,132];
const groups=ranges.map(([name,lo,hi])=>({name,ids:(lo?Array.from({length:hi-lo+1},(_,k)=>lo+k):contra).map(n=>n-1)}));
function catalog(group){
 const g=groups[group],done=i=>state.best[i]!=null;
 const grid=g?g.ids.map(i=>{const resume=i===state.i||state.drafts?.[i];return '<button class="ledgerCard" onclick="openPage('+i+')"><b>'+esc(chapters[i].name)+'</b><small>'+(done(i)?state.best[i]+'/18 poin':resume?'Lanjutkan halaman':'Mulai challenge')+'</small></button>'}).join(''):
 groups.map(({name,ids},k)=>'<button class="ledgerCard" onclick="catalog('+k+')"><b>'+esc(name)+'</b><span>'+ids.length+' akun</span><small>'+ids.filter(done).length+' selesai</small></button>').join('');
 pop('<div class="eyebrow">Buku Besar Senja</div>'+(g?btn('Semua kelompok','catalog()','quiet'):'')+'<h2>'+esc(g?g.name:'Pilih kelompok akun')+'</h2><p>'+(g?'Pilih nama akun yang ingin dikerjakan.':'Mulai dari kelompok mana saja. Kamu bisa kembali ke halaman yang sedang dikerjakan.')+'</p><div class="ledgerGrid">'+grid+'</div>');
}
function openPage(i){
 modal.close();if(i===state.i && !['result','ending'].includes(state.step))return render();
 const {best,notes,collection={},drafts={},...page}=state;
 if(!['result','ending'].includes(page.step))drafts[page.i]=page;else delete drafts[page.i];
 state={best,notes,collection,drafts,...(drafts[i]||{i,step:'arrive',pos:0})};delete drafts[i];save();render();
}
function startReplay(i){openPage(i)}
let submitting=false;
function recordSelection(handler,section,indexOf,choiceOf){
 return async function submitAnswer(i){
   if(submitting)return;
   if(guest)return handler(i);
   const k=indexOf(),q=itemBank(state.i)[section][k],pick=choiceOf(q,i);
   const signature=JSON.stringify([state.i,section,k,pick,state.tries]);
   const frozen=[...document.querySelectorAll('button:not(:disabled)')];
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),15000);
   submitting=true;
   try{
     if(state.pending?.signature!==signature)state.pending={signature,event:crypto.randomUUID()};
     save();frozen.forEach(b=>b.disabled=true);
     await api('response',{player:player.name,event:state.pending.event,chapter:state.i,section,item:k,pick},controller.signal);
     delete state.pending;handler(i);
   }catch(error){
     if(error.status===401){
       renewForAnswer(()=>submitAnswer(i));
     }else{
       const message=error.name==='AbortError'?'Kami belum bisa memastikan jawabanmu sudah tersimpan.':error.message;
       pop('<h2>Coba simpan jawabanmu lagi</h2><p>'+esc(message)+'</p>'+btn('Kembali ke soal','modal.close()'));
     }
   }finally{
     clearTimeout(timeout);submitting=false;frozen.forEach(b=>b.disabled=false);
   }
 };
}
function renewForAnswer(retry){
 const name=player.name;
 pop('<h2>Masuk kembali untuk menyimpan</h2><p>Masuk lagi sebagai <b>'+esc(name)+'</b> untuk mengirim jawaban. Pilihanmu masih ada.</p><form class="fields" id="renewForm"><label>Kata sandi<input name="password" type="password" autocomplete="current-password" required></label><button class="primary">Masuk dan kirim jawaban</button><output role="status"></output></form>');
 const form=inside.querySelector('#renewForm');
 form.onsubmit=async event=>{
   event.preventDefault();
   const button=form.querySelector('button'),status=form.querySelector('output');
   if(button.disabled)return;
   button.disabled=true;status.textContent='Memeriksa akun…';
   try{
     const account=await api('login',{name,password:form.elements.password.value});
     if(!form.isConnected||!modal.open||player?.name!==name)return;
     player=account;form.elements.password.value='';modal.close();
     await retry();
   }catch(error){status.textContent=error.message}
   finally{button.disabled=false}
 };
 form.elements.password.focus();
}
const recordAnalysis=recordSelection(()=>{state.analysisSent=true;save();render()},'analysis',()=>0,(_,raw)=>raw);
const ordered=(q,i)=>variants(q.answer,q.options)[i];
chooseDocument=recordSelection(chooseDocument,'documents',()=>state.pos,ordered);
reply=recordSelection(reply,'choice',()=>0,(q,i)=>q.options[i]);
sortCard=recordSelection(sortCard,'sort',()=>state.order[state.pos],(_,i)=>['Ya','Tidak'][i]);
answer=recordSelection(answer,'gate',()=>state.pos,ordered);
reason=recordSelection(reason,'reason',()=>state.pos,ordered);
recAnswer=recordSelection(recAnswer,'recap',()=>state.pos,ordered);
const sectionNames={analysis:'Uraian transaksi',documents:'Pilah dokumen',choice:'Dialog',sort:'Sortir',gate:'Gerbang',reason:'Alasan',recap:'Rekap'};
async function evaluation(){
 pop('<h2>Evaluasi pemain</h2><p id="roster">Memuat progres…</p>');
 const box=document.querySelector('#roster');
 try{const rows=await api('roster');box.outerHTML=(['Admin','Super Admin'].includes(player.role)?btn('Analitik hasil belajar','learningAnalytics()'):'')+'<p>Pilih siswa untuk melihat jawabannya, soal yang dicoba lagi, dan soal yang belum dikerjakan.</p><div class="ledgerGrid">'+rows.map(r=>'<button class="ledgerCard" data-player="'+esc(r.name)+'"><b>'+esc(r.name)+'</b><span>'+r.finished+'/133 akun selesai</span><small>'+r.started+' akun dijawab · '+r.attempts+' jawaban</small></button>').join('')+'</div>';inside.querySelectorAll('[data-player]').forEach(b=>b.onclick=()=>reviewPlayer(b.dataset.player))}catch(e){box.textContent=e.message}
}
async function reviewPlayer(name){
 pop('<h2>'+esc(name)+'</h2><p id="loadingReview">Memuat riwayat…</p>');const anchor=document.querySelector('#loadingReview');
 try{
 const events=[];let batch;
 do{batch=await api('review?name='+encodeURIComponent(name)+'&after='+(events.at(-1)?.id||0));events.push(...batch)}while(batch.length===250&&anchor.isConnected);
 if(!anchor.isConnected)return;
 const answered=new Map();
 for(const e of events){const key=[e.chapter,e.section,e.item].join('/');if(!answered.has(key))answered.set(key,[]);answered.get(key).push(e)}
 const all=chapters.flatMap((c,i)=>Object.entries(itemBank(i)).flatMap(([section,items])=>items.flatMap((q,k)=>{
 const tries=answered.get([i,section,k].join('/'))||[];
 return (tries.length?tries:[null]).map((e,t)=>{
   const written=section==='analysis', fields=written&&e?unpackAnalysis(e.pick):null;
   const response=fields?'Kesimpulan: '+fields.conclusion+'\nAlasan: '+fields.reason:(e?.pick||'');
   const result=!e?'Belum dijawab':written?'Tinjau manual':e.correct===null?'Pilihan dialog':e.correct?'Benar':'Salah';
   return [name,c.name,sectionNames[section]+' '+(k+1),q.title,response,q.guide||q.answer||'',result,e?t+1:'',e?new Date(e.stamp).toISOString():'',i];
 });
 })));
 const active=[...new Set(events.slice().reverse().map(e=>e.chapter))];const completed=new Set(events.filter(e=>e.section==='recap'&&e.item===5).map(e=>e.chapter));
 anchor.outerHTML='<p>'+completed.size+'/133 akun selesai · '+answered.size+' soal unik dijawab · '+events.length+' jawaban tercatat.</p><div class="row">'+btn('Daftar pemain','evaluation()','quiet')+'<button class="secondary" id="csv">Unduh CSV pemain</button></div><label class="fields">Nama akun<select id="which">'+[...active,...chapters.map((_,i)=>i).filter(i=>!active.includes(i))].map(i=>'<option value="'+i+'">'+esc(chapters[i].name)+(completed.has(i)?' · selesai':active.includes(i)?' · dikerjakan':'')+'</option>')+'</select></label><div id="history"></div>';
 const select=inside.querySelector('#which'),history=inside.querySelector('#history');
 function show(){history.innerHTML=all.filter(r=>r[9]===Number(select.value)).map(r=>'<article class="record"><small>'+esc(r[2])+' · '+esc(r[6])+(r[7]?' · percobaan '+r[7]:'')+'</small><b>'+esc(r[3])+'</b>'+(r[4]?'<p>Jawaban pemain: '+esc(r[4])+'</p>':'')+(r[5]?'<p>'+ (r[2].startsWith('Uraian transaksi')?'Panduan dosen: ':'Kunci: ')+esc(r[5])+'</p>':'')+'</article>').join('')}
 select.onchange=show;show();inside.querySelector('#csv').onclick=()=>{const rows=[['Pemain','Akun','Butir','Soal','Jawaban pemain','Kunci atau panduan dosen','Hasil','Percobaan','Waktu UTC'],...all.map(r=>r.slice(0,9))];
 const quote=v=>'"'+String(v).replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';const url=URL.createObjectURL(new Blob(['\uFEFF',rows.map(row=>row.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='Evaluasi-'+name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)};
 }catch(e){anchor.textContent=e.message}
}
let walkTimer,walkSession=0,walkPos={x:50,y:76},walkZone=0;
function stopWalk(){walkSession++;clearInterval(walkTimer);document.removeEventListener('keydown',walkKey)}
function moveTo(x,y){
 if(x<=3||x>=97)return travel((walkZone+(x<=3?-1:1)+city.length)%city.length,x<=3?91:9);
 walkPos={x:Math.min(95,Math.max(5,Math.round(x))),y:groundPoint(y)};
 const me=document.querySelector('#walkerSelf');if(me){me.style.cssText=actorStyle(walkPos.x,walkPos.y)}
}
function walkKey(e){
 if(modal.open||e.target.matches('input,textarea,select'))return;
 if(e.key.toLowerCase()==='e'){e.preventDefault();if(!e.repeat)interactCity();return}
 const d={ArrowLeft:[-3,0],a:[-3,0],ArrowRight:[3,0],d:[3,0],ArrowUp:[0,-3],w:[0,-3],ArrowDown:[0,3],s:[0,3]}[e.key];
 if(d){e.preventDefault();moveTo(walkPos.x+d[0],walkPos.y+d[1])}
}
function walker(name,x,y,self,bubble='',avatar=self?player.avatar:null){
 return '<button '+(self?'id="walkerSelf"':'data-peer="'+esc(name)+'"')+' class="walker" style="'+actorStyle(x,y)+'"><em class="speech">'+esc(bubble||'')+'</em><span>'+esc(name)+(self?' · kamu':'')+'</span><img alt="" src="'+(avatar?avatarImage(avatar):'/art/pemain_sprite.webp')+'"></button>';
}
function walk(zone=walkZone){
 walkZone=zone;const [place,bg,npc,line]=city[zone];
 stage(place,'',{hud:true,bg});const stageEl=app.querySelector('.stage');
 const completed=state.best.filter(x=>x!=null).length;
 stageEl.className='walkStage';stageEl.innerHTML='<div class="walkBar"><div><small>Kota Senja · #'+esc(room)+'</small><h2>'+esc(place)+'</h2></div><div>'+btn('Karakter','wardrobe()','secondary')+btn('Peta kota','cityMap()','secondary')+'<button id="roomwalk" class="secondary">Room &amp; chat</button></div></div><div class="floor" aria-label="Area berjalan"><div id="peers"></div>'+walker(player.name,walkPos.x,walkPos.y,true)+'<button class="walker cityNpc" onclick="approach()" style="'+actorStyle(72,79,city[zone][4]==='yumeng')+'"><span>'+esc(npc)+'</span><img src="/art/'+city[zone][4]+'_sprite.webp" alt=""></button></div><div class="walkPanel"><b id="whoHere">Kota Senja</b><p>WASD, panah, atau ketuk jalan untuk bergerak. Dekati tokoh dan tekan E.</p><h3>Misi pribadi · '+esc(ch().name)+'</h3><p>'+completed+'/133 akun selesai · '+esc(city[questZone(ch())][0])+'</p><div class="row">'+btn('Temui '+city[questZone(ch())][2],'meetQuest()')+btn('Interaksi','interactCity()','secondary')+btn('Buku saku','pocket()','secondary')+btn('Tas','bag()','secondary')+btn('Pilih akun','catalog()','secondary')+'</div></div>';
 stageEl.style.backgroundImage='none';
 stageEl.querySelector('.floor').style.backgroundImage='url(/art/kota_'+cityScenes[zone][0]+'.webp)';
 stageEl.querySelector('#roomwalk').onclick=chat;
 if(!guest){
   const form=document.createElement('form');
   form.className='sayLocal';
   form.innerHTML='<label>Balon chat di lokasi ini<input name="line" maxlength="100" required placeholder="Sapa teman di sini…" autocomplete="off"></label><button class="primary">Kirim</button><output role="status"></output>';
   stageEl.querySelector('.walkPanel').prepend(form);
   form.onsubmit=async e=>{
     e.preventDefault();
     const line=form.elements.line,body=line.value.trim(),button=form.querySelector('button'),status=form.querySelector('output');
     if(!body||button.disabled)return;
     button.disabled=true;
     try{await api('chat',{room,zone,body});if(!form.isConnected)return;line.value='';status.textContent='Terkirim';pulse()}
     catch(error){status.textContent=error.message}
     finally{button.disabled=false}
   };
 }
 stageEl.querySelector('.floor').onclick=e=>{const peer=e.target.closest('[data-peer]');if(peer)return greet(peer.dataset.peer);if(e.target.closest('button'))return;const r=e.currentTarget.getBoundingClientRect();moveTo((e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100)};
 document.addEventListener('keydown',walkKey);const generation=walkSession;let inflight=false;
 async function pulse(){
 if(inflight||guest||document.hidden)return;
 inflight=true;const currentRoom=room;
 try{const peers=await api('presence',{room,zone,local:true,...walkPos});if(generation!==walkSession||currentRoom!==room)return;
 stageEl.querySelector('#walkerSelf .speech').textContent=peers.find(p=>p.name===player.name)?.bubble||'';
 const others=peers.filter(p=>p.name!==player.name);
 stageEl.querySelector('#peers').innerHTML=others.map(p=>walker(p.name,p.x,p.y,false,p.bubble,p.avatar)).join('');
 stageEl.querySelector('#whoHere').textContent=others.length?'Di sini bersama '+others.map(p=>p.name).join(', '):'Kamu sedang sendiri di lokasi ini';
 stageEl.querySelector('.walkBar small').textContent='Kota Senja · #'+room;
 }catch(e){if(generation===walkSession)stageEl.querySelector('#whoHere').textContent=e.message}finally{inflight=false}}
 if(guest)stageEl.querySelector('#whoHere').textContent='Mode tamu · masuk untuk bertemu pemain lain';
 pulse();walkTimer=setInterval(pulse,1200);
}
function talkHere(){const [place,,name,line]=city[walkZone];pop('<div class="eyebrow">'+esc(place)+'</div><h2>'+esc(name)+'</h2><p>'+esc(line)+'</p>'+(walkZone===questZone(ch())?btn('Lanjutkan kasus '+ch().name,'modal.close();render()'):btn('Buka misi pribadi','pocket()','secondary')))}
function greet(name){
 const line=document.querySelector('.sayLocal input');
 if(line){line.value='@'+name+' ';line.focus()}
}
home();
