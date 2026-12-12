"use client";
import {useMemo,useSyncExternalStore} from "react";
import {usePathname,useSearchParams} from "next/navigation";
import {hotelCurrency} from "@/lib/travel/hotel-currency";

export const HOTEL_SEARCH_QUERY_EVENT="gth-hotel-search-query-change";
export function isHotelSearchPath(path:string){return path==="/hotels"||path==="/app/hotels"||path==="/app/hotels/directory"||path==="/hotels/profiles";}

/** Currency is a route-local URL preference, not a second booking state.
 * Next integrates native history with its router. The explicit event also
 * updates subscribers when the immutable app shell has an empty context. */
export function replaceHotelSearchCurrency(value:string){
 const url=new URL(window.location.href);
 if(!isHotelSearchPath(url.pathname))return;
 url.searchParams.set("currency",hotelCurrency(value));
 if(url.href!==window.location.href)window.history.replaceState(null,"",url);
 window.dispatchEvent(new Event(HOTEL_SEARCH_QUERY_EVENT));
}

// The app hotel shell is force-static. Next can supply an empty search
// parameter context for that initial render even when the URL has a query.
// The browser address is authoritative after hydration; retain Next's
// navigation subscription and listen to back/forward changes as well.
function subscribe(notify:()=>void){
 window.addEventListener("popstate",notify);
 window.addEventListener(HOTEL_SEARCH_QUERY_EVENT,notify);
 return ()=>{window.removeEventListener("popstate",notify);window.removeEventListener(HOTEL_SEARCH_QUERY_EVENT,notify);};
}
function browserQuery(){return window.location.search.slice(1); }
export function useHotelSearchParams(){
 const next=useSearchParams();
 const pathname=usePathname();
 // A force-static app shell cannot know the incoming request query at build
 // time. Returning Next's potentially populated client context during
 // hydration breaks the getServerSnapshot equality contract: React can leave
 // the original INR href in the DOM while the currency control shows USD.
 // Always start with the same empty query on both sides of app hydration.
 // The browser snapshot then triggers a real render with the request query.
 const staticAppShell=pathname==="/app/hotels";
 const query=useSyncExternalStore(subscribe,browserQuery,()=>staticAppShell?"":next.toString());
 return useMemo(()=>new URLSearchParams(query),[query,next,pathname]);
}
