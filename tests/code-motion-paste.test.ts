// @vitest-environment jsdom
import {expect,test} from 'vitest';
import {readMotionCode} from '../apps/web/CodeMotion';

test('reads the escaped tags and encoded indentation from a rich-text copy',()=>{
 const copied=String.raw`\<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080"\>
&#x20; \<circle cx="200" cy="90" r="15">\
&#32; \<animate attributeName="cx" values="200;900;200" dur="6s" repeatCount="indefinite"/>\
&#x20; \</circle>\
\</svg>`;
 const svg=readMotionCode(copied);
 expect(svg).toContain('values="200;900;200"');
 expect(svg).not.toMatch(/&#x20;|\\/);
});

test('cleans Markdown-wrapped SVG and still rejects active attributes',()=>{
 const wrap=(opening:string)=>['```svg',opening,'<circle r="5"/>','</svg>','```'].join('\r\n');
 const opening='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"';
 expect(readMotionCode(wrap(opening+'>'))).toContain('<circle');
 expect(()=>readMotionCode(wrap(opening+' onload="alert(1)">'))).toThrow('onload');
});

test('finds the SVG in a formatted reply with escaped attributes',()=>{
 const reply=String.raw`Berikut animasi motor di atas gunung.
`+'```svg\n'+String.raw`\<svg xmlns=\"http:\/\/www.w3.org\/2000\/svg\" viewBox=\"0 0 1920 1080\"\>\
&#x20; \<ellipse cx=\"780\" cy=\"945\" rx=\"16\" ry=\"6\"\/\>\
\</svg\>`+'\n```\nSilakan salin.';
 expect(readMotionCode(reply)).toContain('<ellipse cx="780" cy="945"');
 expect(()=>readMotionCode(reply.replace('\\</svg\\>',''))).toThrow('Kode belum lengkap');
});

test('preserves numeric start times for SMIL animations',()=>{
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="15" cy="15" r="5"><animate attributeName="opacity" from="0" to="1" begin="0s; 500ms" dur="1s"/><animateTransform attributeName="transform" type="rotate" from="0 15 15" to="360 15 15" begin="00:00.5" dur="1s"/></circle></svg>';
 const cleaned=readMotionCode(svg);
 expect(cleaned).toContain('begin="0s; 500ms"');
 expect(cleaned).toContain('begin="00:00.5"');
 expect(()=>readMotionCode(svg.replace('0s; 500ms','click'))).toThrow('waktu mulai numerik');
 expect(()=>readMotionCode(svg.replace('attributeName="opacity"','attributeName="href"'))).toThrow('Target animasi SVG tidak didukung');
});

test('accepts animated dimensions and solid colors and names unsupported targets',()=>{
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="5" height="5" fill="#fff"><animate attributeType="XML" attributeName="width" values="5;10;5" dur="1s"/><animate attributeName="fill" values="#fff;rgb(30 80 150);#fff" dur="1s"/></rect></svg>';
 const cleaned=readMotionCode(svg);
 expect(cleaned).toContain('attributeName="width"');
 expect(cleaned).toContain('attributeName="fill"');
 expect(()=>readMotionCode(svg.replace('attributeName="width"','attributeName="href"'))).toThrow('Target animasi SVG tidak didukung: href.');
 expect(()=>readMotionCode(svg.replace('attributeName="width"','attributeName="transform"'))).toThrow('Gunakan <animateTransform>');
 expect(()=>readMotionCode(svg.replace('rgb(30 80 150)',String.raw`u\72 l(#ref)`))).toThrow('Gunakan warna solid');
});
