/** Reviewed supplier property types from the official Hotels List widget
 * reference. Unknown metadata is never inferred from a property name. */
export const HOTEL_PROPERTY_TYPES=[
 [204,"Hotels"],[201,"Apartments"],[206,"Resorts"],[213,"Villas"],
 [203,"Hostels"],[216,"Guest houses"],[208,"Bed and breakfasts"],
 [219,"Aparthotels"],[220,"Holiday homes"],[222,"Homestays"],
 [225,"Capsule hotels"],[228,"Chalets"],[250,"Private vacation homes"],
 [257,"Cabins"],[274,"All-inclusive properties"]
] as const;
export function hotelPropertyTypeLabel(id:unknown):string|undefined{
 return HOTEL_PROPERTY_TYPES.find(([value])=>value===id)?.[1];
}
export function matchesHotelPropertyType(id:unknown,selected:string):boolean{
 return selected==="all"||HOTEL_PROPERTY_TYPES.some(([value])=>String(value)===selected&&value===id);
}
