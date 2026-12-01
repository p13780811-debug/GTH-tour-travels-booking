// Next's CommonJS external may retain the Node entry after tracing a local
// symlink. The real Worker entry explicitly registers the statically imported
// codec before serving any requests. Ordinary Node builds keep their adapter.
const workerCodec=Symbol.for("gth.media-codec.workerd.v1");
const codec=()=>{
 const registered=globalThis[workerCodec];
 if(registered)return Promise.resolve(registered);
 if(globalThis.navigator?.userAgent==="Cloudflare-Workers")throw Error("Worker image codec not registered");
 return import("./node.mjs");
};
exports.decodePixels=async (...args)=>(await codec()).decodePixels(...args);
exports.encodeWebP=async (...args)=>(await codec()).encodeWebP(...args);
