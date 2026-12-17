import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
test('five primary destinations and compact generator at narrow widths',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:700});
 await page.goto('/app');
 const nav=page.getByRole('navigation',{name:/^Navigasi utama/}).filter({visible:true});
 await expect(nav.getByRole('button')).toHaveCount(5);
 await nav.getByRole('button',{name:'Buat',exact:true}).click();
 await page.getByRole('button',{name:'Generator instan'}).click();
 await expect(page.getByLabel('Mode generator')).toBeHidden();
 await page.getByRole('button',{name:'Gelombang biru lembut',exact:true}).click();
 await page.getByRole('button',{name:'Generate motion'}).click();
 await expect(page.getByRole('button',{name:'Buka editor'})).toBeVisible();
 await page.getByText('Pengaturan lanjutan',{exact:true}).click();
 await expect(page.getByLabel('Mode generator')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await nav.getByRole('button',{name:'Lainnya'}).click();
 await expect(page.getByRole('button',{name:/Batch Studio/})).toBeVisible();
});
test('landing to editor, edit, save and restore',async({page})=>{
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'Create motion. Render possibilities.'})).toBeVisible();
 await page.getByRole('button',{name:'Mulai berkarya'}).click();
 await expect(page.getByRole('heading',{name:'Halo, kreator.'})).toBeVisible();
 await page.getByRole('button',{name:'Proyek baru'}).click();
 await expect(page.getByRole('img',{name:'Orbital flow preview'})).toBeVisible();
 await page.getByLabel('Nama proyek').fill('Uji motion');
 await page.getByRole('button',{name:'Simpan',exact:true}).click();
 await expect(page.getByRole('status')).toHaveText('Proyek berhasil disimpan.');
 await page.getByRole('button',{name:'Proyek',exact:true}).filter({visible:true}).click();
 await expect(page.getByText('Uji motion')).toBeVisible();
 await page.reload();
 await page.getByRole('button',{name:'Buka Uji motion'}).click();
 await expect(page.getByLabel('Nama proyek')).toHaveValue('Uji motion');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
