import {hotelComparisonOptions} from "@/lib/travel/hotel-comparison";

export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};

export function GET(request:Request){
 const {search,searchParams}=new URL(request.url);
 const options=search.length<=3000?hotelComparisonOptions(searchParams):null;
 return options
  ?Response.json({options},{headers})
  :Response.json({error:"Select a valid destination, currency and stay details."},{status:400,headers});
}
