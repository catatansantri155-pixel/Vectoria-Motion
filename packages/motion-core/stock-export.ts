import type {StockMetadata} from './stock';
import type {VideoMetadata} from '../rendering/spec';

export interface QualityReport {
  sampleCount: number;
  blank: number;
  flicker: number;
  clipping: number;
  loopBoundary: number;
  loopPass: boolean;
  manual: string[];
}
const standardSizes = new Set(['1920x1080','2048x1080','3840x2160','4096x2160','4096x2304','1080x1920','2160x3840','2160x4096','2304x4096','1080x1080','2160x2160']);
export function videoChecks(video: VideoMetadata) {
  return [
    {label:'Resolusi standar Adobe Stock', pass:standardSizes.has(video.width+'x'+video.height)},
    {label:'Durasi 5–60 detik', pass:video.duration>=5&&video.duration<=60},
    {label:'Frame rate standar', pass:[24,25,30,50,60].includes(video.fps)},
    {label:'Codec H.264 atau ProRes', pass:['h264','prores'].includes(video.codec)},
    {label:'Ukuran file sampai 3,9 GB', pass:video.bytes>0&&video.bytes<=3900000000},
  ];
}
export function stockFilename(name: string, format: string) {
  const slug = name.replace(/[^a-z0-9_-]+/gi,'-').replace(/^-+|-+$/g,'') || 'motion';
  return slug.slice(0,29-format.length)+'.'+format;
}
export function adobeCsv(filename: string, metadata: StockMetadata, category: string) {
  const title = metadata.title.trim();
  const keywords = metadata.keywords.map(word=>word.trim());
  if(filename.length>30||!/^[a-z0-9_-]+\.(mp4|mov|mpg)$/i.test(filename)) throw Error('Nama file MP4/MOV/MPG harus maksimal 30 karakter.');
  if(!title||title.length>70||/[,\r\n]/.test(title)||/^[=+@-]/.test(title)) throw Error('Judul harus 1–70 karakter tanpa koma, baris baru, atau awalan formula.');
  if(!keywords.length||keywords.length>50||keywords.some(word=>!word||/[,\r\n]/.test(word)||/^[=+@-]/.test(word))||new Set(keywords.map(word=>word.toLowerCase())).size!==keywords.length) throw Error('Gunakan 1–50 keyword unik dan urutkan berdasarkan relevansi.');
  if(category&&!/^(?:[1-9]|1\d|2[01])$/.test(category)) throw Error('Kategori Adobe harus berupa nomor 1–21 atau kosong.');
  if(metadata.releases.some(name=>name.length>30||!/^[a-z0-9_-]+\.jpe?g$/i.test(name))) throw Error('Nama release harus JPEG dan maksimal 30 karakter.');
  const quote = (value: string)=>'"'+value.replace(/"/g,'""')+'"';
  return 'Filename,Title,Keywords,Category,Releases\r\n'+[filename,title,keywords.join(', '),category,metadata.releases.join(', ')].map(quote).join(',')+'\r\n';
}
