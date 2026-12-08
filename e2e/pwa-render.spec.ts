import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test('production install manifest, icons and offline editing work',async({page,context})=>{
  await page.goto('http://127.0.0.1:4174/');
  const manifest=await (await page.request.get('http://127.0.0.1:4174/manifest.webmanifest')).json();
  expect(manifest).toMatchObject({name:'Vectoria Motion Studio',start_url:'/app',display:'standalone'});
  for(const icon of manifest.icons){
    const asset=await page.request.get('http://127.0.0.1:4174'+icon.src);
    expect(asset.headers()['content-type']).toContain('image/png');
    const [,width,height]=icon.sizes.match(/^(\d+)x(\d+)$/);
    const png=await asset.body();
    expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([+width,+height]);
  }
  await expect(page.getByRole('button',{name:'Pasang aplikasi'})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.goto('http://127.0.0.1:4174/app');
  await page.getByRole('button',{name:'Proyek baru'}).click();
  await page.getByLabel('Nama proyek').fill('Offline motion');
  await page.getByRole('button',{name:'Simpan',exact:true}).click();
  await expect(page.getByRole('status')).toHaveText('Proyek berhasil disimpan.');
  await page.reload();
  await expect(page.getByLabel('Nama proyek')).toHaveValue('Offline motion');
});

test('static deployment renders and downloads a real video in the browser',async({page})=>{
  await page.route('**/api/render/capabilities',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Vectoria</title>'}));
  await page.goto('/app/render');
  await expect(page.getByText('Render di perangkat',{exact:true})).toBeVisible();
  await page.getByLabel('Durasi (detik)').fill('1');
  await page.getByRole('button',{name:'Mulai render'}).click();
  const result=page.getByRole('link',{name:'Unduh video'});
  await expect(result).toBeVisible({timeout:20000});
  const download=page.waitForEvent('download');
  await result.click();
  const video=await download;
  const file=await readFile((await video.path())!);
  expect(file.length).toBeGreaterThan(1024);
  if(video.suggestedFilename().endsWith('.mp4'))expect(file.toString('ascii',4,8)).toBe('ftyp');
  else expect(file.subarray(0,4).toString('hex')).toBe('1a45dfa3');
});
