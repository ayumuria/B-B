const defaultPolicy={maintenance:false,teacherChat:true,studentChat:true,teacherReports:true,teacherLearn:true,studentLearn:true,teacherDraft:true,leaderboard:false,event:''};
const denied=()=>json({error:'Akun ini belum punya akses ke fitur tersebut.'},403);
const bad=message=>json({error:message},400);
const scopedRoom=(a,code)=>a.school?'s'+a.school+':'+code:code;
const logEntry=(run,a,action,target)=>run('INSERT INTO audit(actor,action,target,stamp) VALUES(?,?,?,?)',a.name,action,target,Date.now());
function validModule(m){
 const txt=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
 return m&&txt(m.title,120)&&txt(m.material,10000)&&Number.isInteger(m.pass)&&m.pass>=0&&m.pass<=100&&Number.isInteger(m.points)&&m.points>=0&&m.points<=10000&&typeof m.badge==='string'&&m.badge.length<=80&&Array.isArray(m.questions)&&m.questions.length>0&&m.questions.length<=30&&m.questions.every(q=>q&&txt(q.text,800)&&Array.isArray(q.options)&&q.options.length>=2&&q.options.length<=6&&q.options.every(o=>txt(o,300))&&new Set(q.options).size===q.options.length&&Number.isInteger(q.key)&&q.key>=0&&q.key<q.options.length);
}
async function governance({path,post,a,data,root,cfg,run,db}){
 const rows=async(s,...p)=>(await run(s,...p).all()).results;
 const mutate=async(action,target,statements)=>{await db.batch([...statements,logEntry(run,a,action,target)]);return json({ok:true})};
 const school=Number(data.school||0),name=String(data.name||'').trim().toLowerCase(),act=data.action;
 if(path==='office'){
   if(!root)return denied();
   const users=await rows("SELECT a.name,a.role,a.active,a.school,a.display,(SELECT COUNT(DISTINCT chapter) FROM responses r WHERE r.name=a.name AND section='recap' AND item=5) finished,(SELECT ROUND(100*AVG(correct),1) FROM responses r WHERE r.name=a.name) accuracy,(SELECT MAX(stamp) FROM (SELECT stamp FROM responses WHERE name=a.name UNION ALL SELECT stamp FROM awards WHERE name=a.name UNION ALL SELECT stamp FROM presence WHERE name=a.name)) recent FROM accounts a ORDER BY a.name");
   return json({users,schools:await rows('SELECT * FROM schools ORDER BY name'),links:await rows('SELECT * FROM guardians'),modules:await rows('SELECT * FROM modules ORDER BY id DESC'),audit:await rows('SELECT * FROM audit ORDER BY id DESC LIMIT 150'),awards:await rows('SELECT name,module,score,points,passed,stamp FROM awards ORDER BY stamp DESC'),cfg});
 }
 if(path==='portal'){
   if(a.role==='Parent')return json({modules:[],board:[],event:cfg.event});
   const modules=await rows("SELECT m.id,m.payload,w.score,w.points,w.passed FROM modules m LEFT JOIN awards w ON w.module=m.id AND w.name=? WHERE m.status='published' AND (m.school=0 OR m.school=?) ORDER BY m.id DESC",a.name,a.school);
   for(const m of modules){const body=JSON.parse(m.payload);delete m.payload;Object.assign(m,body);m.questions=m.questions.map(q=>({text:q.text,options:q.options}))}
   const board=cfg.leaderboard&&a.school?await rows("SELECT ac.name,SUM(w.points) points FROM awards w JOIN accounts ac ON ac.name=w.name JOIN modules m ON m.id=w.module WHERE ac.school=? AND ac.active=1 AND ac.role='Player' AND (m.school=0 OR m.school=ac.school) GROUP BY ac.name ORDER BY points DESC,ac.name LIMIT 10",a.school):[];
   return json({modules,board,event:cfg.event,draft:a.role==='Admin'&&a.school>0&&cfg.teacherDraft});
 }
 if(path==='take'&&post){
   const m=await run("SELECT * FROM modules WHERE id=? AND status='published' AND (school=0 OR school=?)",Number(data.id),a.school).first();if(!m)return denied();
   const body=JSON.parse(m.payload),picks=data.answers;
   if(!Array.isArray(picks)||picks.length!==body.questions.length||!picks.every((v,i)=>Number.isInteger(v)&&v>=0&&v<body.questions[i].options.length))return bad('Jawab semua soal dulu, lalu kirim.');
   const score=Math.round(100*body.questions.filter((q,i)=>q.key===picks[i]).length/picks.length),passed=score>=body.pass;
   await run('INSERT OR IGNORE INTO awards VALUES(?,?,?,?,?,?,?)',a.name,m.id,JSON.stringify(picks),score,passed?body.points:0,Number(passed),Date.now()).run();
   return json(await run('SELECT score,points,passed FROM awards WHERE name=? AND module=?',a.name,m.id).first());
 }
 if(path!=='manage'||!post)return denied();
 if(act==='draft'){
   if(!root&&!(a.role==='Admin'&&a.school>0&&cfg.teacherDraft))return denied();
   const target=root?school:a.school;
   if(target&&!await run('SELECT id FROM schools WHERE id=?',target).first())return bad('Institusi tidak ditemukan.');
   if(!validModule(data.module))return bad('Periksa materi, soal, opsi, kunci, dan aturan kelulusan.');
   return mutate('Unggah draf',data.module.title,[run("INSERT INTO modules(school,payload,status,author) VALUES(?,?,'draft',?)",target,JSON.stringify(data.module),a.name)]);
 }
 if(!root)return denied();
 if(act==='issueKey'||act==='revokeKey'){
   if(!school||!await run('SELECT 1 FROM schools WHERE id=?',school).first())return bad('Pilih institusi.');
   if(act==='revokeKey')return mutate('Cabut akses nilai',String(school),[run('DELETE FROM grade_keys WHERE school=?',school)]);
   const key=crypto.randomUUID();
   await db.batch([run('INSERT OR REPLACE INTO grade_keys VALUES(?,?,?)',school,await digestText(key),Date.now()+30*86400000),logEntry(run,a,'Terbitkan kunci nilai',String(school))]);
   return json({key});
 }
 if(act==='school'){
   const label=String(data.label||'').trim();if(!label||label.length>100)return bad('Isi nama institusi hingga 100 karakter.');
   return mutate('Simpan institusi',label,[school?run('UPDATE schools SET name=? WHERE id=?',label,school):run('INSERT INTO schools(name) VALUES(?)',label)]);
 }
 if(act==='config'){
   const c=data.cfg;
   if(!c||Object.keys(defaultPolicy).some(k=>typeof c[k]!==typeof defaultPolicy[k])||c.event.length>120)return bad('Konfigurasi tidak valid.');
   return mutate('Perbarui kebijakan','Sistem',[run('INSERT OR REPLACE INTO policies VALUES(1,?)',JSON.stringify(Object.fromEntries(Object.keys(defaultPolicy).map(k=>[k,c[k]]))))]);
 }
 if(act==='publish'||act==='archive'){
   const m=await run('SELECT * FROM modules WHERE id=?',Number(data.id)).first();if(!m)return bad('Modul tidak ditemukan.');
   return mutate(act==='publish'?'Terbitkan modul':'Arsipkan modul',String(m.id),[run('UPDATE modules SET status=? WHERE id=?',act==='publish'?'published':'archived',m.id)]);
 }
 if(act==='link'||act==='unlink'){
   const parent=String(data.parent||'');
   if(act==='link'&&!await run("SELECT 1 FROM accounts p JOIN accounts c ON c.school=p.school WHERE p.name=? AND c.name=? AND p.role='Parent' AND c.role='Player' AND p.school>0 AND p.active=1 AND c.active=1",parent,name).first())return bad('Pilih orang tua dan siswa aktif dari institusi yang sama.');
   return mutate(act==='link'?'Hubungkan wali':'Lepas wali',parent+' / '+name,[act==='link'?run('INSERT OR IGNORE INTO guardians VALUES(?,?)',parent,name):run('DELETE FROM guardians WHERE parent=? AND child=?',parent,name)]);
 }
 const target=await run('SELECT role,school FROM accounts WHERE name=?',name).first();
 if(target?.role==='Super Admin')return denied();
 if(act==='delete'){
   if(!target)return bad('Akun tidak ditemukan.');
   const clean=['sessions','presence','messages','responses','awards'].map(t=>run('DELETE FROM '+t+' WHERE name=?',name));
   return mutate('Hapus akun',name,[...clean,run('DELETE FROM guardians WHERE child=? OR parent=?',name,name),run('DELETE FROM accounts WHERE name=?',name)]);
 }
 if(!['create','edit'].includes(act))return bad('Tindakan tidak dikenal.');
 if(!/^[a-z0-9_]{3,24}$/.test(name)||!['Player','Parent','Admin'].includes(data.role)||typeof data.active!=='boolean'||typeof data.display!=='string'||data.display.length>90)return bad('Data akun tidak valid.');
 if(school&&!await run('SELECT id FROM schools WHERE id=?',school).first())return bad('Institusi tidak ditemukan.');
 if(act==='create'?target:!target)return bad('Periksa nama akun dan tindakan yang dipilih.');
 const pw=String(data.password||'');if((pw||act==='create')&&(pw.length<8||pw.length>120))return bad('Gunakan sandi 8–120 karakter.');
 const salt=crypto.randomUUID(),pass=pw?await hash(pw,salt):'';
 const params=[data.role,school,data.display,Number(data.active)];
 if(act==='create')return mutate('Buat akun',name,[run('INSERT INTO accounts(role,school,display,active,name,salt,pass) VALUES(?,?,?,?,?,?,?)',...params,name,salt,pass)]);
 const updates=[run('UPDATE accounts SET role=?,school=?,display=?,active=? WHERE name=?',...params,name),run('DELETE FROM sessions WHERE name=?',name),run('DELETE FROM presence WHERE name=?',name)];
 if(pw)updates.push(run('UPDATE accounts SET salt=?,pass=? WHERE name=?',salt,pass,name));
 if(target.school!==school||target.role!==data.role)updates.push(run('DELETE FROM guardians WHERE child=? OR parent=?',name,name));
 return mutate('Ubah akun',name,updates);
}

async function digestText(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('')}
