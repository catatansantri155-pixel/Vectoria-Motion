import {useState} from 'react';
import {BadgeCheck,FolderOpen,KeyRound,ShieldCheck,Trash2} from 'lucide-react';
import type {Scene} from '../../packages/motion-core';
import {assetStats,assetStatuses,readAssets} from '../../packages/motion-core/stock';
import {activateLicense,clearLicense,licenseTiers,readLicense,tierFeatures,tierLabels,type LicenseTier} from '../../packages/motion-core/license';
const statusLabels:Record<string,string>={draft:'Draft','rendered':'Sudah render','qc-passed':'Lolos QC',submitted:'Submitted',approved:'Approved',rejected:'Rejected'};
export function AdminDashboard({projects}:{projects:Scene[]}){
 const [license,setLicense]=useState(()=>readLicense(localStorage));
 const [code,setCode]=useState('');
 const [notice,setNotice]=useState('');
 const assets=readAssets(localStorage),stats=assetStats(assets);
 const tier: LicenseTier=license?.tier??'free';
 const totalLayers=projects.reduce((n,p)=>n+p.layers.length,0);
 const activate=()=>{try{const next=activateLicense(localStorage,code);setLicense(next);setCode('');setNotice('Lisensi '+tierLabels[next.tier]+' aktif untuk '+next.owner+'.');}catch(e){setNotice(e instanceof Error?e.message:'Aktivasi gagal.');}};
 const checklist=[{label:'Build rilis 1.0.0 terverifikasi (typecheck, lint, test, build)',done:true},{label:'Proyek tersimpan di perangkat ('+projects.length+' proyek)',done:projects.length>0},{label:'Ada aset yang lolos QC ('+stats.byStatus['qc-passed']+' aset)',done:stats.byStatus['qc-passed']>0},{label:'Lisensi berbayar aktif (tier sekarang: '+tierLabels[tier]+')',done:tier!=='free'},{label:'Render worker lokal diperiksa dari Render Studio sebelum distribusi',done:false},{label:'Deploy frontend ke Pages dan render worker ke VPS/container (bukan hosting statis saja)',done:false}];
 return <><div className="dash-title"><div><span className="eyebrow">V10 · ADMIN & RILIS</span><h1>Admin Dashboard</h1><p>Ringkasan lokal, lisensi, dan kesiapan rilis Vectoria Motion Studio.</p></div></div>
 {notice&&<p role="status" className="notice">{notice}</p>}
 <div className="stats"><div><FolderOpen/><span><strong>{projects.length}</strong> Proyek · {totalLayers} layer</span></div><div><BadgeCheck/><span><strong>{stats.total}</strong> Aset terlacak · {stats.approved} approved</span></div><div><ShieldCheck/><span><strong>{tierLabels[tier]}</strong> Tier lisensi aktif</span></div></div>
 <div className="render-layout"><section className="properties"><h3><KeyRound size={16}/> Lisensi lokal</h3>
 {license?<><p>Status: <strong>{tierLabels[license.tier]}</strong></p><p className="muted">Pemilik {license.owner} · aktif sejak {new Date(license.activatedAt).toLocaleString('id-ID')}</p><code>{license.code}</code><button className="secondary" onClick={()=>{clearLicense(localStorage);setLicense(null);setNotice('Lisensi dinonaktifkan; kembali ke tier Free.');}}><Trash2 size={15}/> Nonaktifkan lisensi</button></>:<><label>Kode lisensi<input value={code} onChange={e=>setCode(e.target.value)} placeholder="VM-PRO-NAMA-CHECKSUM" autoComplete="off"/></label><button className="primary" disabled={!code.trim()} onClick={activate}>Aktifkan lisensi</button><p className="muted">Belum punya kode? Studio tetap dapat dicoba gratis dengan tier Free. Lisensi Personal/Pro dijual sekali beli di luar aplikasi.</p></>}
 <h3>Fitur per tier</h3>{licenseTiers.map(t=><div key={t} className="stock-checks"><strong>{tierLabels[t]}{t===tier?' · aktif':''}</strong><small>{tierFeatures[t].join(' · ')}</small></div>)}
 <small>Validasi lisensi berjalan offline di perangkat dengan checksum deterministik. Ini bukan DRM server dan tidak menggantikan verifikasi pembayaran.</small>
 </section>
 <section className="render-right"><div className="stock-checks"><div className="panel-title"><ShieldCheck size={16}/><h3>Checklist rilis 1.0.0</h3></div>
 {checklist.map(c=><div key={c.label}><BadgeCheck size={15} className={c.done?'':'not-pass'}/><span>{c.label}</span></div>)}
 <small>Item manual tetap ditandai belum selesai sampai benar-benar dilakukan di lingkungan target. Lihat docs/release.md untuk langkah deploy Pages + VPS dan batasan yang jujur.</small></div>
 <div className="stock-checks"><div className="panel-title"><BadgeCheck size={16}/><h3>Statistik aset per status</h3></div>
 {assetStatuses.map(s=><div key={s}><BadgeCheck size={15}/><span><strong>{statusLabels[s]}:</strong> {stats.byStatus[s]} aset</span></div>)}
 <small>Semua data pada halaman ini dibaca dari penyimpanan lokal browser yang sama dengan Proyek dan Stock Studio; tidak ada data yang dikirim ke server.</small></div>
 </section></div></>;
}
