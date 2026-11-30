/** Exact owner-generated Trip.com iframe sources. Referral IDs are public.
 * No arbitrary HTML, script, dynamic URL input or tracking rewrite. */
export const tripWidgets={
 banner:{id:"DB21695102",width:728,height:90,label:"Wide dynamic banner",src:"https://www.trip.com/partners/ad/DB21695102?Allianceid=11527727&SID=337245420&trip_sub1="},
 panel:{id:"S21695214",width:900,height:200,label:"Wide partner panel",src:"https://www.trip.com/partners/ad/S21695214?Allianceid=11527727&SID=337245420&trip_sub1="},
 compact:{id:"SB21695284",width:300,height:250,label:"Compact partner widget",src:"https://www.trip.com/partners/ad/SB21695284?Allianceid=11527727&SID=337245420&trip_sub1="},
 large:{id:"HS21695543",width:1200,height:1200,label:"Large partner panel",src:"https://www.trip.com/partners/ad/HS21695543?Allianceid=11527727&SID=337245420&trip_sub1="},
} as const;
export type TripWidgetKey=keyof typeof tripWidgets;
export function defaultTripWidget(width:number):TripWidgetKey|null{
 if(!Number.isFinite(width)||width<300)return null;
 return width>=728?"banner":"compact";
}
export function tripWidgetFits(key:TripWidgetKey,width:number):boolean{
 return Object.hasOwn(tripWidgets,key)&&Number.isFinite(width)&&width>=tripWidgets[key].width;
}
