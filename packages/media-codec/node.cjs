// A CommonJS-resolvable Node entry prevents Next from emitting an opaque ESM
// external. OpenNext resolves the preceding workerd export to static WASM.
// Node-only dynamic import retains support for Node versions without require(ESM).
const codec=()=>import("./node.mjs");
exports.decodePixels=async (...args)=>(await codec()).decodePixels(...args);
exports.encodeWebP=async (...args)=>(await codec()).encodeWebP(...args);
