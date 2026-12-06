const app=document.querySelector('#app'),modal=document.querySelector('#modal'),inside=document.querySelector('#inside');
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const btn=(s,fn,cls='primary')=>'<button class="'+cls+'" onclick="'+fn+'">'+esc(s)+'</button>';
const money=n=>'Rp'+n.toLocaleString('id-ID');
let player=null,state,room='senja',chatTimer,guest=false;
function pop(html){clearInterval(chatTimer);inside.innerHTML=html;if(!modal.open)modal.showModal()}
document.querySelector('#x').onclick=()=>modal.close();modal.onclose=()=>clearInterval(chatTimer);
function guide(){pop('<h2>Cara main</h2><p>Warisi kafe, periksa bukti, lalu pecahkan satu kasus akuntansi per bab. Ketuk Lanjut untuk membaca dialog dan buka setiap benda di meja bukti.</p><p>Setiap bab memakai Rp7 juta. Setiap poin menghasilkan Rp1 juta. Capai Rp619,5 juta setelah 133 bab untuk mendapatkan sertifikat kafe.</p><p>Gunakan Buku Besar untuk menulis catatan sendiri. Pilih kelompok dan nama akun untuk memulai atau melanjutkan halaman apa pun. Posisi misi tersimpan di browser ini. Masuk untuk berbagi ruang jelajah dan mencatat jawaban bagi pengajar.</p>')}
function home(){if(player?.role==='Parent')return parentPortal();stopWalk();app.innerHTML='<section class="cover"><img class="cover-player" src="/art/pemain_sprite.webp" alt=""><span class="tag">☾　Kota Senja · 17.45</span><div class="covertext"><div class="eyebrow">Beans &amp; Balance Sheet</div><h1>B&amp;B GAME</h1><div class="subtitle">Buku Besar Senja</div><p class="intro">Satu kafe warisan. Satu surat dari bank. Di balik setiap angka, ada cerita yang menunggu kamu pecahkan.</p><div class="row">'+btn(player?'Kembali ke kafe　→':'Mulai bermain　→',player?'render()':'cinema(0)')+btn('Buka panduan','guide()','secondary')+'</div></div></section>'}
const expressions = {
  asep:[1,2,3], ayu:[1,2,3], jehan:[1,3,2], rian:[1,2,3],
  riku:[2,1,3], surya:[1,2,3], pemain:[2,3,1], yumeng:[1,3,2]
};
function art(name, speech='', full=false){
  const id = /kamu|pemain/i.test(name) ? 'pemain' : Object.keys(expressions).find(key=>name.toLowerCase().includes(key));
  if(!id)return '';
  if(id==='pemain'&&player?.avatar)return '<img class="portrait chosenPortrait" alt="Karaktermu" src="'+avatarImage(player.avatar)+'">';
  const mood = /takut|hilang|kurang|bangkrut|selisih|belum berani|khawatir|\?/i.test(speech)?2:/bagus|bangga|tepat|selamat|terima kasih|senang|mendengkur/i.test(speech)?1:0;
  const pose = full ? 'sprite' : 'ekspresi_'+expressions[id][mood];
  return '<img class="portrait" alt="'+esc(name)+'" src="/art/'+id+'_'+pose+'.webp">';
}
const backgrounds={cafe:'bg_kafe_senja',interior:'bg_kasir',stockroom:'bg_gudang',espresso:'bg_espresso',sort:'bg_meja_sortir'};
function stage(title,content,{label='Buku Besar Senja',place='Meja kasir',name='',line='',hud=false,full=false,bg='interior'}={}){
stopWalk();app.innerHTML=(hud?'<div class="hud"><span>'+esc(player.name)+' · '+esc(player.role)+'</span><span>'+money(cash())+' · '+state.best.filter(x=>x!=null).length+'/133</span><div>'+btn('Pilih akun','catalog()', '')+btn('Jelajah','walk()', '')+btn('Buku Besar','journal()', '')+btn('Room','chat()', '')+(player.role!=='Player'?btn('Evaluasi','evaluation()', ''):'')+btn('Ruang belajar','curriculum()', '')+(player.role==='Super Admin'?btn('Pusat pengelola','office()', ''):'')+btn('Profil','account()', '')+'</div></div>':'')+'<section class="stage" style="background-image:url(/art/'+backgrounds[bg]+'.webp)"><span class="tag">'+esc(place)+'</span><article class="panel">'+art(name,line,full)+'<div class="eyebrow">'+esc(label)+'</div><h2>'+esc(title)+'</h2>'+content+'</article></section>'}
const cut=[['Kota Senja','Gerimis mengetuk kanopi. Tiga hari lalu, kamu mewarisi kafe ini. Hari ini, sebuah amplop bercap bank menunggu di bawah kaki Yumeng.'],['Riku','Bos! Kamu datang. Kopinya masih hangat. Surat yang itu… dari kemarin belum ada yang berani buka.'],['Bu Ayu Muria','Buka saja. Surat bank selalu lebih menakutkan di kepala daripada di kertas.'],['Surat dari bank','Pinjaman kafe tidak diperpanjang, kecuali laporan keuangan lengkap masuk dalam 30 hari.'],['Bu Ayu Muria','Aku titipkan Buku Besar Senja. Tiap akun satu halaman. Kita mulai dari yang paling dekat dengan tanganmu, uang di laci kasir.']];
function cinema(i){let [n,l]=cut[i];stage(n,'<p>'+esc(l)+'</p><div class="row">'+btn(i===4?'Buka pintu kafe　→':'Lanjut　→',i===4?'login()':'cinema('+(i+1)+')')+btn('Lewati prolog','login()','quiet')+'</div>',{label:'Prolog · '+(i+1)+' / 5',place:'Hujan Senja',name:n,line:l,bg:i?'interior':'cafe'})}
let tabSession='';
async function api(path,data,signal){const headers=data?{'Content-Type':'application/json'}:{};
 if(tabSession)headers['X-BB-Session']=tabSession;
 let r=await fetch('/api/'+path,{signal,method:data?'POST':'GET',headers,credentials:'same-origin',body:data?JSON.stringify(data):undefined});if(!(r.headers.get('content-type')||'').includes('json'))throw Error('Layanan akun belum tersedia di pratinjau ini.');let v=await r.json();if(!r.ok)throw Object.assign(Error(v.error||'Koneksi terputus. Coba lagi.'),{status:r.status});if((path==='login'||path==='register')&&v.session){tabSession=v.session;delete v.session}if(path==='logout')tabSession='';return v}
