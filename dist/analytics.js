function learningItems(data,events,awards){
 const items=new Map();
 function add(key,topic,section,q,school=0){
   items.set(key,{key,topic,section,title:q.title,answer:q.answer,school,results:new Map()});
 }
 chapters.forEach((c,i)=>Object.entries(itemBank(i)).forEach(([section,qs])=>{
   if(section!=='choice')qs.forEach((q,k)=>add([i,section,k].join('/'),c.name,sectionNames[section],q));
 }));
 for(const m of data.modules)m.questions.forEach((q,k)=>add('m/'+m.id+'/'+k,'Modul · '+m.title+' (#'+m.id+')','Kuis modul',{title:q.text,answer:q.options[q.key]},m.school));
 for(const e of events){
   const q=items.get([e.chapter,e.section,e.item].join('/'));
   if(q){const written=e.section==='analysis'?unpackAnalysis(e.pick):null;
     q.results.set(e.name,{status:e.correct===null?'Perlu ditinjau':!e.correct?'Masih salah':e.priorWrong?'Benar setelah perbaikan':'Benar',pick:written?written.conclusion+' — '+written.reason:e.pick});
   }
 }
 const modules=new Map(data.modules.map(m=>[m.id,m]));
 for(const a of awards){const m=modules.get(a.module);if(m)JSON.parse(a.answers).forEach((v,k)=>{
   const q=m.questions[k];if(q)items.get('m/'+m.id+'/'+k).results.set(a.name,{status:v===q.key?'Benar':'Masih salah',pick:q.options[v]});
 })}
 return [...items.values()];
}
async function learningAnalytics(){
 pop('<h2>Analitik hasil belajar</h2><div id="learningReport" aria-live="polite">Memuat hasil siswa…</div>');
 const box=inside.querySelector('#learningReport');
 async function pages(kind){
   const all=[];let after=0;
   while(box.isConnected){
     const page=await api('analytics?kind='+kind+'&after='+after);all.push(...page);
     if(page.length<250)break;
     after=page.at(-1).id;
   }return all;
 }
 try{
   const [data,events,awards]=await Promise.all([api('analytics'),pages('series'),pages('modules')]);
   if(!box.isConnected)return;
   const items=learningItems(data,events,awards),topics=[...new Set(items.map(q=>q.topic))];
   box.innerHTML='<div class="fields">'+field('Siswa',select('learner',option('','Semua siswa')+data.students.map(s=>option(s.name,s.name)).join('')))+field('Materi',select('topic',option('','Semua materi')+topics.map(t=>option(t,t)).join('')))+'</div><section class="learningBody"></section>';
   const learner=box.querySelector('[name=learner]'),topic=box.querySelector('[name=topic]'),body=box.querySelector('.learningBody');
   function draw(){
     const cohort=data.students.filter(s=>!learner.value||s.name===learner.value);
     const rows=items.filter(q=>!topic.value||q.topic===topic.value).map(q=>{
       const eligible=q.school?cohort.filter(s=>s.school===q.school):cohort;
       let wrong=0,right=0,recovered=0,manual=0;
       for(const [name,r] of q.results){
         if(learner.value&&name!==learner.value)continue;
         if(r.status==='Masih salah')wrong++;
         else if(r.status==='Perlu ditinjau')manual++;
         else{right++;if(r.status==='Benar setelah perbaikan')recovered++}
       }
       return {q,eligible,wrong,right,recovered,manual,blank:eligible.length-wrong-right-manual};
     }).filter(r=>r.eligible.length);
     rows.sort((a,b)=>b.wrong-a.wrong||b.wrong/(b.right+b.wrong||1)-a.wrong/(a.right+a.wrong||1));
     const sum=k=>rows.reduce((n,r)=>n+r[k],0);
     body.innerHTML='<p>'+cohort.length+' siswa · Untuk tiap soal, laporan ini memakai jawaban terakhir siswa.</p>'+table(['Masih salah','Benar','Dari yang benar, setelah perbaikan','Uraian untuk ditinjau'],[[sum('wrong'),sum('right'),sum('recovered'),sum('manual')]])+'<h3>Soal yang perlu dibahas</h3><p>Soal di urutan teratas paling banyak dijawab salah pada percobaan terakhir. Persentasenya hanya menghitung siswa yang sudah mencoba soal itu.</p><div class="difficulty"></div><h3>Lihat jawaban per soal</h3><label>Pilih soal<select class="itemSelect"></select></label><div class="itemDetail"></div><button class="secondary exportLearning">Unduh rekap per soal (CSV)</button>';
     const picker=body.querySelector('.itemSelect'),detail=body.querySelector('.itemDetail'),chart=body.querySelector('.difficulty');
     const label=r=>r.q.topic+' · '+r.q.section+' · '+r.q.title;
     picker.innerHTML=rows.map((r,i)=>option(i,label(r))).join('');
     function show(i){
       const r=rows[i];if(!r){detail.textContent='Belum ada siswa yang cocok dengan pilihan ini.';return}
       picker.value=String(i);
       detail.innerHTML='<h4>'+esc(r.q.title)+'</h4><p>'+esc(r.q.topic)+' · '+esc(r.q.section)+'</p><p>'+r.blank+' belum menjawab · '+r.wrong+' masih salah · '+r.right+' benar · '+r.manual+' perlu ditinjau.</p>'+(r.q.answer!==null?'<p>Kunci: '+esc(r.q.answer)+'</p>':'')+table(['Siswa','Hasil terakhir','Jawaban siswa'],r.eligible.map(s=>{const result=r.q.results.get(s.name);return [s.name,result?.status||'Belum menjawab',result?.pick]}));
     }
     picker.onchange=()=>show(Number(picker.value));show(0);
     for(const [i,r] of rows.slice(0,10).entries()){
       if(!r.wrong)break;
       const fraction=Math.round(100*r.wrong/(r.wrong+r.right));
       const button=document.createElement('button');button.className='ledgerCard';
       button.innerHTML='<b>'+esc(label(r))+'</b><progress max="100" value="'+fraction+'"></progress><span>'+r.wrong+' dari '+(r.wrong+r.right)+' siswa · '+fraction+'%</span>';
       button.onclick=()=>{show(i);detail.scrollIntoView({block:'nearest'})};chart.append(button);
     }
     if(!chart.children.length)chart.textContent='Belum ada jawaban terakhir yang tercatat salah pada pilihan ini.';
     body.querySelector('.exportLearning').onclick=()=>csvDownload('Analitik-hasil-belajar.csv',[['Siswa atau cakupan','Materi','Tahap','Soal','Masih salah','Benar','Benar setelah perbaikan','Belum menjawab','Perlu ditinjau'],...rows.map(r=>[learner.value||'Semua siswa',r.q.topic,r.q.section,r.q.title,r.wrong,r.right,r.recovered,r.blank,r.manual])]);
   }
   learner.onchange=topic.onchange=draw;draw();
 }catch(error){if(box.isConnected)box.textContent=error.message}
}
