const roleNames={'Super Admin':'Super Admin',Admin:'Guru',Player:'Siswa',Parent:'Orang tua'};
const switches={teacherReports:'Guru melihat evaluasi sekolah',teacherDraft:'Guru mengunggah draf',teacherLearn:'Guru mengikuti latihan',teacherChat:'Guru mengakses room',studentLearn:'Siswa mengirim jawaban dan mengikuti modul',studentChat:'Siswa mengakses room',leaderboard:'Tampilkan peringkat poin di sekolah',maintenance:'Aktifkan pemeliharaan'};
const option=(value,label)=>'<option value="'+esc(value)+'">'+esc(label)+'</option>';
const field=(label,html)=>'<label>'+esc(label)+html+'</label>';
const input=(name,attrs='')=>'<input name="'+name+'" '+attrs+'>';
const select=(name,html)=>'<select name="'+name+'">'+html+'</select>';
const formBox=(id,html,submit)=>'<form class="fields officeForm" id="'+id+'">'+html+'<button class="primary">'+esc(submit)+'</button><output role="status"></output></form>';
const table=(head,rows)=>'<div class="scrollTable"><table><thead><tr>'+head.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const when=t=>t?new Date(t).toLocaleString('id-ID'):'—';
function csvDownload(file,rows){
 const cell=v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';
 const url=URL.createObjectURL(new Blob(['\uFEFF',rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function bindForm(id,fn){
 const f=inside.querySelector('#'+id);if(!f)return;
 f.onsubmit=async e=>{e.preventDefault();const button=f.querySelector('button'),out=f.querySelector('output');button.disabled=true;out.textContent='Menyimpan…';
 try{await fn(Object.fromEntries(new FormData(f)),f);if(f.isConnected)out.textContent='Tersimpan.'}catch(error){out.textContent=error.message}finally{button.disabled=false}};
}
const tabs={summary:'Ringkasan',users:'Pengguna',schools:'Institusi & wali',modules:'Kurikulum',policy:'Pengaturan',logs:'Audit'};
function officeUnlock(tab){
 pop('<h2>Pusat pengelola</h2>'+formBox('unlock',field('Kunci panel Super Admin',input('key','type="password" autocomplete="off" required')),'Buka panel'));
 bindForm('unlock',async d=>{await api('unlock',d);await office(tab)});
}
async function office(tab='summary'){
 pop('<h2>Pusat pengelola</h2><p id="workLoad">Memuat…</p>');const loading=inside.querySelector('#workLoad');
 let data;try{data=await api('office')}catch(e){if(e.status===403)return officeUnlock(tab);loading.textContent=e.message;return}
 if(!loading.isConnected)return;
 const {users,schools,links,modules,audit,awards,cfg}=data;
 const schoolLabel=id=>schools.find(s=>s.id===id)?.name||'Belum ditetapkan';
 const schoolOpts=schools.map(s=>option(s.id,s.name)).join('');
 const names=role=>users.filter(u=>u.role===role&&u.active).map(u=>option(u.name,u.name+' · '+schoolLabel(u.school))).join('');
 const toolbar='<nav class="officeTabs">'+Object.entries(tabs).map(([k,v])=>btn(v,"office('"+k+"')",k===tab?'secondary':'option')).join('')+'</nav>';
 let html='';
 const schoolSelect=select('school',option(0,'Belum ditetapkan')+schoolOpts);
 const listHeaders=['Nama pengguna','Institusi','Status','Bab selesai / 133','Ketepatan jawaban objektif (%)','Aktivitas terakhir'];
 const students=users.filter(u=>u.role==='Player');
 const list=students.map(u=>[u.name,schoolLabel(u.school),u.active?'Aktif':'Nonaktif',u.finished,u.accuracy,when(u.recent)]);
 const awardHead=['Pemain','Modul','Skor (%)','Poin','Lulus','Waktu'];
 const grades=awards.map(w=>[w.name,JSON.parse(modules.find(m=>m.id===w.module)?.payload||'{}').title||w.module,w.score,w.points,w.passed?'Ya':'Belum',when(w.stamp)]);
 const submit=async (d)=>{await api('manage',d);await office(tab)};
 if(tab==='summary'){
 const assessed=students.filter(u=>u.accuracy!=null);const average=assessed.length?(assessed.reduce((sum,u)=>sum+u.accuracy,0)/assessed.length).toFixed(1)+'%':'Belum ada nilai';
 const active=students.filter(u=>u.recent>=Date.now()-7*86400000).length;
 html=btn('Analitik hasil belajar','learningAnalytics()')+'<h3>Aktivitas belajar</h3><p>'+active+' siswa beraktivitas dalam 7 hari · '+students.length+' akun siswa · '+students.filter(u=>u.finished===133).length+' menuntaskan seluruh bab. Rata-rata ketepatan siswa yang telah menjawab: '+average+'.</p><p>Ketepatan dihitung dari seluruh percobaan soal objektif. Uraian ditinjau terpisah.</p><button class="secondary" id="report">Unduh rekap siswa</button>'+table(listHeaders,list)+'<h3>Hasil modul tambahan</h3><button class="secondary" id="gradeExport">Unduh nilai modul</button>'+table(awardHead,grades);
 }else if(tab==='users'){
 html='<h3>Akun pengguna</h3>'+select('target',option('','Buat akun baru')+users.filter(u=>u.role!=='Super Admin').map(u=>option(u.name,u.name+' · '+roleNames[u.role])).join(''))+
 formBox('userEdit',field('Nama pengguna',input('name','required pattern="[a-z0-9_]{3,24}"'))+field('Nama tampilan',input('display','maxlength="90"'))+field('Peran',select('role',['Player','Admin','Parent'].map(r=>option(r,roleNames[r])).join('')))+field('Institusi',schoolSelect)+field('Status',select('active',option('1','Aktif')+option('0','Nonaktif')))+field('Kata sandi baru (kosongkan untuk mempertahankan)',input('password','type="password" minlength="8" maxlength="120" autocomplete="new-password"')),'Simpan akun')+'<button id="del" class="quiet" hidden>Hapus akun terpilih</button>';
 }else if(tab==='schools'){
 html=formBox('school',field('Institusi',select('school',option(0,'Institusi baru')+schoolOpts))+field('Nama institusi',input('label','required maxlength="100"')),'Simpan institusi')+formBox('link',field('Orang tua',select('parent',names('Parent')))+field('Siswa',select('name',names('Player')))+field('Tindakan',select('action',option('link','Hubungkan')+option('unlink','Lepas hubungan'))),'Simpan hubungan')+table(['Wali','Siswa'],links.map(l=>[l.parent,l.child]));
 }else if(tab==='policy'){
 html=formBox('config',Object.entries(switches).map(([k,v])=>'<label class="policyCheck"><input type="checkbox" name="'+k+'" '+(cfg[k]?'checked':'')+'>'+esc(v)+'</label>').join('')+field('Pengumuman event belajar (kosongkan untuk mengakhiri)',input('event','maxlength="120" value="'+esc(cfg.event)+'"')),'Simpan kebijakan');
 }else if(tab==='modules'){
 html='<p>Setiap revisi dibuat sebagai draf baru agar kunci dan nilai pada versi lama dapat ditelusuri.</p>'+moduleEditor(schoolOpts)+table(['ID','Modul','Institusi','Status','Penulis'],modules.map(m=>[m.id,JSON.parse(m.payload).title,m.school?schoolLabel(m.school):'Semua',m.status,m.author]))+
 formBox('publication',field('Pilih modul',select('id',modules.map(m=>option(m.id,'#'+m.id+' '+JSON.parse(m.payload).title)).join('')))+field('Tindakan',select('action',option('inspect','Baca atau revisi')+option('publish','Setujui dan terbitkan')+option('archive','Arsipkan'))),'Jalankan');
 }else html='<p>150 perubahan pengelolaan terakhir. Waktu mengikuti perangkat ini.</p>'+table(['Waktu','Pelaku','Tindakan','Sasaran'],audit.map(l=>[when(l.stamp),l.actor,l.action,l.target]));
 pop('<section class="office"><h2>Pusat pengelola</h2>'+toolbar+html+'</section>');
 if(tab==='summary'){inside.querySelector('#report').onclick=()=>csvDownload('Rekap-siswa.csv',[listHeaders,...list]);inside.querySelector('#gradeExport').onclick=()=>csvDownload('Nilai-modul.csv',[awardHead,...grades])}
 if(tab==='users'){
 const target=inside.querySelector('[name=target]'),f=inside.querySelector('#userEdit'),del=inside.querySelector('#del');
 function fill(){const u=users.find(u=>u.name===target.value);f.reset();for(const k of ['name','role','school','display','active'])if(u)f.elements[k].value=u[k];f.elements.name.readOnly=!!u;f.elements.password.required=!u;del.hidden=!u}target.onchange=fill;fill();
 bindForm('userEdit',d=>submit({...d,active:d.active==='1',action:target.value?'edit':'create'}));del.onclick=()=>{const name=target.value;pop('<h2>Hapus '+esc(name)+'?</h2><p>Akun, pesan, dan seluruh hasil belajar pemain ini akan dihapus. Untuk menutup akses sambil menyimpan nilai, pilih status Nonaktif.</p>'+formBox('confirmUser',field('Ketik nama pengguna',input('confirm','required')),'Hapus permanen')+btn('Batal',"office('users')",'quiet'));bindForm('confirmUser',d=>{if(d.confirm!==name)throw Error('Nama berbeda.');return submit({name,action:'delete'})})}
 }
 bindForm('school',d=>submit({...d,action:'school'}));bindForm('link',submit);
 bindForm('config',d=>submit({action:'config',cfg:{...Object.fromEntries(Object.keys(switches).map(k=>[k,d[k]==='on'])),event:d.event.trim()}}));
 if(tab==='policy'){
   const div=document.createElement('div');inside.querySelector('.office').append(div);
   div.innerHTML='<h3>Integrasi nilai sekolah</h3><p>API baca nilai modul tambahan. Gunakan GET /api/gradebook dengan header Authorization: Bearer dan kunci institusi. Untuk halaman berikutnya, kirim parameter after dari nilai next.</p>'+formBox('keyForm',field('Institusi',select('school',schoolOpts))+field('Tindakan',select('action',option('issueKey','Terbitkan atau ganti kunci 30 hari')+option('revokeKey','Cabut akses'))),'Terapkan')+'<output class="keyResult"></output>';
   bindForm('keyForm',async d=>{const res=await api('manage',d);div.querySelector('.keyResult').textContent=res.key?'Simpan kunci ini sekarang: '+res.key:'Akses integrasi dicabut.'});
 }
 if(tab==='modules'){wireModule(()=>office('modules'));bindForm('publication',async d=>{if(d.action!=='inspect')return submit(d);const m=modules.find(m=>m.id===Number(d.id));if(!m)throw Error('Pilih modul.');const f=inside.querySelector('#moduleDraft');f.elements.payload.value=JSON.stringify(JSON.parse(m.payload),null,2);f.elements.school.value=m.school;f.elements.payload.focus()})}
}
function moduleEditor(schools){
 const template={title:'Selisih kas',material:'Saldo buku Rp500.000. Struk pembelian tunai Rp50.000 belum dicatat.',pass:75,points:10,badge:'Pemeriksa kas',questions:[{text:'Berapa saldo buku setelah koreksi?',options:['Rp450.000','Rp500.000','Rp550.000'],key:0}]};
 return formBox('moduleDraft',(schools===null?'':field('Sasaran',select('school',option(0,'Semua institusi')+schools)))+field('Impor berkas JSON (opsional)',input('file','type="file" accept=".json,application/json"'))+field('Materi, soal, aturan lulus dan hadiah', '<textarea name="payload" required rows="12">'+esc(JSON.stringify(template,null,2))+'</textarea>')+'<small>pass = batas lulus (%), points = hadiah saat lulus, badge = lencana, key = indeks jawaban benar (mulai dari 0). Satu pengumpulan per siswa per versi.</small>','Kirim draf');
}
function wireModule(done){
 const f=inside.querySelector('#moduleDraft');
 f.elements.file.onchange=async()=>{const file=f.elements.file.files[0];if(!file)return;try{if(file.size>100000)throw Error('Maksimal 100 KB.');f.elements.payload.value=JSON.stringify(JSON.parse(await file.text()),null,2)}catch(e){f.querySelector('output').textContent=e.message}};
 bindForm('moduleDraft',async d=>{await api('manage',{action:'draft',school:Number(d.school||0),module:JSON.parse(d.payload)});await done()});
}
async function curriculum(){
 if(guest)return pop('<h2>Ruang belajar</h2><p>Masuk dengan akun untuk melihat modul dan menyimpan nilai.</p>');
 try{
 const p=await api('portal');
 pop('<h2>Ruang belajar</h2>'+(p.event?'<p class="msg">'+esc(p.event)+'</p>':'')+(p.modules.length?p.modules.map(m=>'<button class="ledgerCard" data-module="'+m.id+'"><b>'+esc(m.title)+'</b><small>'+(m.score==null?'Mulai · lulus '+m.pass+'%':m.score+'% · '+(m.passed?'Lulus':'Belum lulus'))+'</small></button>').join(''):'<p>Belum ada modul yang diterbitkan untuk institusimu.</p>')+(p.board.length?'<h3>Peringkat sekolah</h3>'+table(['Pemain','Poin'],p.board.map(r=>[r.name,r.points])):'')+(p.draft?moduleEditor(null):''));
 if(p.draft)wireModule(curriculum);
 inside.querySelectorAll('[data-module]').forEach(b=>b.onclick=()=>{const m=p.modules.find(m=>m.id===Number(b.dataset.module));pop('<h2>'+esc(m.title)+'</h2><p class="material">'+esc(m.material)+'</p>'+(m.score==null?formBox('take',m.questions.map((q,i)=>field(q.text,select('q'+i,'<option value="">Pilih jawaban</option>'+q.options.map((o,k)=>option(k,o)).join('')))).join(''),'Kumpulkan jawaban'):'<p>Skor '+m.score+'% · '+m.points+' poin'+(m.passed&&m.badge?' · Lencana '+esc(m.badge):'')+'</p>')+btn('Daftar modul','curriculum()','quiet'));bindForm('take',async d=>{const answers=m.questions.map((q,i)=>d['q'+i]===''?-1:Number(d['q'+i]));await api('take',{id:m.id,answers});await curriculum()})});
 }catch(e){pop('<h2>Ruang belajar</h2><p>'+esc(e.message)+'</p>')}
}
function parentPortal(){
 stopWalk();app.innerHTML='<section class="panel"><h2>Portal orang tua</h2><p>Pilih anak untuk membaca progres dan riwayat belajar.</p>'+btn('Lihat progres anak','evaluation()')+btn('Keluar','logout()','quiet')+'</section>';
}
