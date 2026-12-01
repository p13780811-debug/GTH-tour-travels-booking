// Wrangler embeds these as WebAssembly.Module resources, not JS bytes.
// No filesystem, runtime fetch, compilation, or additional Worker binding.
import jpeg from "@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm";
import png from "@jsquash/png/codec/pkg/squoosh_png_bg.wasm";
import webpDecode from "@jsquash/webp/codec/dec/webp_dec.wasm";
import webpEncode from "@jsquash/webp/codec/enc/webp_enc.wasm";
import {makeCodec} from "./shared.mjs";
const modules={jpeg,png,webpDecode,webpEncode};
export const {decodePixels,encodeWebP}=makeCodec(name=>modules[name]);
