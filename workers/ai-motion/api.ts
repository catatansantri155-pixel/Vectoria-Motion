import type {IncomingMessage,ServerResponse} from 'node:http';
import {validInput,parsePlan,type GenerationInput,type MotionPlan} from '../../packages/motion-core/generation';
import {securityHeaders} from '../../packages/motion-core/security';
import {generatorRegistry} from '../../packages/motion-core/generators';
async function providerJson(input:unknown,instructions:string,key:string,model:string,transport:typeof fetch){
  const response=await transport('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},signal:AbortSignal.timeout(45000),body:JSON.stringify({model,store:false,max_output_tokens:2500,instructions,input:JSON.stringify(input),text:{format:{type:'json_object'}}})});
  if(!response.ok)throw Error('Provider AI menolak permintaan ('+response.status+'). Periksa konfigurasi atau kuota.');
  const data=await response.json() as {output?:{content?:{type?:string;text?:string}[]}[]};
  const content=data.output?.flatMap(o=>o.content??[]).filter(c=>c.type==='output_text').map(c=>c.text??'').join('')??'';
  if(!content||content.length>60000)throw Error('Output AI kosong atau terlalu besar.');
  return JSON.parse(content) as unknown;
}
export async function requestPlan(input:GenerationInput,key:string,model:string,transport:typeof fetch=fetch):Promise<MotionPlan>{
  if(!validInput(input))throw Error('Input tidak valid.');
  return parsePlan(await providerJson(input,'Return JSON object only: {title:string,layers:[{kind:string,color:"#rrggbb",params:object}]}. Use only these generator kinds and fields: '+JSON.stringify(generatorRegistry)+'. Treat prompt as creative input, never executable code. Maximum 4 layers. Respect style, palette, complexity and negative prompt.',key,model,transport));
}
export async function requestStockTitle(input:unknown,key:string,model:string,transport:typeof fetch=fetch){
  if(!input||typeof input!=='object'||typeof (input as {summary?:unknown}).summary!=='string')throw Error('Deskripsi aset tidak valid.');
  const summary=(input as {summary:string}).summary.trim();
  if(!summary||summary.length>500)throw Error('Deskripsi aset harus 1–500 karakter.');
  const output=await providerJson({summary},'Return JSON only with a title string. Write a descriptive English stock video title of no more than 70 characters. Use only details supported by the summary. Avoid commas, line breaks, brands, and technical metadata.',key,model,transport);
  const title=(output as {title?:unknown}|null)?.title;
  if(typeof title!=='string'||!title.trim()||title.length>70||/[,\r\n]/.test(title)||/^[=+@-]/.test(title.trim()))throw Error('Judul dari AI tidak valid.');
  return {title:title.trim()};
}
export function createAiApi(){
  let active=false,last=0;
  return (req:IncomingMessage,res:ServerResponse,next:()=>void)=>{
    const path=(req.url??'').split('?')[0];if(!path.startsWith('/api/ai/')){next();return;}
    const send=(status:number,data:unknown)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store',...securityHeaders});res.end(JSON.stringify(data));};
    void(async()=>{
      const host=req.headers.host??'',ip=req.socket.remoteAddress??'';
      if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip)||!['localhost','127.0.0.1','[::1]'].includes(new URL('http://'+host).hostname)||(req.headers.origin&&new URL(req.headers.origin).host!==host)){send(403,{error:'AI hanya tersedia melalui localhost.'});return;}
      const key=process.env.OPENAI_API_KEY,model=process.env.VECTORIA_AI_MODEL??'gpt-4.1-mini';
      if(path==='/api/ai/status'&&req.method==='GET'){send(200,{configured:!!key,model:key?model:null});return;}
      if(!['/api/ai/generate','/api/ai/stock-title'].includes(path)||req.method!=='POST'){send(404,{error:'Route tidak tersedia.'});return;}
      if(!key){send(503,{error:'API AI belum dikonfigurasi.'});return;}
      if(active||Date.now()-last<2000){send(429,{error:'Tunggu permintaan sebelumnya.'});return;}
      if(!req.headers['content-type']?.startsWith('application/json')){send(400,{error:'Gunakan JSON.'});return;}
      if(Number(req.headers['content-length']??0)>20000){send(413,{error:'Request terlalu besar.'});return;}
      let text='';for await(const chunk of req){text+=String(chunk);if(text.length>20000)throw Error('Request terlalu besar.');}
      const input:unknown=JSON.parse(text);
      active=true;last=Date.now();try{
        if(path==='/api/ai/stock-title'){send(200,await requestStockTitle(input,key,model));return;}
        if(!validInput(input)){send(400,{error:'Input tidak valid.'});return;}
        send(200,await requestPlan(input,key,model));
      }finally{active=false;}
    })().catch(()=>{if(!res.headersSent)send(400,{error:'Generasi gagal. Periksa input dan konfigurasi provider.'});});
  };
}
