import {createServer} from 'node:http';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {expect,it} from 'vitest';
import {createReleaseAccess} from '../workers/release/access';

it('authenticates admin and binds one revocable license to a browser',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'vectoria-license-test-'));
  const {middleware}=createReleaseAccess({file:join(directory,'licenses.json'),required:true,password:'test-password-123456'});
  const server=createServer((req,res)=>middleware(req,res,()=>res.end()));
  try{
    await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
    const address=server.address();
    if(!address||typeof address==='string')throw Error('No test address');
    const call=(path:string,data?:object,cookie?:string)=>fetch('http://127.0.0.1:'+address.port+'/api/release/'+path,{
      method:data?'POST':'GET',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:data?JSON.stringify(data):undefined,
    });
    expect((await call('issue',{owner:'creator',tier:'pro'})).status).toBe(401);
    const login=await call('login',{password:'test-password-123456'});
    expect(login.status).toBe(200);
    const admin=login.headers.get('set-cookie')!.split(';')[0];
    const issued=await call('issue',{owner:'creator',tier:'pro'},admin);
    expect(issued.status).toBe(201);
    const {code}=await issued.json();
    expect((await call('issue',{owner:'CREATOR',tier:'pro'},admin)).status).toBe(409);
    const activation=await call('activate',{code});
    expect(activation.status).toBe(200);
    const device=activation.headers.get('set-cookie')!.split(';')[0];
    expect((await call('activate',{code})).status).toBe(409);
    expect(await (await call('status',undefined,device)).json()).toMatchObject({tier:'pro',admin:false});
    expect((await call('revoke',{owner:'creator'},admin)).status).toBe(200);
    expect(await (await call('status',undefined,device)).json()).toMatchObject({tier:'free'});
  }finally{
    await new Promise<void>(resolve=>server.close(()=>resolve()));
    await rm(directory,{recursive:true,force:true});
  }
});
