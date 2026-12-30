import { parseCatalogManifest } from '@/features/catalog/manifest';
import { CatalogService, getCatalogConfig } from '@/features/catalog/catalog-service';
import { sha256, decodeBase64 } from '@/features/catalog/sha256';
import type { CatalogRuntime } from '@/features/catalog/catalog-runtime';
const score='MXL score bytes', musicxml='<score-partwise/>', interpretation='{"schemaVersion":1,"hymnId":"hino-001","events":[]}', pdf='PDF bytes';
const utf8=(value:string)=>new TextEncoder().encode(value);
const b64=(value:string)=>{
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',bytes=utf8(value);let out='';
 for(let i=0;i<bytes.length;i+=3){const a=bytes[i],b=bytes[i+1],c=bytes[i+2],n=(a<<16)|((b??0)<<8)|(c??0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(b===undefined?'=':alphabet[(n>>>6)&63])+(c===undefined?'=':alphabet[n&63]);}
 return out;
};
const hash=(value:string)=>sha256(utf8(value));
function makeManifest(){return parseCatalogManifest({schemaVersion:1,version:'2026.12.29.1',generatedAt:'2026-12-29T10:00:00Z',hymns:[{id:'hino-001',number:1,title:'Hino teste',score:{path:'versions/2026.12.29.1/hymns/hino-001/score.mxl',sizeBytes:utf8(score).length,sha256:hash(score),mediaType:'application/vnd.recordare.musicxml'},musicxml:{path:'versions/2026.12.29.1/hymns/hino-001/score.musicxml',sizeBytes:utf8(musicxml).length,sha256:hash(musicxml),mediaType:'application/vnd.recordare.musicxml+xml'},interpretation:{path:'versions/2026.12.29.1/hymns/hino-001/interpretation.json',sizeBytes:utf8(interpretation).length,sha256:hash(interpretation),mediaType:'application/json'},pdf:{path:'versions/2026.12.29.1/hymns/hino-001/score.pdf',sizeBytes:utf8(pdf).length,sha256:hash(pdf),mediaType:'application/pdf'}}]});}
function fakeRuntime():CatalogRuntime&{files:Map<string,string>;downloads:string[]}{
 const files=new Map<string,string>(),downloads:string[]=[];
 return {files,downloads,async ensureDirectory(){},async fileInfo(uri){const v=files.get(uri);return {exists:v!==undefined,...(v===undefined?{}:{size:decodeBase64(v).length})};},
 async download(url,dest){downloads.push(url);files.set(dest,b64(url.endsWith('score.mxl')?score:url.endsWith('score.pdf')?pdf:interpretation));},
 async readBase64(uri){const v=files.get(uri);if(v===undefined)throw Error('ausente');return v;},
 async readText(uri){const v=files.get(uri);if(v===undefined)throw Error('ausente');return uri.endsWith('interpretation.json')?new TextDecoder().decode(decodeBase64(v)):v;},
 async writeText(uri,value){files.set(uri,value);},
 async move(from,to){const v=files.get(from);if(v===undefined)throw Error('temporário ausente');files.set(to,v);files.delete(from);},
 async remove(uri){files.delete(uri);}};
}
describe('catálogo remoto',()=>{
 it('abre com manifesto embutido sem consultar CDN nem exigir rede',async()=>{
  const previous=process.env.EXPO_PUBLIC_HYMN_CDN_BASE_URL;
  delete process.env.EXPO_PUBLIC_HYMN_CDN_BASE_URL;
  const request=jest.fn();
  const runtime=fakeRuntime();
  const service=new CatalogService({},runtime,'/bundled/',request as unknown as typeof fetch);
  const result=await service.fetchManifestResult();
  expect(result.offline).toBe(true);
  expect(result.manifest.status).toBe('available');
  expect(result.manifest.hymns).toHaveLength(3402);
  expect(result.manifest.hymnals?.length).toBe(7);
  expect(result.manifest.books).toHaveLength(8);
  for (const hymnal of result.manifest.hymnals ?? []) {
   expect(hymnal.hymnCount).toBe(480);
   expect(hymnal.chorusCount).toBe(6);
  }
  expect(request).not.toHaveBeenCalled();
  expect(runtime.downloads).toHaveLength(0);
  if(previous!==undefined)process.env.EXPO_PUBLIC_HYMN_CDN_BASE_URL=previous;
 });
 it('permite HTTP apenas para o preview local em desenvolvimento',()=>{
  const previous=process.env.EXPO_PUBLIC_HYMN_CDN_BASE_URL;
  process.env.EXPO_PUBLIC_HYMN_CDN_BASE_URL='http://127.0.0.1:8787';
  expect(getCatalogConfig().baseUrl).toBe('http://127.0.0.1:8787');
  process.env.EXPO_PUBLIC_HYMN_CDN_BASE_URL='http://cdn.example.invalid';
  expect(()=>getCatalogConfig()).toThrow(/HTTPS/);
  if(previous===undefined)delete process.env.EXPO_PUBLIC_HYMN_CDN_BASE_URL;
  else process.env.EXPO_PUBLIC_HYMN_CDN_BASE_URL=previous;
 });
 it('valida manifesto versionado com score.mxl e interpretation.json',()=>{const m=makeManifest();expect(m.version).toBe('2026.12.29.1');expect(m.hymns[0].score.path).toMatch(/score.mxl$/);expect(m.hymns[0].interpretation.path).toMatch(/interpretation.json$/);});
 it('rejeita traversal, hash inválido e IDs duplicados',()=>{
  const raw={schemaVersion:1,version:'2026.12.29.1',generatedAt:'2026-12-29T10:00:00Z',hymns:[{id:'x',title:'X',score:{path:'../score.mxl',sizeBytes:1,sha256:'a'.repeat(64),mediaType:'x'},interpretation:{path:'versions/v1/hymns/x/interpretation.json',sizeBytes:1,sha256:'b'.repeat(64),mediaType:'x'}}]};
  expect(()=>parseCatalogManifest(raw)).toThrow(/Caminho/);
  const valid=makeManifest(), hymn=valid.hymns[0];
  expect(()=>parseCatalogManifest({...valid,hymns:[{...hymn,score:{...hymn.score,sha256:'z'.repeat(64)}}]})).toThrow(/SHA-256/);
  expect(()=>parseCatalogManifest({...raw,hymns:[hymn,hymn]})).toThrow(/duplicado/);
 });
 it('usa o último manifesto válido quando a CDN fica indisponível',async()=>{
  const runtime=fakeRuntime(),request=jest.fn().mockResolvedValue({ok:true,json:async()=>makeManifest()});
  const service=new CatalogService({baseUrl:'https://cdn.example.invalid/catalog'},runtime,'/cache/',request as unknown as typeof fetch);
  const online=await service.fetchManifest();expect(online.version).toBe('2026.12.29.1');
  request.mockRejectedValue(new Error('offline'));
  const offline=await service.fetchManifest();expect(offline.version).toBe(online.version);
 });
 it('carrega e valida a interpretação JSON associada ao ID do hino',async()=>{
  const runtime=fakeRuntime(),service=new CatalogService({baseUrl:'https://cdn.example.invalid/catalog'},runtime,'/cache/');
  const result=await service.loadHymnInterpretation(makeManifest(),'hino-001');
  expect(result).toEqual({schemaVersion:1,hymnId:'hino-001',events:[]});
 });
 it('só baixa PDF quando a leitura visual é solicitada',async()=>{
  const runtime=fakeRuntime(),service=new CatalogService({baseUrl:'https://cdn.example.invalid/catalog'},runtime,'/cache/'),m=makeManifest();
  await service.downloadHymnAssets(m,'hino-001');expect(runtime.downloads).toHaveLength(2);
  const pdfUri=await service.downloadHymnPdf(m,'hino-001');
  expect(pdfUri).toContain('score.pdf');expect(runtime.downloads).toHaveLength(3);
 });
 it('calcula SHA-256 e decodifica Base64 com vetores conhecidos',()=>{
  expect(sha256(new Uint8Array())).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  expect(sha256(decodeBase64('YWJj'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
 });
 it('baixa score e interpretação sob demanda, valida integridade e reutiliza cache',async()=>{
  const runtime=fakeRuntime(),service=new CatalogService({baseUrl:'https://cdn.example.invalid/catalog'},runtime,'/cache/'),m=makeManifest();
  const first=await service.downloadHymnAssets(m,'hino-001');expect(first.scoreUri).toContain('/2026.12.29.1/hymns/hino-001/score.mxl');expect(first.interpretationUri).toContain('interpretation.json');expect(runtime.downloads).toHaveLength(2);
  expect(await service.downloadHymnAssets(m,'hino-001')).toEqual(first);expect(runtime.downloads).toHaveLength(2);
 });
 it('não promove arquivo parcial com tamanho ou hash divergente',async()=>{
  const runtime=fakeRuntime();runtime.download=async(_url,dest)=>{runtime.files.set(dest,b64('adulterado'));};
  const service=new CatalogService({baseUrl:'https://cdn.example.invalid/catalog'},runtime,'/cache/');
  await expect(service.downloadHymnAssets(makeManifest(),'hino-001')).rejects.toThrow(/Tamanho divergente|SHA-256 divergente/);
  expect([...runtime.files.keys()].some(k=>k.endsWith('.part'))).toBe(false);
  expect([...runtime.files.keys()].some(k=>k.endsWith('score.mxl'))).toBe(false);
 });
});