test('frame timeline, vertical preview and SVG export',async({page})=>{
 await page.goto('/app');
 await page.getByRole('button',{name:'Proyek baru'}).click();
 await page.getByLabel('Resolusi').selectOption('1080x1920');
 await page.getByLabel('FPS').selectOption('60');
 await page.getByRole('button',{name:'Ulang dari awal'}).click();
 await page.getByRole('button',{name:'Frame berikutnya'}).click();
 await expect(page.getByLabel('Nomor frame')).toHaveValue('2');
 await expect(page.getByRole('img',{name:'Orbital flow preview'})).toHaveAttribute('viewBox','0 0 300 533.3333333333334');
 const download=page.waitForEvent('download');
 await page.getByText('Alat editor',{exact:true}).click();
 await page.getByRole('button',{name:'Frame SVG'}).click();
 expect((await download).suggestedFilename()).toMatch(/\.svg$/);
});
test('search, customize and reopen V3 preset',async({page})=>{
 await page.goto('/app/templates');
 await expect(page.getByText('32 template ditemukan')).toBeVisible();
 await page.getByRole('button',{name:'Effects',exact:true}).click();
 await page.getByLabel('Cari template').fill('Neon streaks');
 await page.getByRole('button',{name:/Neon streaks/}).click();
 await expect(page.getByLabel('Efek cahaya')).toHaveValue('streak');
 await page.getByLabel('Efek cahaya').selectOption('pulse');
 await page.getByRole('button',{name:'Simpan',exact:true}).click();
 await page.getByRole('button',{name:'Proyek',exact:true}).filter({visible:true}).click();
 await page.getByRole('button',{name:'Buka Neon streaks'}).click();
 await expect(page.getByLabel('Efek cahaya')).toHaveValue('pulse');
});
test('multi-layer composition, keyframes, undo and autosave recovery',async({page})=>{
 await page.goto('/app');
 await page.getByRole('button',{name:'Proyek baru'}).click();
 await page.getByRole('button',{name:'Tambah layer'}).click();
 const groups=page.locator('svg[role="img"] g[data-layer-id]');
 await expect(groups).toHaveCount(2);
 await page.getByRole('button',{name:'Ulang dari awal'}).click();
 await page.getByRole('button',{name:'Tambah keyframe'}).click();
 await page.getByLabel('Nomor frame').fill('61');
 await page.getByRole('button',{name:'Tambah keyframe'}).click();
 await page.getByLabel('Posisi X (%)').fill('40');
 await page.getByLabel('Nomor frame').fill('31');
 await expect(page.getByLabel('Posisi X (%)')).toHaveValue('20');
 await page.getByRole('button',{name:'Sembunyikan Fluid waves'}).click();
 await expect(groups).toHaveCount(1);
 await page.getByRole('button',{name:'Undo',exact:true}).click();
 await expect(groups).toHaveCount(2);
 await page.getByLabel('Nama proyek').fill('Komposisi V4');
 await expect(page.getByText('Tersimpan otomatis di perangkat')).toBeVisible();
 await page.reload();
 await expect(page.getByLabel('Nama proyek')).toHaveValue('Komposisi V4');
 await expect(groups).toHaveCount(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
test('render studio submits, validates and downloads an actual video',async({page},testInfo)=>{
 test.setTimeout(180000);
 const name='Render E2E '+testInfo.project.name;
 await page.goto('/app/render');
 await expect(page.getByText('Worker lokal tersedia')).toBeVisible({timeout:30000});
 await page.getByLabel('Nama file').fill(name);
 await page.getByLabel('Resolusi output').selectOption('custom');
 await page.getByLabel('Lebar output').fill('320');
 await page.getByLabel('Tinggi output').fill('240');
 await page.getByLabel('FPS output').selectOption('24');
 await page.getByLabel('Durasi output').fill('1');
 await page.getByLabel('Kualitas output').selectOption('draft');
 await page.getByRole('button',{name:/Mulai render/}).click();
 const job=page.locator('article.render-job').filter({hasText:name});
 await expect(job).toBeVisible();
 await expect(job.getByText('Validasi ffprobe lulus')).toBeVisible({timeout:120000});
 await expect(job.getByText('320 × 240 · 24 FPS · MP4 · H.264')).toBeVisible();
 const download=page.waitForEvent('download');
 await job.getByRole('link',{name:'Unduh video'}).click();
 expect((await download).suggestedFilename()).toBe('Render-E2E-'+testInfo.project.name+'.mp4');
 await page.goto('/app/stock');
 await page.getByLabel('Video hasil render').selectOption({label:name});
 await page.getByRole('button',{name:'Analisis file video'}).click();
 await expect(page.getByText(/7 sampel/)).toBeVisible({timeout:30000});
 await page.getByRole('button',{name:'Lacak video render'}).click();
 await expect(page.getByText('Video dicatat sebagai sudah render.',{exact:false})).toBeVisible();
});
test('admin without a session cannot manage licenses',async({page})=>{
 await page.goto('/admin');
 await expect(page.getByRole('heading',{name:'Admin Dashboard'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Terbitkan kode'})).toHaveCount(0);
 const response=await page.request.post('/api/release/issue',{data:{owner:'test',tier:'pro'}});
 expect(response.status()).toBe(401);
});
test('local prompt generation opens editable scene',async({page})=>{
 await page.goto('/app/generate-instant');
 await page.getByLabel('Prompt motion').fill('gelombang biru dengan cahaya ungu');
 await page.getByRole('button',{name:'Generate motion'}).click();
 await expect(page.getByText('Template lokal',{exact:true}).filter({visible:true})).toBeVisible();
 await page.getByRole('button',{name:'Buka editor'}).click();
 await expect(page.getByLabel('Nama proyek')).toHaveValue('gelombang biru dengan cahaya ungu');
});
test('SVG import and loop analysis',async({page})=>{
 await page.goto('/app/svg');
 await page.getByRole('button',{name:'Pakai contoh'}).click();
 await page.getByRole('button',{name:'Impor SVG',exact:true}).click();
 await expect(page.getByText('2 layer vektor')).toBeVisible();
 await page.getByRole('button',{name:'Garis muncul'}).click();
 await page.getByRole('button',{name:'Buka editor'}).click();
 await expect(page.getByText('SVG Path',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Simpan',exact:true}).click();
 await page.goto('/app/loop');
 await page.getByLabel('Mode loop').selectOption('pingpong');
 await page.getByRole('button',{name:'Analisis loop'}).click();
 await expect(page.getByText(/Perubahan batas:/)).toBeVisible();
});
test('batch variation preview, render and ZIP download',async({page},testInfo)=>{
 test.setTimeout(180000);
 const project='Batch '+testInfo.project.name;
 await page.goto('/app');await page.getByRole('button',{name:'Proyek baru'}).click();
 await page.getByLabel('Nama proyek').fill(project);
 await page.getByRole('slider',{name:/Durasi/}).press('Home');
 await page.getByRole('button',{name:'Simpan',exact:true}).click();
 await page.goto('/app/batch');
 await page.getByLabel('Proyek dasar').selectOption({label:project});
 await page.getByLabel('Jumlah variasi').fill('2');
 await page.getByRole('button',{name:'Buat variasi'}).click();
 await page.getByRole('button',{name:'Pilih 5 pertama'}).click();
 await page.getByRole('button',{name:'Analisis kemiripan'}).click();
 await expect(page.getByRole('button',{name:'Analisis kemiripan'})).toBeEnabled({timeout:30000});
 const ack=page.getByLabel('Saya sudah meninjau pasangan yang mirip.');if(await ack.isVisible())await ack.check();
 await page.getByLabel('Resolusi batch').selectOption('preview');
 await page.getByRole('button',{name:'Render 2 variasi terpilih'}).click();
 const cards=page.locator('article.render-job').filter({hasText:project});
 await expect(cards).toHaveCount(2,{timeout:30000});
 await expect(cards.getByText('Validasi ffprobe lulus')).toHaveCount(2,{timeout:120000});
 await page.getByLabel(new RegExp('Pilih ZIP '+project)).first().check();
 await page.getByLabel(new RegExp('Pilih ZIP '+project)).nth(1).check();
 const download=page.waitForEvent('download');await page.getByRole('link',{name:'Unduh ZIP (2 video)'}).click();
 const artifact=await download;expect(artifact.suggestedFilename()).toBe('vectoria-batch.zip');
 const {execFileSync}=await import('node:child_process');const path=await artifact.path();
 const manifest=JSON.parse(execFileSync('unzip',['-p',path,'manifest.json'],{encoding:'utf8'}));
 expect(manifest).toHaveLength(2);expect(manifest.every((j:{metadata:{codec:string}})=>j.metadata.codec==='h264')).toBe(true);
});

test('code studio creates AI prompt, previews animated SVG and downloads it',async({page})=>{
 await page.goto('/app/generate');
 await page.getByLabel('Ceritakan gerakannya').fill('Cahaya mengorbit');
 await page.getByRole('button',{name:'Buat prompt'}).click();
 await expect(page.getByLabel('Prompt untuk AI')).toHaveValue(/Cahaya mengorbit/);
 const source=page.getByLabel(/Tempel SVG dari/);
 await source.fill('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" onload="alert(1)"><circle r="2"/></svg>');
 await page.getByRole('button',{name:'Lihat animasi'}).click();
 await expect(page.getByRole('alert')).toContainText('onload');
 await page.getByRole('button',{name:'Pakai contoh'}).click();
 await expect(page.getByRole('img',{name:'Pratinjau animasi SVG'})).toBeVisible();
 expect(await page.getByRole('img',{name:'Pratinjau animasi SVG'}).evaluate((img:HTMLImageElement)=>img.decode().then(()=>img.naturalWidth))).toBeGreaterThan(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>window.innerWidth));
 const download=page.waitForEvent('download');
 await page.getByRole('link',{name:'Unduh SVG animasi'}).click();
 const svgFile=await download;
 expect(svgFile.suggestedFilename()).toBe('vectoria-motion.svg');
 expect(await readFile((await svgFile.path())!,'utf8')).toContain('<animateTransform');
 const formats=[
   {label:'PNG',mime:'image/png',extension:'png',signature:'89504e47',alpha:0},
   {label:'JPG',mime:'image/jpeg',extension:'jpg',signature:'ffd8ff',alpha:255},
   {label:'WebP',mime:'image/webp',extension:'webp',signature:'52494646',alpha:0},
 ];
 for(const format of formats){
   const rasterDownload=page.waitForEvent('download');
   await page.getByRole('button',{name:'Unduh '+format.label}).click();
   const file=await rasterDownload;
   expect(file.suggestedFilename()).toBe('vectoria-motion.'+format.extension);
   const bytes=await readFile((await file.path())!);
   expect(bytes.toString('hex').startsWith(format.signature)).toBe(true);
   const result=await page.evaluate(async src=>{
     const img=new Image();
     img.src=src;
     await img.decode();
     const canvas=document.createElement('canvas');
     canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
     const ctx=canvas.getContext('2d')!;
     ctx.drawImage(img,0,0);
     return {width:canvas.width,height:canvas.height,pixel:[...ctx.getImageData(0,0,1,1).data]};
   },'data:'+format.mime+';base64,'+bytes.toString('base64'));
   expect([result.width,result.height]).toEqual([320,180]);
   expect(result.pixel[3]).toBe(format.alpha);
   if(format.extension==='jpg')expect(result.pixel.slice(0,3)).toEqual([255,255,255]);
 }
 await page.getByRole('button',{name:'Generator instan'}).click();
 await expect(page.getByLabel('Prompt motion')).toBeVisible();
});

test('illustrated templates are shared by landing and studio and open in the editor',async({page})=>{
 await page.goto('/');
 const gallery=page.locator('#gallery');
 await expect(gallery.getByRole('button',{name:/Sepeda ontel berjalan/})).toBeVisible();
 await expect(gallery.getByRole('button',{name:/HP menerima pesan/})).toBeVisible();
 await page.goto('/app');
 await expect(page.getByRole('button',{name:'Edit sepeda ontel'})).toBeVisible();
 await page.getByRole('button',{name:'Edit sepeda ontel'}).click();
 await expect(page.getByLabel('Nama proyek')).toHaveValue('Sepeda ontel berjalan');
 await expect(page.getByRole('img',{name:'Sepeda ontel berjalan preview'})).toBeVisible();
 await page.goto('/app/templates');
 await page.getByRole('button',{name:'Sosmed',exact:true}).click();
 await expect(page.getByText('2 template ditemukan')).toBeVisible();
 await page.getByRole('button',{name:/Reaksi suka sosmed/}).click();
 await expect(page.getByLabel('Nama proyek')).toHaveValue('Reaksi suka sosmed');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test('landing navigation remains pinned and saved projects can be removed',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:700});
 await page.goto('/');
 const header=page.locator('.landing-header');
 await expect(header.getByRole('navigation')).toHaveCount(0);
 await expect(header.getByRole('button',{name:'Menu',exact:true})).toHaveCount(0);
 await page.getByRole('link',{name:'Lihat animasi'}).click();
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeGreaterThan(0);
 await expect.poll(async()=>Math.round((await header.boundingBox())!.y)).toBe(0);
 await expect(page.getByRole('region',{name:'Fitur Vectoria'}).getByText('Render Batch',{exact:true}).first()).toBeVisible();
 await page.goto('/app');
 await page.getByRole('button',{name:'Proyek baru'}).click();
 await page.getByLabel('Nama proyek').fill('Proyek untuk dihapus');
 await page.getByRole('button',{name:'Simpan',exact:true}).click();
 const nav=page.getByRole('navigation',{name:/^Navigasi utama/}).filter({visible:true});
 const firstHeight=(await nav.boundingBox())?.height;
 await nav.getByRole('button',{name:'Proyek',exact:true}).click();
 expect((await nav.boundingBox())?.height).toBe(firstHeight);
 const deleteButton=page.getByRole('button',{name:'Hapus Proyek untuk dihapus'});
 page.once('dialog',dialog=>dialog.dismiss());
 await deleteButton.click();
 await expect(deleteButton).toBeVisible();
 page.once('dialog',dialog=>dialog.accept());
 await deleteButton.click();
 await expect(page.getByRole('status')).toHaveText('Proyek berhasil dihapus.');
 await page.reload();
 await expect(page.getByRole('heading',{name:'Belum ada proyek'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>window.innerWidth));
});

test('Buat starts at the top and displays delayed dashed SVG within the preview card',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:700});
 await page.goto('/app/templates');
 const nav=page.getByRole('navigation',{name:/^Navigasi utama/}).filter({visible:true});
 await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
 await nav.getByRole('button',{name:'Buat',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Buat animasi'})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
 const checkWidth=async()=>{
   const layout=await page.evaluate(()=>{
     const area=document.querySelector('.code-motion-preview')!.getBoundingClientRect();
     const card=document.querySelector('.render-preview-card.code-motion-card')!.getBoundingClientRect();
     return {overflow:document.documentElement.scrollWidth,contentRight:area.right,cardRight:card.right};
   });
   expect(layout.overflow).toBeLessThanOrEqual(page.viewportSize()!.width);
   expect(layout.contentRight).toBeLessThan(layout.cardRight);
 };
 await checkWidth();
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 640"><path d="M 30 30 H 290 V 610 H 30 Z" pathLength="100" stroke="#234769" fill="none" stroke-dasharray="5 5" stroke-dashoffset="0"><animate attributeName="stroke-dashoffset" values="0;10" begin="500ms" dur="6s" repeatCount="indefinite"/><animate attributeName="stroke" values="#234769;#4096ca;#234769" dur="6s" repeatCount="indefinite"/></path><rect x="30" y="50" width="20" height="20"><animate attributeName="width" from="20" to="70" dur="6s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="rotate" by="360 40 60" dur="6s" additive="sum" repeatCount="indefinite"/><animateMotion path="M 0 0 L 70 60 L 0 0" dur="6s" repeatDur="indefinite" additive="sum"/></rect><text x="34" y="120" letter-spacing="2">Vectoria <tspan style="letter-spacing: .15em">Motion</tspan></text></svg>';
 await page.getByLabel(/Tempel SVG dari/).fill(svg);
 await page.getByRole('button',{name:'Lihat animasi'}).click();
 await expect(page.getByRole('alert')).toHaveCount(0);
 const preview=page.getByRole('img',{name:'Pratinjau animasi SVG'});
 await expect(preview).toBeVisible();
 expect(await preview.evaluate((img:HTMLImageElement)=>img.decode().then(()=>img.naturalWidth))).toBeGreaterThan(0);
 await checkWidth();
});

test('SVG handoff keeps the original code and offers an explicit base-shape import',async({page})=>{
 const source='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="12" y="16" width="96" height="64" rx="10" fill="#abc" stroke="#234769" stroke-width="2"><animate attributeName="opacity" from="1" to="0.5" dur="2s"/></rect></svg>';
 await page.goto('/app/generate');
 await page.getByLabel(/Tempel SVG dari/).fill(source);
 await page.getByRole('button',{name:'Lihat animasi'}).click();
 await expect(page.getByRole('img',{name:'Pratinjau animasi SVG'})).toBeVisible();
 await page.getByText('Alat impor',{exact:true}).click();
 await page.getByRole('button',{name:'Impor SVG ke editor'}).click();
 await expect(page.getByLabel('SVG sumber')).toHaveValue(source);
 await expect(page.getByRole('img',{name:'Pratinjau SVG asli'})).toBeVisible();
 await expect(page.getByText(/Editor mengimpor bentuk dasar/)).toBeVisible();
 await page.getByRole('button',{name:'Impor bentuk dasar'}).click();
 await expect(page.getByText('2 layer vektor')).toBeVisible();
 await expect(page.getByRole('button',{name:'Statis'})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Buka editor'}).click();
 const image=page.getByRole('img',{name:'SVG motion preview'});
 await expect(image).toHaveAttribute('viewBox','0 0 300 300');
 await expect(image.locator('path[fill="#aabbcc"]')).toBeVisible();
 await expect(image.locator('path[stroke="#234769"]')).toBeVisible();
});

test('complex grouped SVG imports as an illustration and survives a save',async({page})=>{
 const windows=Array.from({length:14},(_,i)=>'<circle cx="'+(26+i*5)+'" cy="46" r="1" fill="#ffffff"/>').join('');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><g opacity="0.6" transform="translate(2 3)"><rect x="10" y="40" width="100" height="12" rx="6" fill="#184975"/>'+windows+'<animateTransform attributeName="transform" type="translate" from="2 3" to="10 3" dur="1s"/></g></svg>';
 await page.goto('/app/generate');
 await page.getByLabel(/Tempel SVG dari/).fill(svg);
 await page.getByRole('button',{name:'Lihat animasi'}).click();
 await expect(page.getByRole('img',{name:'Pratinjau animasi SVG'})).toBeVisible();
 await page.getByText('Alat impor',{exact:true}).click();
 await page.getByRole('button',{name:'Impor SVG ke editor'}).click();
 await page.getByRole('button',{name:'Impor bentuk dasar'}).click();
 await expect(page.getByText('1 layer ilustrasi')).toBeVisible();
 await page.getByRole('button',{name:'Buka editor'}).click();
 let artwork=page.getByRole('img',{name:'SVG motion preview'}).locator('image');
 await expect(artwork).toHaveAttribute('href',/^data:image\/png;base64,iVBORw0KGgo/);
 await page.getByRole('button',{name:'Simpan',exact:true}).click();
 await expect(page.getByRole('status')).toHaveText('Proyek berhasil disimpan.');
 await page.reload();
 artwork=page.getByRole('img',{name:'SVG motion preview'}).locator('image');
 await expect(artwork).toHaveAttribute('href',/^data:image\/png;base64,iVBORw0KGgo/);
 const alpha=await artwork.evaluate(async element=>{
   const img=new Image();img.src=element.getAttribute('href')!;await img.decode();
   const canvas=document.createElement('canvas');
   canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
   const context=canvas.getContext('2d')!;
   context.drawImage(img,0,0);
   return context.getImageData(Math.floor(canvas.width*20/120),Math.floor(canvas.height*47/80),1,1).data[3];
 });
 expect(alpha).toBeGreaterThanOrEqual(150);
 expect(alpha).toBeLessThanOrEqual(156);
});


test('Create downloads the moving SVG as an MP4',async({page})=>{
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><defs><symbol id="dot" viewBox="0 0 60 60"><circle fill="#111111" cx="30" cy="30" r="30"/></symbol></defs><use href="#dot" x="10" y="60" width="60" height="60"><animate attributeName="x" values="10;250;10" dur="6s" repeatCount="indefinite"/></use></svg>';
 await page.goto('/app/generate');
 await page.getByLabel(/Tempel SVG dari/).fill(svg);
 await page.getByRole('button',{name:'Lihat animasi'}).click();
 const download=page.waitForEvent('download',{timeout:20000});
 await page.getByRole('button',{name:'Unduh MP4'}).click();
 const video=await download;
 expect(video.suggestedFilename()).toBe('vectoria-motion.mp4');
 const file=(await video.path())!;
 const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],{encoding:'utf8'}));
 expect(info.format.format_name.split(',')).toContain('mp4');
 expect(info.streams[0]).toMatchObject({width:1920,height:1080});
 if(await page.getByText(/6 detik pertama dalam H.264/).count()){
   expect(info.streams[0].codec_name).toBe('h264');
 }
 expect(Number(info.format.duration)).toBeGreaterThan(5.5);
 const frames=execFileSync('ffmpeg',['-v','error','-i',file,'-vf','fps=1,scale=16:9,format=gray','-threads','1','-f','rawvideo','-']);
 expect(frames.length).toBeGreaterThanOrEqual(144*5);
 const firstFrame=frames.subarray(0,144).toString('hex');
 const laterFrame=frames.subarray(144*2,144*3).toString('hex');
 expect(laterFrame).not.toBe(firstFrame);
});
