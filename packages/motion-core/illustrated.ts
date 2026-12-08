import type {Layer,Transform} from './layers';
import {createLayer,defaultTransform} from './layers';

const ink='#142e50',blue='#36679b',light='#a8c8e6',white='#f8fcff';
const circle=(x:number,y:number,r:number)=>`M ${x-r} ${y} a ${r} ${r} 0 1 0 ${r*2} 0 a ${r} ${r} 0 1 0 ${-r*2} 0 Z`;
type Pose = [frame:number,transform:Partial<Transform>];
type Illustration = {id:string;name:string;description:string;category:'Kendaraan'|'Ikon'|'Sosmed'|'Perangkat';layers:()=>Layer[]};

function shape(name:string,d:string,color:string,strokeWidth=0,poses:Pose[]=[]):Layer{
 const transform=defaultTransform();
 return {...createLayer('geometry',name.toLowerCase().replaceAll(' ','-')),name,color,intensity:100,
   svg:{d,box:[0,0,960,540],fill:strokeWidth===0,strokeWidth,mode:'static'},
   keyframes:poses.map(([frame,pose])=>({frame,color,easing:'smooth',transform:{...transform,...pose}}))};
}

const cloud='M 90 151 Q 95 127 126 132 Q 142 92 181 108 Q 199 105 216 133 Q 262 127 270 155 Q 270 172 242 172 H 116 Q 88 172 90 151 Z';
const heart='M 480 338 C 441 306 369 266 373 209 C 376 156 442 145 480 190 C 518 145 584 156 587 209 C 591 266 519 306 480 338 Z';
const bounce=(y=-6):Pose[]=>[[0,{}],[90,{y}],[179,{}]];

function wheel(x:number,name:string){
 const y=347;
 const spokes=`M ${x-56} ${y} H ${x+56} M ${x} ${y-56} V ${y+56} M ${x-40} 307 L ${x+40} 387 M ${x-40} 387 L ${x+40} 307`;
 const anchor={anchorX:x/9.6,anchorY:y/5.4};
 const layer=shape(name,circle(x,y,58)+' '+spokes,ink,6,[[0,anchor],[179,{...anchor,rotation:360}]]);
 layer.keyframes[0].easing='linear';
 return layer;
}

