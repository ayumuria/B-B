from pathlib import Path
import json,base64,mimetypes,gzip
built=Path('dist/server/index.js');built.parent.mkdir(exist_ok=True)
assets={}
for p in Path('dist').rglob('*'):
 if p.is_file() and 'server' not in p.parts and '.openai' not in p.parts:
  url='/'+str(p.relative_to('dist'));b=p.read_bytes();compress=p.suffix in ('.js','.html','.css')
  assets[url]=[mimetypes.guess_type(p.name)[0],base64.b64encode(gzip.compress(b,mtime=0) if compress else b).decode(),compress]
built.write_text(Path('dist/data.js').read_text()+'\n'+Path('dist/questions.js').read_text()+'\n'+Path('governance.mjs').read_text()+'\n'+Path('api.mjs').read_text()+'\nconst files='+json.dumps(assets)+';\n'+'''export default {async fetch(req,env){const url=new URL(req.url);try{if(url.pathname.startsWith('/api/'))return await api(req,env,url);let f=files[url.pathname==='/'?'/index.html':url.pathname];if(!f)return new Response('Tidak ditemukan',{status:404});let b=Uint8Array.from(atob(f[1]),c=>c.charCodeAt(0));return new Response(f[2]?new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')):b,{headers:{'Content-Type':f[0],'X-Content-Type-Options':'nosniff'}})}catch(e){return json({error:'Layanan belum dapat diakses. Coba lagi.'},503)}}};''')
