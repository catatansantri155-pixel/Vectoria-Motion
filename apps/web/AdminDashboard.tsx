import {useEffect,useState} from 'react';
import type {Scene} from '../../packages/motion-core';
import {assetStats,readAssets} from '../../packages/motion-core/stock';

type Status={configured:boolean;admin:boolean;required:boolean;tier:string};
type RecordInfo={owner:string;tier:string;activated:boolean;revoked:boolean};
async function releaseApi<T>(path:string,data?:object):Promise<T>{
  const response=await fetch('/api/release/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:undefined);
  const result=await response.json();
  if(!response.ok)throw Error(result.error??'Layanan lisensi tidak tersedia.');
  return result as T;
}
export function AdminDashboard({projects,activationOnly=false}:{projects:Scene[];activationOnly?:boolean}){
  const [status,setStatus]=useState<Status|null>(null);
  const [records,setRecords]=useState<RecordInfo[]>([]);
  const [password,setPassword]=useState('');
  const [code,setCode]=useState('');
  const [issued,setIssued]=useState('');
  const [owner,setOwner]=useState('');
  const [tier,setTier]=useState('personal');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const load=async()=>{
    const next=await releaseApi<Status>('status');setStatus(next);
    setRecords(next.admin&&!activationOnly?await releaseApi<RecordInfo[]>('licenses'):[]);
  };
  useEffect(()=>{
    let live=true;
    void releaseApi<Status>('status').then(async next=>{
      if(!live)return;
      setStatus(next);
      if(next.admin&&!activationOnly){
        const items=await releaseApi<RecordInfo[]>('licenses');
        if(live)setRecords(items);
      }
    }).catch(()=>{if(live)setMessage('Layanan lisensi tersedia melalui server lokal Vectoria.');});
    return()=>{live=false;};
  },[activationOnly]);
  const run=async(work:()=>Promise<void>)=>{
    setBusy(true);setMessage('');
    try{await work();await load();}catch(error){setMessage((error as Error).message);}
    finally{setBusy(false);}
  };
  const stats=assetStats(readAssets(localStorage));
  return <div className="properties">
    <h1>{activationOnly?'Aktivasi lisensi':'Admin Dashboard'}</h1>
    {message&&<p role="status">{message}</p>}
    {status&&<p>Tier perangkat {status.tier} · {status.required?'mode lisensi aktif':'mode studio lokal'}</p>}
    {activationOnly&&<form className="properties" onSubmit={event=>{event.preventDefault();void run(async()=>{await releaseApi('activate',{code});setCode('');setMessage('Lisensi aktif di browser ini.');});}}>
      <label>Kode lisensi<input type="password" autoComplete="off" value={code} onChange={e=>setCode(e.target.value)} maxLength={80}/></label>
      <button className="primary" disabled={!code||busy}>Aktifkan lisensi</button>
    </form>}
    {!activationOnly&&status?.configured&&!status.admin&&<form className="properties" onSubmit={event=>{event.preventDefault();const value=password;setPassword('');void run(async()=>{await releaseApi('login',{password:value});});}}>
      <label>Kata sandi admin<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
      <button className="primary" disabled={!password||busy}>Masuk admin</button>
    </form>}
    {!activationOnly&&status&&!status.configured&&<p>Setel kata sandi admin di konfigurasi server untuk membuka dashboard.</p>}
    {!activationOnly&&status?.admin&&<>
      <p>{projects.length} proyek lokal · {stats.total} aset terlacak · {stats.approved} disetujui</p>
      <form className="properties" onSubmit={event=>{event.preventDefault();setIssued('');void run(async()=>{const result=await releaseApi<{code:string}>('issue',{owner,tier});setIssued(result.code);});}}>
        <label>ID pemilik<input value={owner} onChange={e=>setOwner(e.target.value)} maxLength={120}/></label>
        <label>Tier<select value={tier} onChange={e=>setTier(e.target.value)}><option value="personal">Personal</option><option value="pro">Pro</option></select></label>
        <button className="primary" disabled={!owner||busy}>Terbitkan kode</button>
        {issued&&<label>Kode baru. Salin sebelum meninggalkan halaman.<input readOnly value={issued} onFocus={event=>event.currentTarget.select()}/></label>}
      </form>
      <ul>{records.map(record=><li key={record.owner}>
        {record.owner} · {record.tier} · {record.revoked?'Dicabut':record.activated?'Terikat pada browser':'Menunggu aktivasi'}
        {!record.revoked&&<button type="button" className="secondary compact" disabled={busy} onClick={()=>{if(confirm('Cabut lisensi '+record.owner+'?'))void run(async()=>{await releaseApi('revoke',{owner:record.owner});setIssued('');});}}>Cabut</button>}
      </li>)}</ul>
      <button className="secondary" disabled={busy} onClick={()=>void run(async()=>{await releaseApi('logout',{});setIssued('');})}>Keluar admin</button>
    </>}
  </div>;
}
