/** Pure header/container validation; this is not a substitute for full codec decoding. */
export type ImageKind="jpeg"|"png"|"webp";
export type ImageHeader={kind:ImageKind;width:number;height:number;mime:string};
export const MAX_DECODE_PIXELS=4_000_000;
const u24=(b:Uint8Array,o:number)=>b[o]+256*b[o+1]+65536*b[o+2];
const ascii=(b:Uint8Array,o:number,n:number)=>String.fromCharCode(...b.subarray(o,o+n));
// jSquash PNG intentionally tolerates CRC damage; reject it before decoding.
const crcTable=Uint32Array.from({length:256},(_,i)=>{let n=i;for(let j=0;j<8;j++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc32(b:Uint8Array,start:number,end:number):number{let crc=0xffffffff;for(let i=start;i<end;i++)crc=crcTable[(crc^b[i])&255]^(crc>>>8);return (crc^0xffffffff)>>>0;}
function invalid():never{throw new Error("Invalid or unsupported image");}
export function inspectImage(b:Uint8Array,maxBytes:number,maxPixels=MAX_DECODE_PIXELS):ImageHeader{
 if(!(b instanceof Uint8Array)||b.length<24||b.length>maxBytes)invalid();
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 let width=0,height=0,kind:ImageKind;
 if(b[0]===255&&b[1]===216&&b[2]===255){
  kind="jpeg";let p=2,found=false,sos=false;
  while(p<b.length){
   if(b[p++]!==255)invalid();
   while(p<b.length&&b[p]===255)p++;
   const marker=b[p++];
   if(marker===217)break;
   if(marker===216||marker===0||marker===1||marker>=208&&marker<=215||p+2>b.length)invalid();
   const size=v.getUint16(p);
   if(size<2||p+size>b.length)invalid();
   if([192,193,194].includes(marker)){
    if(found||size<8||b[p+2]!==8)invalid();
    height=v.getUint16(p+3);width=v.getUint16(p+5);
    if(![1,3,4].includes(b[p+7]))invalid();
    found=true;
   }else if([195,197,198,199,201,202,203,205,206,207].includes(marker))invalid();
   if(marker===218){sos=true;break;}
   p+=size;
  }
  if(!found||!sos||b[b.length-2]!==255||b[b.length-1]!==217)invalid();
 }else if([137,80,78,71,13,10,26,10].every((x,i)=>b[i]===x)){
  kind="png";let p=8,first=true,idat=false,ended=false;
  while(p+12<=b.length){
   const n=v.getUint32(p),type=ascii(b,p+4,4),next=p+12+n;
   if(next>b.length||!/^[A-Za-z]{4}$/.test(type)||crc32(b,p+4,next-4)!==v.getUint32(next-4))invalid();
   if(first){
    if(type!=="IHDR"||n!==13)invalid();
    width=v.getUint32(p+8);height=v.getUint32(p+12);first=false;
    const depth=b[p+16],color=b[p+17];const depths:Record<number,number[]>={0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]};
    if(!depths[color]?.includes(depth)||b[p+18]!==0||b[p+19]!==0||b[p+20]>1)invalid();
   }else if(type==="IHDR")invalid();
   if(["acTL","fcTL","fdAT"].includes(type))invalid();
   if(type==="IDAT")idat=true;
   if(type==="IEND"){if(n!==0||!idat||next!==b.length)invalid();ended=true;break;}
   p=next;
  }
  if(!ended)invalid();
 }else if(ascii(b,0,4)==="RIFF"&&ascii(b,8,4)==="WEBP"){
  kind="webp";if(v.getUint32(4,true)!==b.length-8)invalid();
  let p=12,canvasWidth=0,canvasHeight=0,image=false;
  while(p+8<=b.length){
   const name=ascii(b,p,4),n=v.getUint32(p+4,true),s=p+8,next=s+n+(n&1);
   if(next>b.length||n===0)invalid();
   if(name==="VP8X"){
    if(p!==12||n!==10||(b[s]&0x02)!==0)invalid();
    canvasWidth=1+u24(b,s+4);canvasHeight=1+u24(b,s+7);
   }else if(name==="ANIM"||name==="ANMF")invalid();
   else if(name==="VP8 "){
    if(image||n<10||(b[s]&1)!==0||b[s+3]!==157||b[s+4]!==1||b[s+5]!==42)invalid();
    width=v.getUint16(s+6,true)&0x3fff;height=v.getUint16(s+8,true)&0x3fff;image=true;
   }else if(name==="VP8L"){
    if(image||n<5||b[s]!==47)invalid();
    const bits=v.getUint32(s+1,true);if(bits>>>29)invalid();
    width=(bits&0x3fff)+1;height=((bits>>>14)&0x3fff)+1;image=true;
   }
   p=next;
  }
  if(p!==b.length||!image||canvasWidth&&canvasWidth!==width||canvasHeight&&canvasHeight!==height)invalid();
 }else return invalid();
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>8192||height>8192||width*height>maxPixels)invalid();
 return {kind,width,height,mime:"image/"+kind};
}
