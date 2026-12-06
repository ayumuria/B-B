// Each printable sheet uses only details present in the learning material.
function evidenceImage(index, section, k, kind, family){
 const card=section==='sort', row=(card?chapters[index].cards:chapters[index].evidence)[k];
 const title=card?family:row[0], body=card?row[0]:row[1];
 const xml=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 function lines(value,limit){
   const result=[''];
   for(const word of value.split(/\s+/)){
     const i=result.length-1;
     if(result[i]&&result[i].length+word.length+1>limit)result.push(word);
     else result[i]+=(result[i]?' ':'')+word;
   }
   return result;
 }
 const headings=lines(title,27),details=lines(body,38);
 const amounts=body.match(/Rp\s?[\d.,]+(?:\s?(?:ribu|juta|miliar|triliun))?/gi)||[];
 const printedRows=[];
 if(amounts.length)printedRows.push(['Nominal dalam sumber',amounts.join(' · ')]);
 const terms=body.match(/(?:tempo|kredit) \d+ hari|dibayar tunai|belum dibayar/i);
 if(terms)printedRows.push(['Keterangan',terms[0]]);
 const start=100+headings.length*28, gridY=start+details.length*23+10;
 const records=printedRows.map(([label,value])=>[label,lines(value,22)]);
 const gridHeight=records.reduce((height,[,parts])=>height+14+parts.length*19,0);
 const foot=gridY+gridHeight+22,h=foot+40;
 let y=gridY;
 const grid=records.map(([label,parts])=>{
   const height=14+parts.length*19;
   const cells='<rect x="28" y="'+y+'" width="344" height="'+height+'" fill="none" stroke="#a69c80"/><path d="M174 '+y+'v'+height+'" stroke="#a69c80"/><text x="33" y="'+(y+21)+'" font-size="13">'+xml(label)+'</text>'+parts.map((part,i)=>'<text x="181" y="'+(y+21+i*19)+'" font-size="14">'+xml(part)+'</text>').join('');
   y+=height;return cells;
 }).join('');
 const paper=kind==='receipt'?'#fffdfa':kind==='bank'?'#eff8f6':'#fffbec';
 const textRows=(rows,y,size,step)=>rows.map((t,i)=>'<text x="28" y="'+(y+i*step)+'" font-size="'+size+'">'+xml(t)+'</text>').join('');
 const ruler=['ledger','bank','invoice','pay'].includes(kind)?'<path d="M27 '+(start-19)+'h344" stroke="#899d8c" stroke-width="3"/>':'';
 const barcode=kind==='receipt'?'<path d="M285 23v22m5-22v22m4-22v22m7-22v22m3-22v22m5-22v22m8-22v22" stroke="#374137" stroke-width="2"/>':'';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 '+h+'" width="400" height="'+h+'" font-family="sans-serif" fill="#28382f"><rect x="4" y="3" width="392" height="'+(h-8)+'" rx="5" fill="'+paper+'" stroke="#968b71"/><text x="28" y="35" font-size="13">ARSIP KAFE  /  '+(card?'KARTU SORTIR':'MEJA BUKTI')+'</text>'+(barcode||'<g transform="translate(320 8) scale(.52)" fill="none" stroke="#42594f" stroke-width="2.5">'+specimenMarks[kind]+'</g>')+'<path d="M28 50h344" stroke="#897650" stroke-dasharray="4 3"/>'+textRows(headings,82,23,28)+ruler+textRows(details,start,17,23)+grid+'<path d="M28 '+(foot-12)+'h344" stroke="#ad9e81"/><text x="28" y="'+(foot+10)+'" font-size="12">Faksimile pembelajaran · '+(index+1)+' / '+(card?'S':'B')+(k+1)+'</text></svg>';
 const uri='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 return '<details class="paperCopy"><summary>Lihat lembar bukti bergambar</summary><img src="'+uri+'" alt="'+esc(title+' — '+body)+'"><a download="Bukti-'+(index+1)+'-'+section+'-'+(k+1)+'.svg" href="'+uri+'">Unduh lembar bukti</a></details>';
}
const entries=[
 {chapter:0,proof:2,caption:'Pembelian tunai di Toko Sinar',when:'Kemarin sore',amount:100000,debit:'Perlengkapan',credit:'Kas',why:'Kertas dan tinta diasumsikan masih tersedia untuk dipakai. Perlengkapan bertambah di debit. Pembayaran mengurangi kas di kredit.',note:'Catatan Riku belum memuat pengeluaran. Setelah dicatat, saldo buku Rp1.500.000 menjadi Rp1.400.000, sesuai hitungan laci. Jika sudah dicatat kemarin, saldo tetap Rp1.400.000 dan transaksi ini tidak dijurnal dua kali.'},
 {chapter:6,proof:0,caption:'Penjualan kredit kepada Bu Lestari',when:'Saat kopi diterima',amount:5000000,debit:'Piutang Usaha',credit:'Penjualan Kopi',why:'Pesanan sudah diterima pelanggan. Hak kafe untuk menagih bertambah di debit dan pendapatan diakui di kredit.',note:'Contoh ini menunjukkan sisi penjualan. Dokumen tidak menyebutkan harga pokok kopi.'},
 {chapter:73,proof:0,caption:'Pembelian kopi secara kredit',when:'Saat pembelian',amount:5000000,debit:'Pembelian',credit:'Utang Usaha',why:'Dalam sistem periodik kafe, pembelian barang dagang dicatat di debit akun Pembelian. Kewajiban kepada pemasok bertambah di kredit.',note:'Termin 30 hari menyatakan batas pembayaran. Kas belum berkurang saat faktur diterima.'}
];
function journalLesson(which){
 const entry=entries[which], amount='Rp'+entry.amount.toLocaleString('id-ID');
 const options=entries.map((e,i)=>'<option value="'+i+'" '+(i===which?'selected':'')+'>'+esc(e.caption)+'</option>').join('');
 pop('<div class="eyebrow">Buku saku · Latihan terbimbing</div><h2>Dari bukti ke jurnal umum</h2><label>Contoh transaksi <select onchange="journalLesson(Number(this.value))">'+options+'</select></label>'+specimen(entry.chapter,'evidence',entry.proof)+'<p>Ketika membaca bukti, tentukan dulu apa yang bertambah atau berkurang. Buka kedua baris untuk membandingkan nilainya.</p><table class="posting"><caption>Jurnal umum · '+esc(entry.when)+'</caption><thead><tr><th>Akun</th><th>Debit</th><th>Kredit</th></tr></thead><tbody><tr><th>'+esc(entry.debit)+'</th><td><details><summary>Debit</summary>'+amount+'</details></td><td>—</td></tr><tr><th>'+esc(entry.credit)+'</th><td>—</td><td><details><summary>Kredit</summary>'+amount+'</details></td></tr></tbody><tfoot><tr><th>Total</th><td>'+amount+'</td><td>'+amount+'</td></tr></tfoot></table><p>'+esc(entry.why)+'</p><p>'+esc(entry.note)+'</p>');
}
function openJournalLesson(){journalLesson(Math.max(0,entries.findIndex(e=>e.chapter===state.i)))}
