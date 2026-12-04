import "server-only";
import {decodeDossierImage} from "../media/image-codec";
import {deflateSync} from "node:zlib";

type Dossier={title:string;location:string;reference:string;source:string;status:string;price:string;date:string;attribution:string;image?:Buffer};
function pdfText(value:string,max:number):string{
 // Standard WinAnsi PDF font; transliterate Latin accents and explicitly
 // replace unsupported glyphs. Never interpret source strings as PDF syntax.
 return value.trim().slice(0,max).replace(/₹/g,"INR ").replace(/[–—]/g,"-").normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^\x20-\x7e]/g,"?").replace(/[\\()]/g,"\\$&");
}
function stream(dict:string,bytes:Uint8Array):Buffer{
 return Buffer.concat([Buffer.from("<< "+dict+" /Length "+bytes.length+" >>\nstream\n"),bytes,Buffer.from("\nendstream")]);
}
export async function createDossierPdf(data:Dossier):Promise<Uint8Array>{
 const commands:string[]=[];
 const rect=(x:number,y:number,w:number,h:number,color:string)=>commands.push(color+" rg "+x+" "+y+" "+w+" "+h+" re f");
 const line=(x:number,y:number,s:string,size=11,bold=false,max=100,color="0.09 0.17 0.25")=>commands.push(color+" rg BT /"+(bold?"F2":"F1")+" "+size+" Tf 1 0 0 1 "+x+" "+y+" Tm ("+pdfText(s,max)+") Tj ET");
 rect(0,0,595,842,"0.97 0.97 0.96");rect(0,710,595,132,"0.024 0.078 0.15");rect(34,787,5,31,"0.77 0.64 0.35");
 line(51,790,"GTH PRO",23,true,30,"1 1 1");line(34,743,"PROPERTY RESEARCH DOSSIER",22,true,50,"1 1 1");
 line(34,680,"SOURCE-AWARE PROJECT RECORD",11,true,60,"0.58 0.44 0.22");line(34,651,data.title,16,true,58);
 rect(34,388,527,235,"0.91 0.89 0.84");
 let image:Buffer|null=null,note="No image approved for dossier redistribution.";
 if(data.image){
  try{
   const p=await decodeDossierImage(data.image);
   const rgb=new Uint8Array(p.width*p.height*3);
   for(let i=0,j=0;i<p.data.length;i+=4,j+=3){const alpha=p.data[i+3]/255;for(let k=0;k<3;k++)rgb[j+k]=Math.round(p.data[i+k]*alpha+255*(1-alpha));}
   image=stream("/Type /XObject /Subtype /Image /Width "+p.width+" /Height "+p.height+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode",deflateSync(rgb,{level:6}));
   const scale=Math.min(527/p.width,235/p.height),w=p.width*scale,h=p.height*scale;
   commands.push("q "+w.toFixed(3)+" 0 0 "+h.toFixed(3)+" "+(34+(527-w)/2).toFixed(3)+" "+(388+(235-h)/2).toFixed(3)+" cm /Im0 Do Q");
   note="Approved media: "+data.attribution;
  }catch{note="Approved photo could not be safely decoded; omitted.";}
 }
 line(34,371,note,9,false,100,"0.33 0.40 0.47");
 rect(34,155,527,196,"1 1 1");line(51,331,"RECORDED FACTS",12,true,50,"0.58 0.44 0.22");
 line(51,302,"Location: "+data.location,10,false,82);line(51,275,"Registry reference: "+(data.reference||"Not recorded"),10,false,82);
 line(51,248,"Status: "+data.status,10,false,82);line(51,221,"Price: "+data.price,10,false,82);
 line(51,193,"Official source: "+(data.source||"Not supplied"),9,false,95);
 line(34,118,"official@gthproglobal.com",11,true);line(34,93,"Prepared "+data.date+" | GTH PRO Global Technical Hub",9);
 line(34,57,"Research only: not legal title verification, price guarantee or a booking.",8);
 line(34,39,"Confirm inventory, project details and transport conditions with sources.",8);
 const resources="/Font << /F1 4 0 R /F2 5 0 R >>"+(image?" /XObject << /Im0 7 0 R >>":"");
 const objects:Buffer[]=[
  Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"),
  Buffer.from("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"),
  Buffer.from("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << "+resources+" >> /Contents 6 0 R >>"),
  Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"),
  Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"),
  stream("",Buffer.from(commands.join("\n")+"\n"))
 ];
 if(image)objects.push(image);
 const parts=[Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n","binary")],offsets=[0];let position=parts[0].length;
 for(let i=0;i<objects.length;i++){const obj=Buffer.concat([Buffer.from((i+1)+" 0 obj\n"),objects[i],Buffer.from("\nendobj\n")]);offsets.push(position);parts.push(obj);position+=obj.length;}
 let trailer="xref\n0 "+(objects.length+1)+"\n0000000000 65535 f \n";
 for(const pos of offsets.slice(1))trailer+=String(pos).padStart(10,"0")+" 00000 n \n";
 trailer+="trailer\n<< /Size "+(objects.length+1)+" /Root 1 0 R >>\nstartxref\n"+position+"\n%%EOF\n";
 return new Uint8Array(Buffer.concat([...parts,Buffer.from(trailer)]));
}
