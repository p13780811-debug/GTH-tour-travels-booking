import {decodePixels,encodeWebP,type Pixels} from "@gth/media-codec";
import {inspectImage,MAX_DECODE_PIXELS} from "./image-header";
import {RequestError} from "../security/request";

type Limits={maxInput:number;maxOutput:number;maxSide:number;quality?:number};
let busy=false;
async function exclusively<T>(operation:()=>Promise<T>):Promise<T>{
 // No unbounded queue of images in a Worker isolate.
 if(busy)throw new RequestError("Image processor is busy. Retry shortly.",503);
 busy=true;
 try{return await operation();}finally{busy=false;}
}
function checkedPixels(raw:Pixels,width:number,height:number):Pixels{
 if(!raw||!(raw.data instanceof Uint8ClampedArray)||!Number.isSafeInteger(raw.width)||!Number.isSafeInteger(raw.height)||raw.width<1||raw.height<1||
    raw.width*raw.height>MAX_DECODE_PIXELS||raw.data.length!==raw.width*raw.height*4||
    !(raw.width===width&&raw.height===height||raw.width===height&&raw.height===width))throw new Error("Invalid decoded dimensions");
 return raw;
}
export function resizePixels(source:Pixels,maxSide:number):Pixels{
 if(!Number.isSafeInteger(maxSide)||maxSide<1||maxSide>1800)throw Error("Invalid resize limit");
 const ratio=Math.min(1,maxSide/Math.max(source.width,source.height));
 const width=Math.max(1,Math.floor(source.width*ratio)),height=Math.max(1,Math.floor(source.height*ratio));
 if(width===source.width&&height===source.height)return source;
 const data=new Uint8ClampedArray(width*height*4);
 // Bounded bilinear resampling, with premultiplied alpha to avoid halos.
 for(let y=0;y<height;y++){
  const sy=(y+.5)*source.height/height-.5,y0=Math.max(0,Math.floor(sy)),y1=Math.min(source.height-1,y0+1),fy=Math.max(0,sy-y0);
  for(let x=0;x<width;x++){
   const sx=(x+.5)*source.width/width-.5,x0=Math.max(0,Math.floor(sx)),x1=Math.min(source.width-1,x0+1),fx=Math.max(0,sx-x0);
   const a=(y0*source.width+x0)*4,b=(y0*source.width+x1)*4,c=(y1*source.width+x0)*4,d=(y1*source.width+x1)*4;
   const wa=(1-fx)*(1-fy),wb=fx*(1-fy),wc=(1-fx)*fy,wd=fx*fy;
   const alpha=source.data[a+3]*wa+source.data[b+3]*wb+source.data[c+3]*wc+source.data[d+3]*wd;
   const i=(y*width+x)*4;data[i+3]=alpha;
   if(alpha>0)for(let k=0;k<3;k++)data[i+k]=(source.data[a+k]*source.data[a+3]*wa+source.data[b+k]*source.data[b+3]*wb+source.data[c+k]*source.data[c+3]*wc+source.data[d+k]*source.data[d+3]*wd)/alpha;
  }
 }
 return {width,height,data};
}
async function decode(input:Uint8Array,mime:string|undefined,maxInput:number,maxSide:number):Promise<Pixels>{
 const h=inspectImage(input,maxInput);
 if(mime&&mime!==h.mime)throw Error("Image type mismatch");
 // Copy only the bounded view, not a potentially larger Buffer allocation.
 const bytes=Uint8Array.from(input);
 const decoded=checkedPixels(await decodePixels(h.kind,bytes.buffer),h.width,h.height);
 return resizePixels(decoded,maxSide);
}
export async function normalizeUploadImage(input:Uint8Array,mime:string,limits:Limits):Promise<Uint8Array>{
 if(input.byteLength<1||input.byteLength>limits.maxInput)throw new RequestError("Image exceeds upload size limit",413);
 return exclusively(async()=>{
  let encoded:Uint8Array;
  try{
   const pixels=await decode(input,mime,limits.maxInput,limits.maxSide);
   encoded=await encodeWebP(pixels,limits.quality??78);
   if(encoded.length>limits.maxOutput)throw new RequestError("Processed image exceeds size limit",413);
   const h=inspectImage(encoded,limits.maxOutput);
   if(h.kind!=="webp"||h.width!==pixels.width||h.height!==pixels.height)throw Error("Invalid output");
   // New output must contain only pixel-related WebP chunks, not source
   // EXIF, GPS, ICC, XMP, animation or arbitrary appended metadata.
   const view=new DataView(encoded.buffer,encoded.byteOffset,encoded.byteLength);
   for(let p=12;p<encoded.length;){
    const name=String.fromCharCode(...encoded.subarray(p,p+4));
    if(!["VP8X","VP8 ","VP8L","ALPH"].includes(name))throw Error("Unexpected encoded metadata");
    const n=view.getUint32(p+4,true);p+=8+n+(n&1);
   }
  }catch(error){if(error instanceof RequestError)throw error;throw new RequestError("Image could not be safely decoded or resized. Use a JPEG, PNG or WebP no larger than 4 megapixels.",415);}
  if(encoded.length>limits.maxOutput)throw new RequestError("Processed image exceeds size limit",413);
  return encoded;
 });
}
export function decodeDossierImage(input:Uint8Array):Promise<Pixels>{
 return exclusively(()=>decode(input,undefined,5*1024*1024,1100));
}
