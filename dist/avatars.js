// The compact code follows the order of controls below. Only palette indices are stored.
const avatarOptions=[
 ['Karakter',['Laki-laki','Perempuan']],
 ['Wajah',['Bulat','Oval','Rahang tegas','Pipi berlesung']],
 ['Warna kulit',['Gading','Kuning langsat','Sawo matang','Cokelat tua']],
 ['Rambut',['Belah samping','Bob pendek','Ikal','Panjang','Cepak']],
 ['Warna rambut',['Hitam kopi','Cokelat','Tembaga','Abu perak']],
 ['Outfit',['Celemek barista','Kemeja kotak','Jaket denim','Sweter rajut','Overall','Jaket kampus']],
 ['Warna outfit',['Hijau sage','Biru teluk','Terakota','Kuning madu','Ungu plum','Merah bata']],
 ['Aksesori',['Tanpa aksesori','Kacamata bulat','Syal','Jepit bintang']]
];
const defaultAvatar='00000000', avatarCache=new Map();
function avatarCode(raw){
 return typeof raw==='string'&&raw.length===avatarOptions.length&&avatarOptions.every(([,items],i)=>/\d/.test(raw[i])&&Number(raw[i])<items.length)?raw:defaultAvatar;
}
function avatarImage(raw){
 const code=avatarCode(raw);
 if(avatarCache.has(code))return avatarCache.get(code);
 const [model,face,tone,cut,dye,outfit,color,extra]=Array.from(code,Number);
 const canvas=document.createElement('canvas');canvas.width=40;canvas.height=64;
 const c=canvas.getContext('2d');
 const paint=(x,y,w,h,ink)=>{c.fillStyle=ink;c.fillRect(x,y,w,h)};
 const skin=['#ffdfb9','#e9b88d','#bd815b','#86553e'][tone], ink='#322c31';
 const shade=['#ddaa87','#c68a69','#9c6048','#684130'][tone];
 const hair=['#373031','#6c4537','#a65b3d','#aaa6a0'][dye];
 const cloth=['#739278','#5186a4','#ca7956','#dcaa54','#94749c','#ae5a53'][color];
 const trim=['#48654d','#385d79','#91553f','#9a753e','#685374','#7f3c3a'][color];
 const shoulder=model?8:6, jaw=[4,5,2,4][face];
 // Shoes, trouser cuffs, arms, then layered fabric.
 paint(10,43,20,17,ink);paint(11,44,8,15,'#4a5361');paint(21,44,8,15,'#4a5361');
 paint(10,58,8,3,'#68808a');paint(22,58,8,3,'#68808a');
 paint(8,61,11,3,ink);paint(21,61,11,3,ink);
 paint(shoulder,29,40-shoulder*2,6,ink);paint(shoulder-2,33,44-shoulder*2,8,ink);
 paint(shoulder-1,34,6,9,cloth);paint(35-shoulder,34,6,9,cloth);
 paint(shoulder-1,42,5,5,skin);paint(36-shoulder,42,5,5,skin);
 paint(10,30,20,18,trim);paint(11,31,18,15,cloth);
 paint(16,26,8,5,shade);paint(18,30,4,2,skin);
 if(outfit===0){paint(14,30,2,9,'#564335');paint(24,30,2,9,'#564335');paint(13,36,14,13,'#67513e');paint(16,40,8,4,'#a4835e')}
 if(outfit===1){for(const x of [13,19,25])paint(x,32,2,14,trim);for(const y of [35,41])paint(11,y,18,2,trim);paint(20,31,1,15,'#f5e0c0')}
 if(outfit===2){paint(17,32,6,14,'#e9ddbd');paint(14,32,3,5,trim);paint(23,32,3,5,trim);paint(12,39,4,2,'#d6bc98')}
 if(outfit===3){for(let x=12;x<28;x+=4){paint(x,38,2,2,'#f0dcba');paint(x+2,40,2,2,'#f0dcba')}paint(11,44,18,3,trim)}
 if(outfit===4){paint(13,31,3,9,'#42566a');paint(24,31,3,9,'#42566a');paint(12,36,16,13,'#42566a');paint(16,39,8,4,'#62798a');paint(14,36,2,2,'#e3bd71')}
 if(outfit===5){paint(shoulder-1,34,5,8,'#e5d7b8');paint(36-shoulder,34,5,8,'#e5d7b8');paint(20,31,1,16,'#efe2c0');paint(23,35,3,4,'#edd49a')}
 // Stepped outlines give the different face shapes distinct silhouettes at map scale.
 paint(10,4,20,19,ink);paint(8,8,24,12,hair);
 if(cut===3){paint(7,10,6,22,hair);paint(27,10,6,22,hair)}
 paint(10,9,20,12,skin);paint(8,16,2,5,shade);paint(30,16,2,5,shade);
 paint(11,20,18,4,skin);paint(10+jaw,24,20-2*jaw,3,skin);
 paint(10,5,20,6,hair);paint(13,3,14,3,hair);
 if(cut===0){paint(10,9,12,3,hair);paint(10,12,6,3,hair)}
 if(cut===1){paint(8,8,4,15,hair);paint(28,8,4,15,hair);paint(12,10,16,3,hair)}
 if(cut===2){for(const [x,y] of [[8,7],[10,3],[15,1],[21,2],[26,3],[29,7]])paint(x,y,5,6,hair);paint(12,10,4,4,hair)}
 if(cut===3){paint(11,9,5,4,hair);paint(25,9,4,5,hair)}
 if(cut===4){paint(10,7,20,3,hair);paint(11,10,2,2,hair)}
 paint(13,15,4,1,hair);paint(23,15,4,1,hair);paint(15,17,2,3,ink);paint(24,17,2,3,ink);
 if(model){paint(14,17,2,1,ink);paint(25,17,2,1,ink)}
 paint(19,20,2,2,shade);paint(18,23,5,1,'#864d49');
 if(face===3){paint(13,21,2,1,shade);paint(25,21,2,1,shade);paint(22,22,2,1,'#864d49')}
 if(extra===1){c.strokeStyle=ink;for(const x of [12.5,21.5])c.strokeRect(x,15.5,7,5);paint(19,17,3,1,ink)}
 if(extra===2){paint(14,29,12,4,'#d9a74d');paint(22,32,4,8,'#c18843')}
 if(extra===3){paint(26,9,6,2,'#ffe190');paint(28,7,2,6,'#ffe190')}
 const image=canvas.toDataURL();if(avatarCache.size>200)avatarCache.clear();avatarCache.set(code,image);return image;
}
function wardrobe(){
 const current=avatarCode(player.avatar);
 pop('<h2>Ruang ganti</h2><form class="closet"><div class="mirror"><img alt="Pratinjau karaktermu"><b>'+esc(player.name)+'</b></div><div class="closetOptions">'+avatarOptions.map(([label,items],i)=>'<label>'+label+'<select>'+items.map((value,j)=>'<option value="'+j+'" '+(Number(current[i])===j?'selected':'')+'>'+value+'</option>').join('')+'</select></label>').join('')+'</div><div class="row"><button type="button" class="secondary" id="shuffleLook">Acak tampilan</button><button class="primary">Pakai karakter</button></div><output role="status"></output></form>');
 const form=inside.querySelector('.closet'),fields=[...form.querySelectorAll('select')],img=form.querySelector('img');
 const chosen=()=>fields.map(f=>f.value).join('');
 function preview(){img.src=avatarImage(chosen())}
 form.onchange=preview;preview();
 form.querySelector('#shuffleLook').onclick=()=>{fields.forEach(f=>f.selectedIndex=Math.floor(Math.random()*f.options.length));preview()};
 form.onsubmit=async e=>{
   e.preventDefault();const person=player,avatar=chosen(),button=form.querySelector('.primary');if(button.disabled)return;button.disabled=true;
   try{
     if(guest)localStorage.setItem('bb-guest-look',avatar);else await api('avatar',{avatar});
     if(player!==person)return;player.avatar=avatar;
     const self=document.querySelector('#walkerSelf img');if(self)self.src=avatarImage(avatar);
     if(form.isConnected)modal.close();
   }catch(error){form.querySelector('output').textContent=error.message}finally{button.disabled=false}
 };
}
