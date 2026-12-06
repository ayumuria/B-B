function itemBank(index) {
  const c=chapters[index], other=chapters[(index+1)%chapters.length], third=chapters[(index+10)%chapters.length];
  const item=(title,answer,others=[])=>({title,answer,options:[...new Set([answer,...others])].slice(0,3)});
  const reports=['Laporan laba rugi','Laporan posisi keuangan','Kertas kerja penutupan'];
  const statement=['Beban','Pendapatan'].includes(c.meta[1])?reports[0]:c.meta[1]==='Akun Penutup'?reports[2]:reports[1];
  const trim=s=>s.replace(/[.。]$/,'').trim();
  return {
    documents:c.evidence.map(([name,detail])=>item('Bukti mana yang memuat informasi ini? “'+detail+'”',name,c.evidence.map(e=>e[0]))),
    analysis:[{title:index===0?'Jika pembelian tunai Rp100.000 di Toko Sinar sudah dicatat kemarin, berapa saldo buku kas hari ini, dan bukti apa yang menguatkan jawabanmu?':'Dari tiga bukti pada kasus '+c.name+', peristiwa apa yang dapat kamu simpulkan? Hubungkan setidaknya dua bukti dan jelaskan dampaknya terhadap pencatatan akun ini.',answer:null,options:[],guide:index===0?'Rp1.400.000. Catatan Riku menunjukkan Rp1.500.000. Struk membuktikan pengeluaran tunai Rp100.000 yang belum tercatat. Saldo setelah dikurangi pengeluaran sesuai dengan hitungan laci Rp1.400.000.':'Periksa apakah kesimpulan sesuai dengan kasus, apakah fakta dari dua bukti dikenali dengan tepat, dan apakah pemain menjelaskan hubungan fakta tersebut dengan pencatatan.'}],
    choice:[{title:c.choice,answer:null,options:c.replies.map(x=>x[0])}],
    sort:c.cards.map(k=>item(k[0]+' — termasuk '+c.name+'?',k[1],['Ya','Tidak'])),
    gate:[item(c.qs[0][0],trim(c.qs[0][1]),[other.name,third.name]),item('Termasuk kelompok apa akun ini?',c.meta[1],['Aset','Beban','Ekuitas','Liabilitas']),item('Di mana akun ini disajikan atau digunakan?',statement,reports),item(c.qs[1][0],trim(c.qs[1][1]),['Transaksi ini tidak memerlukan pencatatan','Hanya tanggal transaksi yang perlu dicatat'])],
    reason:Array.from({length:4},(_,i)=>{const card=c.cards[i%c.cards.length];return item('Untuk kartu “'+card[0]+'”, alasan mana yang sesuai?',card[2],['Warna bukti menentukan kelompok akun.','Semua transaksi dicatat sebagai modal.'])}),
    recap:[item('Nama akun',c.name,[other.name,third.name]),item('Kelompok akun',c.meta[1],['Aset','Liabilitas','Ekuitas','Beban']),item('Subkelompok',c.meta[2],chapters.map(x=>x.meta[2])),item('Saldo normal',c.meta[3],['saldo normal Debit','saldo normal Kredit']),item('Tempat kejadian',c.place,chapters.map(x=>x.place)),item('Bukti pertama di meja',c.evidence[0][0],[other.evidence[0][0],third.evidence[0][0]])]
  };
}


function unpackAnalysis(raw){
 if(typeof raw!=='string'||raw.length>9000)return null;
 try{
   const {conclusion,reason}=JSON.parse(raw);
   if(typeof conclusion!=='string'||typeof reason!=='string'||!conclusion.trim()||!reason.trim()||conclusion.length>400||reason.length>1600)return null;
   return {conclusion,reason};
 }catch{return null}
}
