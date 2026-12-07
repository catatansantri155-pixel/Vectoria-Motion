import {test,expect} from '@playwright/test';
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
 await page.getByRole('button',{name:/Uji motion/}).click();
 await expect(page.getByLabel('Nama proyek')).toHaveValue('Uji motion');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
