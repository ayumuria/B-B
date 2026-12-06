const json=(value,status=200,headers={})=>Response.json(value,{status,headers:{'Cache-Control':'no-store',...headers}});
async function hash(password,salt){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
 const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:100000},key,256);
 return Array.from(new Uint8Array(bytes),i=>i.toString(16).padStart(2,'0')).join('');
}
async function api(req,env,url){
 const db=env.DB;const run=(sql,...params)=>db.prepare(sql).bind(...params);
 const path=url.pathname.slice(5),post=req.method==='POST';
 if(post&&req.headers.get('origin')!==url.origin)return json({error:'Asal permintaan berbeda.'},403);
 const data=post?await req.json():{},token=req.headers.get('X-BB-Session')||(req.headers.get('Cookie')||'').match(/(?:^|; )bb_session=([a-f0-9-]+)/)?.[1]||'';
 if(!post&&req.method==='GET'&&path==='gradebook'){
   const bearer=req.headers.get('Authorization')||'';
   if(!/^Bearer [a-f0-9-]{36}$/.test(bearer))return denied();
   const key=await run('SELECT school FROM grade_keys WHERE digest=? AND expires>?',await digestText(bearer.slice(7)),Date.now()).first();
   if(!key)return denied();
   const after=Number(url.searchParams.get('after')||0);
   if(!Number.isSafeInteger(after)||after<0)return bad('Kursor tidak valid.');
   const records=(await run("SELECT w.rowid cursor,w.name,w.module,w.score,w.points,w.passed,w.stamp FROM awards w JOIN accounts a ON a.name=w.name JOIN modules m ON m.id=w.module WHERE a.role='Player' AND a.school=? AND a.active=1 AND (m.school=0 OR m.school=a.school) AND w.rowid>? ORDER BY w.rowid LIMIT 200",key.school,after).all()).results;
   return json({records,next:records.length===200?records[199].cursor:null});
 }
 if(post&&(path==='login'||path==='register')){
 const name=String(data.name||'').toLowerCase().trim(),pw=String(data.password||'');
 if(!/^[a-z0-9_]{3,24}$/.test(name)||pw.length<5||pw.length>120)return json({error:'Gunakan nama 3–24 huruf, angka, atau garis bawah dan sandi 5–120 karakter.'},400);
 if(path==='register'){const salt=crypto.randomUUID();const r=await run('INSERT OR IGNORE INTO accounts(name,salt,pass) VALUES(?,?,?)',name,salt,await hash(pw,salt)).run();if(!r.meta.changes)return json({error:'Nama sudah dipakai.'},409);}
 const a=await run('SELECT * FROM accounts WHERE name=?',name).first();
 if(!a||!a.active||await hash(pw,a.salt)!==a.pass)return json({error:'Cek lagi nama pengguna dan kata sandimu.'},401);
 const session=crypto.randomUUID();await run('INSERT INTO sessions(token,name,expires) VALUES(?,?,?)',session,name,Date.now()+86400000).run();
 return json({name,role:a.role,avatar:a.avatar,session},200,{'Set-Cookie':'bb_session='+session+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400'});
 }
 const a=await run('SELECT accounts.name,role,school,elevated,avatar FROM sessions JOIN accounts ON sessions.name=accounts.name WHERE active=1 AND token=? AND expires>?',token,Date.now()).first();
 if(!a)return json({error:'Masuk dulu untuk melanjutkan.'},401);
 const root=a.role==='Super Admin'&&a.elevated===1;
 const cfg={...defaultPolicy,...JSON.parse((await run('SELECT config FROM policies WHERE id=1').first())?.config||'{}')};
 if(path==='unlock'&&post&&a.role==='Super Admin'){
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(data.key||'')))),b=>b.toString(16).padStart(2,'0')).join('');
   if(digest!==env.OWNER_KEY_DIGEST)return json({error:'Kunci panel tidak cocok.'},403);
   await db.batch([run('UPDATE sessions SET elevated=1 WHERE token=?',token),logEntry(run,a,'Buka panel','')]);return json({ok:true});
 }
 if(path!=='logout'&&path!=='me'){
   if(a.role==='Super Admin'&&!root&&['office','roster','review','analytics','remove','manage'].includes(path))return json({error:'Buka Pusat pengelola dan masukkan kunci panel.'},403);
   if(cfg.maintenance&&!root)return json({error:'Game sedang dalam pemeliharaan.'},503);
   if(a.role==='Parent'&&!['roster','review','portal'].includes(path))return denied();
   if(!root&&['chat','presence'].includes(path)&&!cfg[a.role==='Admin'?'teacherChat':'studentChat'])return denied();
   if(!root&&['response','take'].includes(path)&&!(a.role==='Admin'?cfg.teacherLearn:cfg.studentLearn))return denied();
 }
 if(['portal','office','manage','take'].includes(path))return governance({path,post,a,data,root,cfg,run,db});
 if(post && path==='avatar'){
   if(typeof data.avatar!=='string'||!/^[01][0-3][0-3][0-4][0-3][0-5][0-5][0-3]$/.test(data.avatar)||data.avatar.length!==8)return bad('Pilihan karakter tidak tersedia.');
   await run('UPDATE accounts SET avatar=? WHERE name=?',data.avatar,a.name).run();
   return json({ok:true});
 }
 if(post && path==='presence'){
   const {room:code,zone,x,y}=data;const room=scopedRoom(a,code);
   if(typeof code!=='string'||!/^[-\w]{1,24}$/.test(code)||![zone,x,y].every(Number.isInteger)||zone<0||zone>10||x<5||x>95||y<28||y>96)return json({error:'Posisi tidak valid.'},400);
   const now=Date.now();
   await run('INSERT INTO presence VALUES(?,?,?,?,?,?) ON CONFLICT(name) DO UPDATE SET room=excluded.room,zone=excluded.zone,x=excluded.x,y=excluded.y,stamp=excluded.stamp',a.name,room,zone,x,y,now).run();
   if(data.local===true){
     const localRoom=room+':zona:'+zone;
     const peers=await run(`SELECT p.name,p.x,p.y,a.avatar,(SELECT body FROM messages m WHERE m.room=? AND m.name=p.name AND m.spoken>? ORDER BY m.id DESC LIMIT 1) AS bubble FROM presence p JOIN accounts a ON a.name=p.name WHERE p.room=? AND p.zone=? AND p.stamp>? ORDER BY p.name`,localRoom,now-9000,room,zone,now-12000).all();
     return json(peers.results);
   }
   return json((await run('SELECT name,x,y FROM presence WHERE room=? AND zone=? AND stamp>? ORDER BY name',room,zone,now-12000).all()).results);
 }
 if(post && path==='response'){
   if(data.player!==undefined&&a.name!==data.player)return json({error:'Masuk kembali ke akun pemain ini.'},401);
   const {chapter,section,item,pick,event}=data;
   const q=Number.isInteger(chapter)&&chapters[chapter]&&['analysis','documents','choice','sort','gate','reason','recap'].includes(section)&&Number.isInteger(item)&&itemBank(chapter)[section][item];
   if(!q||!(section==='analysis'?unpackAnalysis(pick):q.options.includes(pick))||typeof event!=='string'||!/^[-a-f0-9]{36}$/.test(event))return json({error:'Pilihan tidak sesuai soal.'},400);
   await run('INSERT OR IGNORE INTO responses(event,name,chapter,section,item,pick,correct,stamp) VALUES(?,?,?,?,?,?,?,?)',event,a.name,chapter,section,item,pick,q.answer===null?null:Number(pick===q.answer),Date.now()).run();
   return json({ok:true});
 }
 if(path==='analytics'){
   if(!root&&!(a.role==='Admin'&&cfg.teacherReports&&a.school>0))return denied();
   const scope="a.role='Player'"+(root?'':' AND a.school=?'),params=root?[]:[a.school];
   const rows=async(sql,...args)=>(await run(sql,...args).all()).results;
   const urlParams=url.searchParams;
   if(!urlParams.has('after')){
     const students=await rows('SELECT a.name,a.school FROM accounts a WHERE '+scope+' ORDER BY a.name',...params);
     const modules=await rows("SELECT m.id,m.school,m.payload FROM modules m WHERE (m.status='published' OR EXISTS(SELECT 1 FROM awards w WHERE w.module=m.id))"+(root?'':' AND (m.school=0 OR m.school=?)'),...params);
     return json({students,modules:modules.map(m=>({id:m.id,school:m.school,title:JSON.parse(m.payload).title,questions:JSON.parse(m.payload).questions}))});
   }
   const after=Number(urlParams.get('after'));
   if(!Number.isSafeInteger(after)||after<0)return bad('Posisi laporan tidak valid.');
   if(urlParams.get('kind')==='modules'){
     return json(await rows('SELECT w.rowid id,w.name,w.module,w.answers FROM awards w JOIN accounts a ON a.name=w.name JOIN modules m ON m.id=w.module WHERE '+scope+' AND (m.school=0 OR m.school=a.school) AND w.rowid>? ORDER BY w.rowid LIMIT 250',...params,after));
   }
   return json(await rows(`SELECT r.id,r.name,r.chapter,r.section,r.item,r.correct,r.pick,
      EXISTS(SELECT 1 FROM responses h WHERE h.name=r.name AND h.chapter=r.chapter AND h.section=r.section AND h.item=r.item AND h.correct=0 AND h.id<r.id) priorWrong
      FROM responses r JOIN accounts a ON a.name=r.name WHERE `+scope+` AND r.id>? AND r.id=(SELECT MAX(h.id) FROM responses h WHERE h.name=r.name AND h.chapter=r.chapter AND h.section=r.section AND h.item=r.item) ORDER BY r.id LIMIT 250`,...params,after));
 }
 if(path==='roster'||path==='review'){
   if(!root&&a.role!=='Parent'&&!(a.role==='Admin'&&cfg.teacherReports))return denied();
   const scope=root?'1=1':a.role==='Parent'?"a.role='Player' AND a.school=? AND EXISTS(SELECT 1 FROM guardians g WHERE g.child=a.name AND g.parent=?)":"a.role='Player' AND a.school=? AND a.school>0";
   const params=root?[]:a.role==='Parent'?[a.school,a.name]:[a.school];
   if(path==='roster')return json((await run("SELECT a.name,COUNT(DISTINCT r.chapter) started,COUNT(DISTINCT CASE WHEN r.section='recap' AND r.item=5 THEN r.chapter END) finished,COUNT(r.id) attempts,MAX(r.stamp) recent FROM accounts a LEFT JOIN responses r ON a.name=r.name WHERE "+scope+" GROUP BY a.name ORDER BY recent DESC,a.name",...params).all()).results);
   const name=url.searchParams.get('name'),after=Number(url.searchParams.get('after')||0);
   if(!await run('SELECT 1 FROM accounts a WHERE a.name=? AND '+scope,name,...params).first())return denied();
   return json((await run('SELECT id,chapter,section,item,pick,correct,stamp FROM responses WHERE name=? AND id>? ORDER BY id LIMIT 250',name,after).all()).results);
 }
 if(path==='me')return json(a);
 if(post&&path==='logout'){await run('DELETE FROM sessions WHERE token=?',token).run();return json({ok:true},200,{'Set-Cookie':'bb_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax'});}
 if(post&&path==='remove'&&(root||a.role==='Admin'&&cfg.teacherChat)){
 const clause=root?'':' AND substr(room,1,?)=?';const prefix=a.school?'s'+a.school+':':'';
 if(!root&&!prefix)return denied();
 await db.batch([run('DELETE FROM messages WHERE id=?'+clause,Number(data.id),...(root?[]:[prefix.length,prefix])),logEntry(run,a,'Moderasi pesan',String(data.id))]);return json({ok:true});}
 if(path==='chat'){const code=String(post?data.room:url.searchParams.get('room')).trim(),room=scopedRoom(a,code);if(!/^[\w-]{1,24}$/.test(code))return json({error:'Kode room tidak valid.'},400);
 if(post){const body=String(data.body||'').trim();if(!body||body.length>300)return json({error:'Pesan harus 1–300 karakter.'},400);
 if(data.zone!==undefined){
   const zone=data.zone,now=Date.now();
   if(!Number.isInteger(zone)||zone<0||zone>10||body.length>100)return json({error:'Pilih lokasi dan tulis paling banyak 100 karakter.'},400);
   const present=await run('SELECT name FROM presence WHERE name=? AND room=? AND zone=? AND stamp>?',a.name,room,zone,now-12000).first();
   if(!present)return json({error:'Tunggu sampai karaktermu terhubung di lokasi ini.'},409);
   await run('INSERT INTO messages(room,name,body,spoken) VALUES(?,?,?,?)',room+':zona:'+zone,a.name,body,now).run();
   return json({ok:true});
 }
 await run('INSERT INTO messages(room,name,body) VALUES(?,?,?)',room,a.name,body).run();return json({ok:true});}
 return json((await run('SELECT id,name,body FROM messages WHERE room=? ORDER BY id DESC LIMIT 40',room).all()).results.reverse());}
 return json({error:'Akses tidak tersedia.'},403);
}