function login(){stage('Masuk ke kafe','<form id="loginForm" class="fields"><label>Nama pengguna<input id="uname" autocomplete="username" required minlength="3" maxlength="24"></label><label>Kata sandi<input id="pw" type="password" autocomplete="current-password" required minlength="5"></label><div class="row"><button class="primary" value="login">Masuk</button><button class="secondary" value="register">Daftar pemain</button>'+btn('Main sebagai tamu','enterGuest(event)','quiet')+'</div><output id="err"></output></form>',{label:'Buku tamu',place:'Pintu masuk'});loginForm.onsubmit=async e=>{e.preventDefault();let action=e.submitter.value;try{let a=await api(action,{name:uname.value,password:pw.value});enter(a,false)}catch(x){err.textContent=x.message}}}
function enterGuest(e){e.preventDefault();enter({name:'Tamu',role:'Player'},true)}
function enter(a,g){if(g)tabSession='';player=a;guest=g;if(a.role==='Parent')return parentPortal();try{state=JSON.parse(localStorage.getItem('bb-series-v1:'+a.name))}catch{state=null}if(!state)state={i:0,step:'arrive',pos:0,best:[],notes:[]};walkZone=0;walkPos={x:50,y:76};if(g)a.avatar=localStorage.getItem('bb-guest-look');walk(0);if(!a.avatar)wardrobe()}
function save(){localStorage.setItem('bb-series-v1:'+player.name,JSON.stringify(state))}
function cash(){return 21000000+state.best.reduce((s,x)=>s+(x==null?0:x-7)*1000000,0)}
const ch=()=>chapters[state.i];
function set(step,extra={}){Object.assign(state,{step,pos:0,msg:''},extra);save();render()}
function next(){state.pos++;state.msg='';save();render()}
function opts(items,action){return '<div class="choices">'+items.map((t,i)=>btn(t,action+'('+i+')','option')).join('')+'</div>'}
function report(c){return ['Beban','Pendapatan'].includes(c.meta[1])?'Laporan laba rugi':c.meta[1]==='Akun Penutup'?'Kertas kerja penutupan':'Laporan posisi keuangan'}
const strip=s=>s.replace(/[.。]$/,'').trim();
function variants(a,others){const l=[a,...[...new Set(others)].filter(i=>i!==a).slice(0,2)];let n=(state.i+state.pos+1)%l.length;return l.slice(n).concat(l.slice(0,n))}
function quiz(){const q=itemBank(state.i).gate[state.pos];return [q.title,q.answer,q.options]}
function getCard(){return ch().cards[state.order[state.pos]]}
function resultMessage(){return state.msg?'<p class="msg" role="status">'+esc(state.msg)+'</p>':''}
function render(){
 if(!player)return home();const c=ch(),p=state.pos;let title=c.name,body='',who='',line='',label='Bab '+c.n+' · '+c.when,bg=['sort','evidence','recap','gate','reason'].includes(state.step)?'sort':/gudang|ruang belakang/i.test(c.place)?'stockroom':/espresso|barista|mesin/i.test(c.place)?'espresso':/teras|sudut/i.test(c.place)?'cafe':'interior';
 const para=s=>'<p>'+esc(s)+'</p>';let go=(s,step)=>btn(s,"set('"+step+"')");
 switch(state.step){
 case 'arrive':title=c.place;body=para(c.intro)+btn('Temui tokoh　→',"set('scene')");break;
 case 'scene':{let s=c.scene[p]||'',sp=s.match(/^(.*?)\s+“(.+)”$/);who=sp?.[1]||(/Yumeng/.test(s)?'Yumeng':'');title=sp?.[1]||c.place;line=sp?.[2]||s;body=para(line)+'<div class="row">'+(p<c.scene.length-1?btn('Lanjut　→','next()'):btn('Periksa bukti',"startEvidence()"))+btn('Ke meja bukti','startEvidence()','quiet')+'</div>';break}
 case 'evidence':title='Meja bukti';body=evidenceDesk();break;
 case 'analysis':title='Jelaskan transaksi';body=analysisScreen();break;
 case 'documents':title='Pilah dokumen · '+(p+1)+' / 3';body=showDocumentTask();break;
 case 'choice':title=c.choice;body=opts(c.replies.map(x=>x[0]),'reply')+resultMessage()+(state.msg?btn('Pilah kartu　→','beginSort()'):'');break;
 case 'sort':{let card=getCard();title='Kartu sortir';body=para('Termasuk '+c.name+'?')+specimen(state.i,'sort',state.order[p])+(state.msg?resultMessage()+btn('Berikutnya　→','advanceSort()'):opts(['Ya','Tidak'],'sortCard'));break}
 case 'gate':{let [q,a,o]=quiz();title='Gerbang '+(p+1)+' / 4';body=para(q)+resultMessage()+(state.solved?btn('Pilih alasan　→',"setReason()"):opts(variants(a,o),'answer'))+btn('Petunjuk','hint()','quiet');break}
 case 'reason':{let card=c.cards[state.pos%c.cards.length];title='Alasan pencatatan';body=specimen(state.i,'sort',p%c.cards.length)+para('Alasan mana yang sesuai dengan kartu ini?')+(state.solved?resultMessage()+btn('Lanjut　→','advanceGate()'):opts(variants(card[2],['Warna bukti menentukan kelompok akun.','Semua transaksi dicatat sebagai modal.']),'reason'));break}
 case 'recap':{title='Rekap kartu akun';let q=recap()[p];body=para(q[0])+opts(variants(q[1],q[2]),'recAnswer');break}
 case 'result':{title='Halaman '+c.n+' terisi';body='<span class="stamp">'+state.score+' / 18 poin　'+('★'.repeat([7,11,15].filter(k=>state.score>=k).length))+'</span>'+para(c.close[0])+para(c.close.slice(1).join(' '))+btn('Tutup halaman　→','finishPage()');break}
 case 'ending':{let win=state.best.filter(x=>x!=null).length===133&&cash()>=619500000; title=win?'Sertifikat kepemilikan kafe':cash()<0?'Pintu kafe ditutup':'Peninjauan bank';body=para(win?(epilog[p]||epilog.at(-1)):cash()<0?'Kas kafe habis. Bu Ayu Muria membuka kembali buku latihanmu. Kamu bisa memperbaiki halaman yang sudah terisi.':'Pak Asep menutup map birunya. Kas kafe masih di bawah target. Perbaiki skor halaman terdahulu agar bank dapat menilai kembali.')+(win&&p<epilog.length-1?btn('Lanjut　→','next()'):win?btn('Simpan sertifikat','certificate()'):btn('Tinjau halaman','journal()'));break}
 default:return set('arrive')
 }stage(title,body,{hud:true,name:who,line,label,place:c.place,bg})
}
function startEvidence(){
 set('evidence',{sceneBookmark:state.pos,opened:state.opened??[],evidenceView:state.evidenceView??null});
}
function backToScene(){
 const pos=Number.isInteger(state.sceneBookmark)?state.sceneBookmark:0;
 set('scene',{pos:Math.max(0,Math.min(ch().scene.length-1,pos))});
}
function inspect(i){state.collection||={};state.collection[state.i]||=[];if(!state.collection[state.i].includes(i))state.collection[state.i].push(i);if(!state.opened.includes(i))state.opened.push(i);state.evidenceView=i;state.msg=ch().evidence[i][1];save();render()}
function reply(i){state.msg=ch().replies[i][1];save();render()}
function beginSort(){let order=ch().cards.map((_,i)=>i);for(let i=order.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}set('sort',{order})}
function sortCard(i){let card=getCard();state.msg=(['Ya','Tidak'][i]===card[1]?'Tepat. ':'Jawabannya '+card[1]+'. ')+card[2];save();render()}
function advanceSort(){state.pos+1<state.order.length?next():set('gate',{score:0,tries:0,solved:false})}
function answer(i){let [q,a,o]=quiz();let correct=variants(a,o)[i]===a;state.tries++;if(correct||state.tries>=3){state.solved=true;state.score+=correct?Math.max(0,3-state.tries):0;state.msg='Jawaban: '+a}else state.msg='Periksa lagi petunjuk dari bukti.';save();render()}
function hint(){pop('<h2>Petunjuk</h2><p>'+esc(ch().close[0])+'</p>')}
function setReason(){set('reason',{pos:state.pos,solved:false})}
function reason(i){let a=ch().cards[state.pos%ch().cards.length][2];let correct=variants(a,['Warna bukti menentukan kelompok akun.','Semua transaksi dicatat sebagai modal.'])[i]===a;if(correct)state.score++;state.solved=true;state.msg=(correct?'Tepat. ':'Alasan yang sesuai: ')+a;save();render()}
function advanceGate(){state.pos<3?set('gate',{pos:state.pos+1,tries:0,solved:false}):set('recap')}
function recap(){return itemBank(state.i).recap.map(q=>[q.title,q.answer,q.options])}
function recAnswer(i){let [,a,o]=recap()[state.pos];if(variants(a,o)[i]===a)state.score++;if(state.pos<5)return next();state.best[state.i]=Math.max(state.best[state.i]??0,state.score);set('result')}
function finishPage(){let first=chapters.findIndex((_,i)=>state.best[i]==null);if(first<0||cash()<0)return set('ending');catalog()}
function journal(){pop('<div class="eyebrow">Milik '+esc(player.name)+'</div><h2>Buku Besar Senja</h2><p>'+state.best.filter(x=>x!=null).length+' dari 133 halaman terisi.</p><h3>Catatan penyelidikan</h3><form id="noteform" class="fields"><label>Catatan baru<input id="noteinput" maxlength="400" required></label><button class="primary">Simpan catatan</button></form><div class="log">'+state.notes.map((n,i)=>'<p>'+esc(n)+' '+btn('Ubah','editNote('+i+')','quiet')+btn('Hapus','deleteNote('+i+')','quiet')+'</p>').join('')+'</div><h3>Halaman yang sudah terisi</h3><div class="log">'+state.best.map((x,i)=>x==null?'':btn(chapters[i].name+' · '+x+'/18','replay('+i+')','option')).join(' ')+'</div>');noteform.onsubmit=e=>{e.preventDefault();if(noteinput.value.trim())state.notes.push(noteinput.value.trim());save();journal()}}
function editNote(i){pop('<h2>Ubah catatan</h2><form id="editform" class="fields"><textarea id="editfield" maxlength="400" required>'+esc(state.notes[i])+'</textarea><button class="primary">Simpan perubahan</button></form>');editform.onsubmit=e=>{e.preventDefault();if(!editfield.value.trim())return;state.notes[i]=editfield.value.trim();save();journal()}}
function deleteNote(i){pop('<h2>Hapus catatan ini?</h2><p>'+esc(state.notes[i])+'</p>'+btn('Hapus','confirmNote('+i+')')+btn('Batal','journal()','quiet'))}
function confirmNote(i){state.notes.splice(i,1);save();journal()}
function replay(i){pop('<h2>Ulangi halaman '+(i+1)+'?</h2><p>Sesi bab yang sedang dikerjakan akan dimulai ulang. Skor terbaik setiap halaman tetap tersimpan.</p>'+btn('Ulangi bab','startReplay('+i+')')+btn('Batal','journal()','quiet'))}
function startReplay(i){modal.close();state.i=i;set('arrive')}
function account(){pop('<h2>'+esc(player.name)+'</h2><p>'+esc(roleNames[player.role]||player.role)+'</p>'+(player.role==='Super Admin'?btn('Pusat pengelola','office()'):'')+btn('Keluar','logout()','quiet'))}
async function logout(){if(!guest){try{await api('logout',{})}catch(x){return pop('<p>'+esc(x.message)+'</p>')}}player=null;modal.close();home()}
function chat(){if(guest)return pop('<h2>Room Kota Senja</h2><p>Masuk dengan akun pemain untuk mengirim pesan. Progres tamu tersimpan tersendiri.</p>'+btn('Masuk ke akun','toLogin()'));pop('<h2>Room Kota Senja</h2><form id="roomform" class="fields"><label>Kode room<input required pattern="[A-Za-z0-9_-]{1,24}" id="roomname" value="'+esc(room)+'"></label><button class="secondary">Masuk room</button></form><h3 id="roomtitle"></h3><div id="messages" class="log"></div><form id="chatform" class="fields"><label>Pesan<input required maxlength="300" id="chattext"></label><button class="primary">Kirim</button></form><output id="chatstatus"></output>');roomtitle.textContent='# '+room;roomform.onsubmit=e=>{e.preventDefault();room=roomname.value;chat()};chatform.onsubmit=async e=>{e.preventDefault();try{await api('chat',{room,body:chattext.value});chattext.value='';await refreshChat()}catch(x){chatstatus.textContent=x.message}};refreshChat();chatTimer=setInterval(refreshChat,4500)}
async function refreshChat(){let target=document.querySelector('#messages'),r=room;try{let rows=await api('chat?room='+encodeURIComponent(r));if(target?.isConnected&&r===room)target.innerHTML=rows.length?rows.map(m=>'<p><b>'+esc(m.name)+'</b>　'+esc(m.body)+(player.role!=='Player'?btn('Hapus','moderate('+Number(m.id)+')','quiet'):'')+'</p>').join(''):'<p>Belum ada pesan di room ini.</p>'}catch(x){if(target?.isConnected)target.textContent=x.message}}
async function moderate(id){try{await api('remove',{id});refreshChat()}catch(x){chatstatus.textContent=x.message}}
function toLogin(){modal.close();player=null;login()}
function certificate(){const text='B&B GAME\nSERTIFIKAT KEPEMILIKAN KAFE\n\nPemilik: '+player.name+'\n133 halaman Buku Besar Senja selesai.\nKas akhir: '+money(cash())+'\nPak Asep · Kota Senja';let u=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));let a=document.createElement('a');a.href=u;a.download='Sertifikat-BB-Game.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
let ctx,timer;document.querySelector('#audio').onclick=async function(){if(ctx){clearInterval(timer);await ctx.close();ctx=null;this.textContent='♪　Suara mati';this.setAttribute('aria-pressed','false');return}ctx=new AudioContext();await ctx.resume();let k=0;const melody=[261.63,329.63,392,293.66,349.23,440,329.63,392];function tone(){let osc=ctx.createOscillator(),g=ctx.createGain();osc.type='sine';osc.frequency.value=melody[k++%melody.length];g.gain.setValueAtTime(.0001,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.052,ctx.currentTime+.08);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+1.7);osc.connect(g);g.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+1.75)}tone();timer=setInterval(tone,1050);this.textContent='♪　Suara hidup';this.setAttribute('aria-pressed','true')};

