export type Pixels={data:Uint8ClampedArray;width:number;height:number};
export function decodePixels(kind:"jpeg"|"png"|"webp",input:ArrayBuffer):Promise<Pixels>;
export function encodeWebP(pixels:Pixels,quality:number):Promise<Uint8Array>;
