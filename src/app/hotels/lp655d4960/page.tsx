import type {Metadata} from "next";
import {redirect} from "next/navigation";
import DirectPropertyPage from "../direct/[id]/page";
import {hotelSupplierPathRedirect} from "@/lib/travel/hotel-whitelabel";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Direct property booking preview | GTH PRO",robots:{index:false,follow:false}};
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};
export default async function RentumiPropertyPreview({searchParams}:Props){
 const requested=await searchParams,q=new URLSearchParams();
 for(const [key,value] of Object.entries(requested)){if(typeof value==="string")q.append(key,value);else if(Array.isArray(value))for(const item of value)q.append(key,item);}
 const supplier=hotelSupplierPathRedirect("/hotels/lp655d4960",q);
 if(supplier)redirect(supplier);
 return DirectPropertyPage({params:Promise.resolve({id:"lp655d4960"}),searchParams:Promise.resolve(requested)});
}
