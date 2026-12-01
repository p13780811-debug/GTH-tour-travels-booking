// Only static, version-pinned jSquash glue. Avoid the auto-fetch/SIMD
// selector so workerd never attempts runtime WASM compilation.
import jpeg from "@jsquash/jpeg/codec/dec/mozjpeg_dec.js";
import webpDec from "@jsquash/webp/codec/dec/webp_dec.js";
import webpEnc from "@jsquash/webp/codec/enc/webp_enc.js";
import {initEmscriptenModule} from "@jsquash/webp/utils.js";
import {defaultOptions} from "@jsquash/webp/meta.js";
import pngDecode,{init as initPng} from "@jsquash/png/decode.js";

function imageDataSupport(){
 if(typeof globalThis.ImageData!=="undefined")return;
 Object.defineProperty(globalThis,"ImageData",{configurable:true,writable:true,value:class ImageData{
  constructor(data,width,height){
   if(!(data instanceof Uint8ClampedArray)||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||data.length!==width*height*4)throw Error("Invalid decoded pixel buffer");
   this.data=data;this.width=width;this.height=height;this.colorSpace="srgb";
  }
 }});
}
export function makeCodec(load){
 async function decodePixels(kind,input){
  imageDataSupport();
  if(kind==="png"){await initPng(await load("png"));return pngDecode(input);}
  if(kind==="jpeg"){
   const module=await initEmscriptenModule(jpeg,await load("jpeg"));
   const out=module.decode(input,true);if(!out)throw Error("JPEG decode failed");return out;
  }
  if(kind==="webp"){
   const module=await initEmscriptenModule(webpDec,await load("webpDecode"));
   const out=module.decode(input);if(!out)throw Error("WebP decode failed");return out;
  }
  throw Error("Unsupported codec");
 }
 async function encodeWebP(pixels,quality){
  const module=await initEmscriptenModule(webpEnc,await load("webpEncode"));
  const out=module.encode(pixels.data,pixels.width,pixels.height,{...defaultOptions,quality,method:2,thread_level:0,low_memory:1});
  if(!out)throw Error("WebP encode failed");return Uint8Array.from(out);
 }
 return {decodePixels,encodeWebP};
}
