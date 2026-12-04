// Next's ordinary Node build/test entrypoint. OpenNext must resolve the
// workerd conditional export instead of this filesystem-backed adapter.
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {makeCodec} from "./shared.mjs";
const require=createRequire(import.meta.url);
const paths={jpeg:"@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm",png:"@jsquash/png/codec/pkg/squoosh_png_bg.wasm",webpDecode:"@jsquash/webp/codec/dec/webp_dec.wasm",webpEncode:"@jsquash/webp/codec/enc/webp_enc.wasm"};
const modules=new Map();
export const {decodePixels,encodeWebP}=makeCodec(name=>{
 if(!Object.hasOwn(paths,name))throw Error("Unknown codec");
 if(!modules.has(name))modules.set(name,new WebAssembly.Module(readFileSync(require.resolve(paths[name]))));
 return modules.get(name);
});
