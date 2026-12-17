// @vitest-environment jsdom
import {expect,test} from 'vitest';
import {readMotionCode} from '../apps/web/svgCode';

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

test('preserves stacked transforms, cumulative timing, path motion and local gradients',()=>{
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 120 80">
   <title>Motion</title>
   <defs>
     <linearGradient id="sky" x2="100%"><stop offset="0%" stop-color="#fff"/><stop offset="100%" stop-color="#00f"/></linearGradient>
     <path id="flight" d="M 20 20 L 90 50"/>
     <clipPath id="edge"><rect width="120" height="80"/></clipPath>
   </defs>
   <g style="fill: url(#sky); clip-path: url(#edge)">
     <rect width="20" height="10">
       <animateTransform id="turn" attributeName="transform" type="rotate" from="0" by="180" dur="1s" repeatDur="3s" accumulate="sum" additive="sum"/>
       <animateMotion begin="turn.begin+.5s" dur="2s" rotate="auto" additive="sum"><mpath xlink:href="#flight"/></animateMotion>
       <set attributeName="opacity" to="0.5" begin="turn.end" fill="freeze"/>
     </rect>
   </g>
 </svg>`;
 const clean=readMotionCode(svg);
 for(const part of ['additive="sum"','accumulate="sum"','repeatDur="3s"','xlink:href="#flight"','fill: url(#sky)','<set ']){
   expect(clean).toContain(part);
 }
 expect(()=>readMotionCode(svg.replace('additive="sum"','additive="invalid"'))).toThrow('additive');
 expect(()=>readMotionCode(svg.replace('xlink:href="#flight"','xlink:href="https://example.com/#flight"'))).toThrow('href');
 expect(()=>readMotionCode(svg.replace('url(#sky)','url(https://example.com/sky.svg)'))).toThrow();
 expect(()=>readMotionCode(svg.replace('fill: url(#sky)','background: red'))).toThrow('background');
 expect(()=>readMotionCode(svg.replace('<title>Motion</title>','<foreignObject/>'))).toThrow('foreignObject');
});

test('supports inline paths and rejects unrecognized motion attributes',()=>{
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><circle r="4"><animateMotion path="M 0 0 C 20 20 40 30 70 70" keyPoints="0;1" keyTimes="0;1" calcMode="linear" end="5s" dur="1s" repeatCount="2"/></circle></svg>';
 expect(readMotionCode(svg)).toContain('keyPoints="0;1"');
 expect(()=>readMotionCode(svg.replace('end="5s"','onbegin="someHandler()"'))).toThrow('onbegin');
});


test('preserves local use and symbol references',()=>{
 const svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 100 100"><defs><symbol id="star" viewBox="0 0 10 10"><path d="M 0 0 L 10 5 L 0 10 Z"/></symbol><g id="pair"><use href="#star" width="10" height="10"/><use xlink:href="#star" x="20" width="10" height="10"/></g></defs><use href="#pair"/></svg>';
 const clean=readMotionCode(svg);
 expect(clean).toContain('<symbol id="star"');
 expect(clean).toContain('xlink:href="#star"');
 expect(clean).toContain('href="#pair"');
 expect(()=>readMotionCode(svg.replace('href="#pair"','href="#missing"'))).toThrow(/ID bentuk/);
 expect(()=>readMotionCode(svg.replace('xlink:href="#star"','xlink:href="https://example.com/#star"'))).toThrow(/href/);
 expect(()=>readMotionCode(svg.replace('href="#star"','href="#pair"'))).toThrow(/lingkaran/);
});

test('bounds expanded size for nested reuse',()=>{
 const groups=Array.from({length:14},(_,i)=>i===0?'<g id="shape0"><circle r="5"/></g>':`<g id="shape${i}"><use href="#shape${i-1}"/><use href="#shape${i-1}"/></g>`).join('');
 expect(()=>readMotionCode(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>${groups}</defs><use href="#shape13"/></svg>`)).toThrow(/Terlalu banyak salinan/);
});
