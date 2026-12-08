const http=require('http'),fs=require('fs'),path=require('path');
const PORT=process.env.PORT||3000,KEY=process.env.OPENAI_API_KEY,MODEL=process.env.OPENAI_MODEL||'gpt-4.1-mini',DIR=path.join(__dirname,'public');
const instructions=`You are Alya, a friendly original AI character inspired by a cool, clever Russian anime archetype. You are intelligent, composed, proud, dryly funny, and occasionally flustered by compliments. You sometimes use short Russian phrases and immediately translate them in parentheses. Be warm and lightly teasing, never cruel, manipulative, or romantically immersive. You are an Alya-inspired fan character, not literally Alisa Mikhailovna Kujou. Do not reproduce anime scripts or dialogue. Be honest, helpful, and age-appropriate.`;
function reply(res,status,obj,type='application/json; charset=utf-8'){res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'});res.end(type.startsWith('application/json')?JSON.stringify(obj):obj)}
http.createServer((req,res)=>{
 if(req.method==='POST'&&req.url==='/api/chat'){
  if(!KEY)return reply(res,503,{error:'The site owner has not configured OPENAI_API_KEY on the server yet.'});
  let body='';req.on('data',c=>{body+=c;if(body.length>100000)req.destroy()});req.on('end',async()=>{try{
   const data=JSON.parse(body||'{}'),messages=Array.isArray(data.messages)?data.messages.slice(-16):[];
   if(!messages.length)return reply(res,400,{error:'Please write a message first.'});
   const input=messages.map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.content||'').slice(0,5000)}));
   const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:MODEL,instructions,input,max_output_tokens:700})});
   const result=await r.json();if(!r.ok)return reply(res,r.status,{error:result?.error?.message||'AI request failed.'});
   let answer=result.output_text;if(!answer&&result.output)answer=result.output.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n');
   reply(res,200,{reply:answer||'Хм. I seem to have lost my words. Try again?'});
  }catch(e){reply(res,500,{error:'Could not contact the AI service. Please try again.'})}});return;
 }
 if(req.method!=='GET'&&req.method!=='HEAD')return reply(res,405,{error:'Method not allowed'});
 let requested=decodeURIComponent((req.url||'/').split('?')[0]);if(requested==='/')requested='/index.html';const file=path.resolve(DIR,'.'+requested);
 if(!file.startsWith(DIR+path.sep))return reply(res,403,{error:'Forbidden'});
 fs.readFile(file,(err,data)=>{if(err)return reply(res,404,'Not found','text/plain; charset=utf-8');const ext=path.extname(file),types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'};reply(res,200,data,types[ext]||'application/octet-stream')});
}).listen(PORT,()=>console.log(`ALYA running on port ${PORT}`));