const stops=[
 ['Meja dekat jendela','cafe','Yumeng','Yumeng meregang di samping pot tanaman. Tetes hujan jatuh dari ujung kumisnya.'],
 ['Meja kasir','interior','Riku','Bos, semua nota hari ini sudah kukumpulkan di meja. Mau mulai dari yang mana?'],
 ['Bar espresso','espresso','Rian','Mesin sudah panas. Aku simpan nota servisnya di samping penggiling kopi.'],
 ['Meja sortir','sort','Pak Asep','Mari kita cocokkan bukti yang terkumpul dengan halaman buku besar.'],
 ['Gudang belakang','stockroom','Bu Ayu Muria','Coba lihat rak ini. Kalau barang sudah datang tetapi faktur belum dibayar, apa saja yang berubah dalam buku kita?']
];
function explore(i=0,talk=false){const [place,bg,name,line]=stops[i];stage(place,(talk?'<p><b>'+esc(name)+'</b>　'+esc(line)+'</p>':btn(name==='Yumeng'?'Sapa Yumeng':'Bicara dengan '+name,'explore('+i+',true)'))+'<div class="choices">'+stops.map(([s],j)=>j===i?'':btn('Jalan ke '+s,'explore('+j+')','option')).join('')+'</div>'+btn('Kembali ke misi','render()','secondary'),{bg,place,name,full:!talk,line,label:'Jelajah Kota Senja',hud:true})}
