// Match the named object first. A case about buying a machine is not itself an invoice.
const exhibitTypes=[
 ['receipt',/^(?:struk|tumpukan struk|k[uw]itansi|kwitansi|tanda terima)/i,'Bukti penerimaan','Cari apa yang diterima atau dibayar, lalu cocokkan rinciannya dengan bukti lain.'],
 ['order',/^(nota pesanan|surat pesanan|pesanan mesin|daftar pesanan)/i,'Pesanan','Periksa barang atau jasa yang dipesan. Cari bukti terpisah untuk penyerahan dan pelunasannya.'],
 ['invoice',/^(faktur|nota|tagihan|lembar penagihan)/i,'Dokumen transaksi','Baca rincian transaksi. Periksa apakah pembayaran sudah terjadi atau masih terutang.'],
 ['bank',/^(rekening|saldo rekening|mutasi rekening|bukti (transfer|terima rekening)|notifikasi bank|slip pencairan|layar kurs)/i,'Informasi bank','Periksa apakah bukti menyatakan saldo, perubahan dana, atau informasi kurs.'],
 ['pay',/^(slip|bukti (bayar|pembayaran|setor|potong|pengambilan|iuran))/i,'Bukti keuangan','Perhatikan peristiwa yang dicatat dan pihak yang disebut dalam bukti.'],
 ['contract',/^(kontrak|akta|surat |sertifikat|polis|perjanjian|kesepakatan|berita acara)/i,'Dokumen tertulis','Cari hak, kewajiban, atau pernyataan yang tertulis di dokumen.'],
 ['ledger',/^(buku|neraca|rekap|laporan|daftar|kartu|kolom|ringkasan|gulungan)/i,'Lembar pencatatan','Periksa apa yang dirangkum dan cocokkan dengan bukti asalnya.'],
 ['time',/^(jadwal|kalender|tanggal)/i,'Penanda waktu','Perhatikan kapan transaksi terjadi dan kapan pembayaran atau penyerahan dijadwalkan.'],
 ['cash',/^(hitungan (laci|toples)|isi laci|lembar uang|koin |uang tunai|uang kertas)/i,'Pengamatan kas','Cocokkan jumlah yang diamati dengan saldo yang tercatat.'],
 ['stock',/^(hitungan (gudang|lemari|sisa)|stok |persediaan barang|foto karung)/i,'Pengamatan barang','Bandingkan kondisi atau jumlah barang dengan catatan persediaan.'],
 ['plan',/^(peta|denah)/i,'Denah ilustratif','Gunakan keterangan sumber untuk membaca fungsi lokasi.'],
 ['note',/^(catatan|aturan|kebijakan|pertanyaan|perkiraan|rencana|brosur|iklan|penawaran|tawaran|proyeksi)/i,'Informasi pendukung','Bedakan informasi, perkiraan, dan transaksi yang telah terjadi.']
];
const specimenMarks={
 receipt:'<path d="M26 10h44v56l-6-4-5 4-6-4-5 4-6-4-5 4-5-4-6 4z"/><path d="M33 23h29m-29 8h24m-24 9h28m-17 12h16"/>',
 invoice:'<path d="M17 8h61v57H17zM24 28h47m-47 9h47m-47 9h47M57 28v18m-14 10h28"/><path d="M24 17h19"/>',
 order:'<path d="M20 13h54v54H20zM36 8h23v10H36zM29 33l4 4 7-9m5 6h20M29 49l4 4 7-9m5 6h20"/>',
 bank:'<path d="m12 27 36-18 36 18zM15 61h66M24 32v23m16-23v23m16-23v23m16-23v23"/>',
 pay:'<path d="M14 17h68v41H14zM23 28h20m-20 9h12m17 7h20m-7-7 7 7-7 7"/>',
 contract:'<path d="M23 9h40l11 11v45H23zM63 9v12h11M31 29h36m-36 8h30m-30 9h16m2 13 6-7 2 5 8-3"/>',
 ledger:'<path d="M13 13h69v49H13zM24 13v49m-11-36h69m-69 12h69m-69 12h69m-20-24v36"/>',
 time:'<path d="M17 17h61v46H17zM17 29h61M30 10v14m34-14v14m-37 14h9m8 0h8m8 0h8m-41 12h9m8 0h8"/>',
 cash:'<path d="M9 19h62v33H9zM15 25h50v21H15z"/><ellipse cx="40" cy="35" rx="8" ry="9"/><ellipse cx="73" cy="52" rx="14" ry="6"/><path d="M59 52v7c0 8 28 8 28 0v-7"/>',
 stock:'<path d="m14 30 33-16 32 16-32 17zM14 30v22l33 16 32-16V30M47 47v21m-16-46 32 17"/>',
 plan:'<path d="m12 19 24-8 24 9 23-8v47l-23 8-24-9-24 9zM36 11v47m24-38v47"/>',
 note:'<path d="M19 12h58v48H19zM26 26h40m-40 9h35m-35 9h27"/>',
 case:'<path d="M10 23h29l7 6h40v32H10zM17 23V13h54v16M25 19h23"/>'
};
function specimen(index,section,k){
 const c=chapters[index],isCard=section==='sort',row=(isCard?c.cards:c.evidence)[k];
 const label=row[0],body=isCard?label:row[1];
 const type=exhibitTypes.find(t=>t[1].test(label))||['case',null,isCard?'Kartu situasi':'Petunjuk kasus','Cari informasi yang dapat didukung oleh bukti ini.'];
 const [kind,,family,tip]=type;
 const title=isCard?family:label;
 const values=[...new Set(body.match(/Rp\s?[\d.,]+(?:\s?(?:ribu|juta|miliar|triliun))?/gi)||[])];
 const detailTable=(rows)=>'<dl class="docFields">'+rows.map(([field,value])=>'<div><dt>'+esc(field)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>';
 let fields='';
 if(!isCard&&index===0&&k===2)fields=detailTable([['Toko','Toko Sinar'],['Barang','Kertas dan tinta'],['Metode','Tunai'],['Jumlah','Rp100.000']]);
 else if(!isCard&&index===6&&k===0)fields=detailTable([['Pesanan','200 gelas kopi'],['Nilai','Rp5 juta'],['Termin','30 hari'],['Penerima','Kantor Bu Lestari']]);
 else if(!isCard&&index===73&&k===0)fields=detailTable([['Barang','Kopi'],['Kuantitas','100 bungkus'],['Jumlah tagihan','Rp5 juta'],['Termin','Kredit 30 hari']]);
 else if(!isCard&&index===1&&k===0)fields=detailTable([['Jenis rekening','Giro'],['Pemilik','Kafe B&B Cafe'],['Saldo','Rp18 juta']]);
 else if(['invoice','receipt','order','pay','bank'].includes(kind)){
   const terms=body.match(/(?:tempo|kredit)\s+\d+\s+(?:hari|bulan)|belum dibayar|dibayar tunai|secara tunai|sudah dibayar|belum dilunasi/ig)||[];
   const rows=[...values.map(v=>['Nominal pada bukti',v]),...terms.map(t=>['Keterangan pembayaran',t])];
   if(rows.length)fields=detailTable(rows);
 }
 const reference='KS / '+String(index+1).padStart(3,'0')+' / '+(isCard?'S':'B')+(k+1);
 const stamp=kind==='receipt'?'Rincian penerimaan':kind==='bank'?'Informasi rekening':kind==='invoice'?'Rincian dokumen':kind==='contract'?'Isi dokumen':kind==='stock'||kind==='cash'?'Hasil pengamatan':'Keterangan';
 const image='<svg class="docMark" viewBox="0 0 96 76" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">'+specimenMarks[kind]+'</svg>';
 return '<figure class="specimen type-'+kind+'"><header>'+image+'<div><small>'+esc(isCard?'Kartu sortir · '+(k+1):family)+'</small><h3>'+esc(title)+'</h3></div></header><div class="specBody"><small>'+stamp+'</small><p>'+esc(body)+'</p></div>'+(fields|| (values.length?'<div class="specAmounts"><small>Nominal yang disebut</small><b>'+esc(values.join(' · '))+'</b></div>':''))+'<figcaption><span>Simulasi pembelajaran</span><span>'+reference+'</span></figcaption></figure>'+evidenceImage(index,section,k,kind,family);
}
function evidenceDesk(){
 return btn(Number.isInteger(state.sceneBookmark)?'Kembali ke dialog terakhir':'Kembali ke awal dialog','backToScene()','secondary')+'<p>Buka ketiga bukti di meja ini. Setelah itu, pilih Pilah dokumen untuk mencocokkan petunjuk dengan buktinya.</p><div class="exhibitShelf">'+ch().evidence.map(([name],k)=>'<button onclick="inspect('+k+')"><small>Bukti '+(k+1)+'</small><b>'+esc(name)+'</b><span>'+(state.opened.includes(k)?'Sudah diperiksa':'Periksa')+'</span></button>').join('')+'</div>'+(Number.isInteger(state.evidenceView)?specimen(state.i,'evidence',state.evidenceView):'')+(state.opened.length===ch().evidence.length?btn('Pilah dokumen',"set('documents',{docAnswered:false})"):'');
}
function showDocumentTask(){
 const bank=itemBank(state.i).documents, q=bank[state.pos];
 const clue='<blockquote class="docClue">'+esc(ch().evidence[state.pos][1])+'</blockquote>';
 if(state.docAnswered){
   const final=state.pos+1===bank.length;
   return clue+resultMessage()+btn(final?'Jelaskan transaksi':'Lanjut ke soal '+(state.pos+2)+' dari '+bank.length,'nextDocument()')+
     '<details class="docReview"><summary>Lihat dokumen sumber</summary>'+specimen(state.i,'evidence',state.pos)+'</details>';
 }
 const rows=variants(q.answer,q.options).map((name,i)=>'<label class="docOption"><input name="doc" type="radio" value="'+i+'" required><span>'+esc(name)+'</span></label>').join('');
 return '<p>Baca petunjuknya. Pilih dokumen yang cocok, lalu tekan <b>Periksa jawaban</b>.</p>'+clue+
 '<form id="docForm" onsubmit="submitDocument(event)"><fieldset class="docOptions"><legend>Di dokumen mana kamu menemukan petunjuk ini?</legend>'+rows+'</fieldset><button class="primary" type="submit">Periksa jawaban</button> <output id="docStatus" role="status"></output></form>'+
 '<details class="docReview"><summary>Baca ulang tiga bukti</summary>'+ch().evidence.map((_,i)=>specimen(state.i,'evidence',i)).join('')+'</details>';
}
async function submitDocument(e){
 e.preventDefault();
 const form=e.currentTarget;
 if(submitting||state.docAnswered||!form.reportValidity())return;
 const status=form.querySelector('output');
 status.textContent=guest?'Memeriksa…':'Menyimpan jawaban…';
 await chooseDocument(Number(form.elements.doc.value));
 if(form.isConnected)status.textContent='Pilih Periksa jawaban untuk mencoba lagi.';
 else app.querySelector('.panel .primary')?.focus();
}
function chooseDocument(i){
 if(state.docAnswered)return;
 const q=itemBank(state.i).documents[state.pos],pick=variants(q.answer,q.options)[i];
 state.docAnswered=true;
 state.msg=pick===q.answer?'Tepat. Sumber informasi ini adalah '+q.answer+'.':'Kamu memilih '+pick+'. Sumber yang sesuai adalah '+q.answer+'.';
 save();render();
}
function nextDocument(){
 if(state.step!=='documents'||!state.docAnswered)return;
 if(state.pos+1===ch().evidence.length)set('analysis',{analysisSent:false,analysisDraft:{conclusion:'',reason:''}});
 else set('documents',{pos:state.pos+1,docAnswered:false});
}

function analysisScreen(){
 const q=itemBank(state.i).analysis[0],d=state.analysisDraft||{};
 if(state.analysisSent)return '<p role="status">'+(guest?'Uraian tersimpan di browser ini.':'Jawabanmu sudah tersimpan. Dosen bisa membaca alasanmu.')+'</p><p><b>Kesimpulanmu</b><br>'+esc(d.conclusion)+'</p><p><b>Alasanmu</b><br>'+esc(d.reason)+'</p>'+btn('Lanjut ke kesimpulan',"set('choice')")+btn('Pelajari jurnal debit–kredit','openJournalLesson()','secondary');
 return '<p>'+esc(q.title)+'</p><details class="docReview"><summary>Periksa kembali tiga bukti</summary>'+ch().evidence.map((_,i)=>specimen(state.i,'evidence',i)).join('')+'</details><form class="fields analysisForm" oninput="draftAnalysis(this)" onsubmit="submitAnalysis(event)"><label>'+(state.i===0?'Saldo buku kas setelah pencatatan':'Kesimpulan transaksi')+'<input required name="conclusion" maxlength="400" value="'+esc(d.conclusion||'')+'"></label><label>Alasan berdasarkan bukti<textarea required name="reason" rows="4" maxlength="1600">'+esc(d.reason||'')+'</textarea></label><small>'+(state.i===0?'Jelaskan hubungan catatan Riku, struk Toko Sinar, dan hitungan laci.':'Sebutkan nama bukti, fakta yang kamu baca, dan bagaimana fakta itu mendukung kesimpulanmu.')+'</small><button class="primary">Simpan uraian</button><output role="status"></output></form>';
}
function draftAnalysis(form){
 state.analysisDraft={conclusion:form.elements.conclusion.value,reason:form.elements.reason.value};save();
}
async function submitAnalysis(event){
 event.preventDefault();
 if(submitting||state.analysisSent)return;
 const form=event.currentTarget;
 draftAnalysis(form);
 const raw=JSON.stringify(state.analysisDraft);
 if(!unpackAnalysis(raw)){form.querySelector('output').textContent='Isi kesimpulan dan alasan terlebih dahulu.';return}
 form.querySelector('output').textContent='Menyimpan uraian…';
 for(const field of [form.elements.conclusion,form.elements.reason])field.readOnly=true;
 try{await recordAnalysis(raw)}finally{for(const field of [form.elements.conclusion,form.elements.reason])field.readOnly=false;if(form.isConnected)form.querySelector('output').textContent='Pilih Simpan uraian untuk mencoba lagi.'}
}
