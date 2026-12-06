const city=[
 ['B&B Cafe','interior','Riku','Semua bukti kas sudah kuletakkan di meja.','riku'],
 ['Menara Pinjaman','sort','Pak Asep','Cocokkan jadwal angsuran dengan pokok pinjaman.','asep'],
 ['Gudang Tagihan','stockroom','Surya','Sudahkah faktur ini dibayar? Periksa juga bukti pelunasannya.','surya'],
 ['Pasar Senja','cafe','Riku','Di pasar ada transaksi tunai dan kredit. Dua nota bisa terlihat serupa.','riku'],
 ['Pabrik Kopi','espresso','Rian','Mesin, bahan kopi, dan ongkos perawatan punya fungsi yang berbeda.','rian'],
 ['Ruang Pemilik','interior','Bu Ayu Muria','Periksa mana setoran pemilik dan mana pendapatan kafe.','ayu'],
 ['Brankas','stockroom','Pak Asep','Hitung yang ada di brankas, lalu cocokkan dengan buku.','asep'],
 ['Balai Kota','sort','Pak Jehan','Simpan dokumen pajak bersama bukti setornya.','jehan'],
 ['Meja Sudut','cafe','Yumeng','Yumeng menggeser map mendekat dengan kakinya.','yumeng'],
 ['Ruang Belakang','stockroom','Bu Ayu Muria','Periksa stok sebelum menarik kesimpulan dari catatan.','ayu'],
 ['Area Acara','cafe','Rian','Untuk pesanan acara, cek kapan pesanan diserahkan.','rian']
];
// Floor depth and adult height are fractions of each location's illustrated frame.
const cityScenes=[
 ['cafe',72,.46],['menara',70,.44],['gudang',72,.46],['pasar',65,.39],
 ['pabrik',68,.43],['pemilik',70,.48],['brankas',66,.45],['balai',69,.43],
 ['sudut',66,.46],['belakang',72,.46],['acara',65,.40]
];
function groundPoint(y){return Math.min(96,Math.max(cityScenes[walkZone][1],Math.round(y)))}
function actorStyle(x,y,animal=false){
 const foot=groundPoint(y),[scene,back,height]=cityScenes[walkZone];
 const depth=(foot-back)/(96-back);
 const scale=height*(.80+.48*depth)*(animal?.28:1);
 return 'left:'+x+'%;top:'+foot+'%;--body:'+ (scale*56.25).toFixed(2)+'cqw;z-index:'+foot;
}
function questZone(c){
 const text=c.place+' '+c.name;
 const rules=[[/pajak|PPN|PPh/i,7],[/gudang|stok|persediaan|perlengkapan/i,9],[/bank|pinjaman|obligasi|hipotek/i,1],[/tagihan|piutang|utang/i,2],[/mesin|espresso|pabrik/i,4],[/modal|ekuitas|pemilik|dividen/i,5],[/acara|katering/i,10],[/brankas|deposito/i,6],[/pasar|pedagang/i,3],[/sudut|jendela/i,8]];
 return rules.find(([p])=>p.test(text))?.[1]??0;
}
function travel(z,x=50){walkPos={x,y:76};modal.close();walk(z)}
function cityMap(){
 const points=[[65,70],[200,70],[335,70],[335,165],[335,260],[335,355],[200,355],[65,355],[65,260],[65,165],[200,165]];
 const target=questZone(ch());
 const road=points.map(p=>p.join(',')).join(' ')+' '+points[0].join(',');
 const pins=city.map(([place],i)=>{
   const [x,y]=points[i],status=[i===walkZone?'Kamu':'',i===target?'Misi':''].filter(Boolean).join(' · ');
   return '<button class="mapPin" style="left:'+x/4+'%;top:'+y/4+'%" onclick="travel('+i+')"><img alt="" src="/art/kota_'+cityScenes[i][0]+'.webp"><b>'+esc(place)+'</b>'+(status?'<small>'+status+'</small>':'')+'</button>';
 }).join('');
 pop('<h2>Peta Kota Senja</h2><p>Garis menunjukkan jalan antarlokasi. Ketuk tempat untuk berkunjung.</p><div class="townMap"><svg aria-hidden="true" viewBox="0 0 400 400"><polyline points="'+road+'" fill="none" stroke="#936a42" stroke-width="6" stroke-linejoin="round"/></svg>'+pins+'</div>');
}
function bag(){
 const collected=state.collection||{};
 const contents=chapters.map((c,i)=>{
 const ids=new Set(collected[i]||[]);
 const old=i===state.i?state:state.drafts?.[i];
 for(const k of old?.opened||[])ids.add(k);
 if(state.best[i]!=null)for(let k=0;k<c.evidence.length;k++)ids.add(k);
 return ids.size?'<details><summary>'+esc(c.name)+' · '+ids.size+' bukti</summary>'+[...ids].sort().map(k=>'<details><summary>'+esc(c.evidence[k][0])+'</summary>'+specimen(i,'evidence',k)+'</details>').join('')+'</details>':'';
 }).join('');
 pop('<h2>Tas bukti</h2>'+(contents||'<p>Tas masih kosong. Buka dokumen di Meja bukti untuk menyimpannya di sini.</p>'));
}
function pocket(){pop('<h2>Buku saku</h2><h3>'+esc(ch().name)+'</h3><p>'+esc(ch().intro)+'</p><p>Tujuan misi · '+esc(city[questZone(ch())][0])+'</p><div class="row">'+btn('Temui tokoh','meetQuest()')+btn('Jurnal debit–kredit','openJournalLesson()','secondary')+btn('Pilih akun','catalog()','secondary')+btn('Catatan pribadi','journal()','secondary')+'</div>')}
function meetQuest(){travel(questZone(ch()),62);talkHere()}
function nearNPC(){return Math.hypot(walkPos.x-72,walkPos.y-79)<23}
function interactCity(){if(nearNPC())talkHere();else pop('<h2>Dekati '+esc(city[walkZone][2])+'</h2><p>Berjalan ke arah tokoh, lalu tekan E.</p>'+btn('Dekati tokoh','approach()'))}
function approach(){modal.close();moveTo(64,73);talkHere()}