export const illustrated:Illustration[]=[
 {
   id:'sepeda-ontel',name:'Sepeda ontel berjalan',description:'Roda berputar di jalur kota.',category:'Kendaraan',
   layers:()=>[
     shape('Siluet Kota','M 0 376 V 306 H 96 V 272 H 154 V 306 H 254 V 242 H 343 V 305 H 699 V 263 H 789 V 296 H 875 V 246 H 960 V 376 Z','#c3daf0'),
     shape('Jalan','M 0 410 H 960 V 540 H 0 Z','#d4e6f6'),
     shape('Marka Jalan','M -120 462 H -63 M 0 462 H 57 M 120 462 H 177 M 240 462 H 297 M 360 462 H 417 M 480 462 H 537 M 600 462 H 657 M 720 462 H 777 M 840 462 H 897 M 960 462 H 1017',blue,5,[[0,{}],[179,{x:-25}]]),
     wheel(349,'Roda Belakang'),wheel(600,'Roda Depan'),
     shape('Rangka Sepeda','M 349 347 L 419 251 L 469 347 Z M 419 251 L 553 257 L 469 347 M 600 347 L 553 257 L 538 216 L 560 202 L 583 208 M 419 251 L 404 222 M 386 222 H 423 M 469 347 L 484 367 H 503',blue,11),
     shape('Keranjang','M 568 222 L 632 222 L 622 259 H 579 Z M 588 224 V 257 M 609 224 V 257',ink,4),
   ],
 },
 {
   id:'pesawat-awan',name:'Pesawat terbang di awan',description:'Sayap melintas di antara awan.',category:'Kendaraan',
   layers:()=>[
     shape('Awan Kiri',cloud,white,0,[[0,{}],[90,{x:-7,y:2}],[179,{}]]),
     shape('Awan Kanan','M 647 369 Q 663 332 707 346 Q 725 309 769 324 Q 797 331 806 350 Q 849 340 871 365 Q 890 393 852 409 H 673 Q 639 408 647 369 Z',white,0,[[0,{}],[90,{x:9,y:-3}],[179,{}]]),
     shape('Bayangan Pesawat','M 321 345 Q 502 323 675 338 L 649 349 Q 508 358 340 359 Z','#bdd7ed',0,bounce(2)),
     shape('Sayap Pesawat','M 438 271 L 372 163 L 409 155 L 535 250 Z M 481 288 L 408 379 L 445 377 L 581 280 Z',blue,0,bounce()),
     shape('Badan Pesawat','M 284 272 L 259 214 H 288 L 343 251 L 592 238 Q 644 235 681 259 Q 703 275 677 286 Q 646 295 583 295 H 347 Q 315 294 284 272 Z',ink,0,bounce()),
     shape('Jendela Pesawat',circle(430,268,6)+' '+circle(458,267,6)+' '+circle(486,266,6)+' '+circle(514,265,6)+' M 600 252 Q 627 251 645 262 L 604 264 Z',light,0,bounce()),
   ],
 },
 {
   id:'notifikasi-lonceng',name:'Lonceng notifikasi',description:'Lonceng bergoyang dengan indikator baru.',category:'Ikon',
   layers:()=>{
     const swing:Pose[]=[[0,{}],[27,{rotation:-13}],[54,{rotation:13}],[81,{rotation:-7}],[108,{}],[179,{}]];
     return [
       shape('Bidang Ikon',circle(480,270,175),'#dcecf8'),
       shape('Lonceng','M 386 318 Q 414 286 414 237 A 66 66 0 0 1 546 237 Q 546 286 574 318 Z M 455 334 H 505 Q 501 365 480 365 Q 459 365 455 334 Z',ink,0,swing),
       shape('Indikator',circle(555,184,19),blue,0,[[0,{opacity:0}],[38,{opacity:100}],[135,{opacity:100}],[179,{opacity:0}]]),
     ];
   },
 },
 {
   id:'reaksi-sosmed',name:'Reaksi suka sosmed',description:'Ikon hati berdenyut di dalam kartu.',category:'Sosmed',
   layers:()=>[
     shape('Kartu Sosmed','M 343 115 H 617 Q 667 115 667 165 V 356 Q 667 406 617 406 H 343 Q 293 406 293 356 V 165 Q 293 115 343 115 Z',white),
     shape('Ikon Suka',heart,blue,0,[[0,{}],[35,{scaleX:113,scaleY:113}],[65,{}],[100,{scaleX:107,scaleY:107}],[140,{}],[179,{}]]),
     shape('Aksen Sosmed','M 431 373 H 529',light,7),
   ],
 },
 {
   id:'ponsel-pesan',name:'HP menerima pesan',description:'Ponsel dengan gelembung pesan yang muncul.',category:'Perangkat',
   layers:()=>[
     shape('Bingkai Ponsel','M 365 64 H 550 Q 583 64 583 99 V 442 Q 583 477 550 477 H 365 Q 332 477 332 442 V 99 Q 332 64 365 64 Z',ink),
     shape('Layar Ponsel','M 366 77 H 548 Q 569 77 569 100 V 439 Q 569 464 548 464 H 366 Q 346 464 346 439 V 100 Q 346 77 366 77 Z','#cce3f5'),
     shape('Detail Ponsel','M 423 89 H 492 Q 502 89 502 99 Q 502 109 492 109 H 423 Q 413 109 413 99 Q 413 89 423 89 Z M 429 441 H 486',ink,5),
     shape('Gelembung Pesan','M 479 190 H 662 Q 696 190 696 225 V 277 Q 696 312 662 312 H 525 L 489 333 V 312 H 479 Q 446 312 446 277 V 225 Q 446 190 479 190 Z',blue,0,bounce(-5)),
     shape('Titik Pesan',circle(530,251,9)+' '+circle(571,251,9)+' '+circle(612,251,9),white,0,bounce(-5)),
   ],
 },
 {
   id:'ikon-centang',name:'Centang berhasil',description:'Tanda centang dengan gelombang halus.',category:'Ikon',
   layers:()=>[
     shape('Latar Ikon',circle(480,270,158),white),
     shape('Gelombang',circle(480,270,109),blue,5,[[0,{opacity:0}],[32,{opacity:90}],[120,{scaleX:134,scaleY:134,opacity:0}],[179,{opacity:0}]]),
     shape('Tanda Centang','M 414 272 L 465 322 L 552 215 L 577 236 L 466 369 L 390 296 Z',ink,0,[[0,{}],[62,{scaleX:109,scaleY:109}],[115,{}],[179,{}]]),
   ],
 },
 {
   id:'pesan-sosmed',name:'Chat sedang mengetik',description:'Tiga titik bergerak bergantian.',category:'Sosmed',
   layers:()=>[
     shape('Bubble Chat','M 331 153 H 630 Q 664 153 664 190 V 316 Q 664 352 630 352 H 390 L 330 393 V 352 Q 295 352 295 316 V 190 Q 295 153 331 153 Z',ink),
     ...[416,480,544].map((x,i)=>shape('Titik '+(i+1),circle(x,259,14),light,0,[[0,{}],[22+i*17,{}],[48+i*17,{y:-6}],[74+i*17,{}],[179,{}]])),
   ],
 },
 {
   id:'baterai-ponsel',name:'Baterai HP mengisi',description:'Indikator daya naik dan kembali dengan halus.',category:'Perangkat',
   layers:()=>[
     shape('Badan Baterai','M 312 180 H 613 Q 635 180 635 202 V 337 Q 635 359 613 359 H 312 Q 290 359 290 337 V 202 Q 290 180 312 180 Z M 649 240 H 671 V 300 H 649 Z',ink),
     shape('Layar Baterai','M 315 198 H 610 Q 617 198 617 205 V 334 Q 617 341 610 341 H 315 Q 308 341 308 334 V 205 Q 308 198 315 198 Z',white),
     shape('Isi Daya','M 327 216 H 593 Q 600 216 600 224 V 315 Q 600 323 593 323 H 327 Z',blue,0,[[0,{anchorX:34,scaleX:20}],[111,{anchorX:34,scaleX:100}],[139,{anchorX:34,scaleX:100}],[179,{anchorX:34,scaleX:20}]]),
   ],
 },
];
