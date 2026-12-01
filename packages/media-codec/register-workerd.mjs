// Explicit Wrangler entry dependency: do not rely on a traced local package's
// conditional export to retain its four compiled WASM modules. Only the trusted
// server bootstrap writes this immutable, isolate-local codec reference.
import {decodePixels,encodeWebP} from "./workerd.mjs";
const key=Symbol.for("gth.media-codec.workerd.v1");
Object.defineProperty(globalThis,key,{value:Object.freeze({decodePixels,encodeWebP}),enumerable:false,writable:false,configurable:false});
