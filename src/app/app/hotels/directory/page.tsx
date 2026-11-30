import type {Metadata} from "next";
import MobileAppSection from "../../[section]/page";

export const dynamic = "force-dynamic";
export const metadata:Metadata={title:"Hotel directory | GTH PRO App",robots:{index:false,follow:false}};

type Query = Record<string,string|string[]|undefined>;
export default function AppHotelDirectory({searchParams}:{searchParams:Promise<Query>}){
 return <MobileAppSection params={Promise.resolve({section:"hotels"})} searchParams={searchParams}/>;
}
