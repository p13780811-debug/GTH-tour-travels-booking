/** Pure, detail-route-only SEO helpers. No data fetching or commercial claims. */
export function detailText(value:unknown,max=160):string{
 if(typeof value!=="string")return "";
 const text=value.replace(/<[^>]*>/g," ").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim();
 if(!text||/^(?:null|undefined|n\/?a|unknown|not (?:provided|recorded|available)|(?:city|location|country|state|type) not provided|luxury property|property record|[-–—]+)$/i.test(text))return "";
 if(text.length<=max)return text;
 let out="";for(const ch of text){if(out.length+ch.length>max-1)break;out+=ch;}return out.trimEnd()+"…";
}
export function validEditorialSlug(value:unknown):value is string{
 return typeof value==="string"&&value.length<=160&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}
export function detailRobots(index:boolean,follow=true){
 return {index,follow,...(index?{"max-image-preview":"large" as const,"max-snippet":-1}:{})};
}
export type AirportFacts={name:string;code:string;city:string;country:string;icao:string;timezone:string};
export function airportSearchMeta(a:AirportFacts){
 return {title:a.name+" ("+a.code+") | Flights, Hotels & Transfers",
 description:"Plan flights to "+a.code+", search for nearby airport hotels and compare private airport transfers in "+a.city+", "+a.country+". Check the exact airport before booking."};
}
export function airportQuestions(a:AirportFacts){
 return [
 {question:"What is the airport code for "+a.name+"?",answer:"The IATA code is "+a.code+" and the ICAO code is "+a.icao+". Always confirm the airport code on your ticket."},
 {question:"Which time zone does "+a.code+" use?",answer:"The airport reference lists "+a.timezone+". Confirm local times with your airline."},
 {question:"Where is "+a.name+"?",answer:a.name+" is listed in "+a.city+", "+a.country+"."},
 {question:"Can I book a flight directly from this guide?",answer:"This is a planning guide. Use the flight search and confirm dates, availability, total price and booking terms with the provider."}
 ];
}
export function airportSchema(a:AirportFacts,canonical:string,home:string){
 const questions=airportQuestions(a);
 return {"@context":"https://schema.org","@graph":[
 {"@type":"Airport","@id":canonical+"#airport",name:a.name,iataCode:a.code,icaoCode:a.icao,url:canonical,address:{"@type":"PostalAddress",addressLocality:a.city,addressCountry:a.country}},
 {"@type":"BreadcrumbList","@id":canonical+"#breadcrumb",itemListElement:[{"@type":"ListItem",position:1,name:"Airports",item:home},{"@type":"ListItem",position:2,name:a.name,item:canonical}]},
 {"@type":"FAQPage","@id":canonical+"#faq",mainEntity:questions.map(q=>({"@type":"Question",name:q.question,acceptedAnswer:{"@type":"Answer",text:q.answer}}))}
 ]};
}
type PropertyFacts={title?:unknown;location?:unknown;city?:unknown;district?:unknown;developer?:unknown;builder_name?:unknown;rera_id?:unknown;active_inventory_count?:unknown;historicalRegistry?:{projectType?:unknown}|null};
export function projectSearchMeta(p:PropertyFacts,registered:boolean){
 const name=detailText(p.title,76)||"Property details";
 const place=[p.location,p.city,p.district].map(v=>detailText(v,40)).find(Boolean)||"";
 const developer=[p.developer,p.builder_name].map(v=>detailText(v,38)).find(Boolean)||"";
 const ref=registered&&typeof p.rera_id==="string"&&/^P\d{11}$/.test(p.rera_id)?p.rera_id:"";
 const identity=name+(place&&!name.toLowerCase().includes(place.toLowerCase())?" – "+place:"");
 const heading=ref?"MahaRERA Record":"Project Details";
 const title=detailText(identity,Math.max(42,106-heading.length))+" | "+heading+" | GTH PRO";
 const subject=detailText(identity,65);
 const type=registered?detailText(p.historicalRegistry?.projectType,24):"";
 const facts=[ref?"MahaRERA "+ref:"",developer?"Developer: "+developer:"",type?"Recorded type: "+type:""].filter(Boolean);
 const action=registered?"View project dossier and request current details.":"Explore project details and request current information.";
 const description=detailText(subject+". "+(facts.length?facts.join(" · ")+". ":"")+action,205);
 return {title,description};
}
export function editorialSearchMeta(post:{title:string;description:string},section:string){
 return {title:detailText(post.title,104)+" | GTH PRO "+section+" Guides",description:detailText(post.description,190)||"Read the GTH PRO "+section.toLowerCase()+" research guide."};
}
/** Strip absent values only; preserve numbers, booleans, typed graph identifiers and actual text. */
export function compactDetailData(value:unknown):unknown{
 if(value===null||value===undefined)return undefined;
 if(typeof value==="string")return value.trim()&&!/^(?:null|undefined)$/i.test(value.trim())?value:undefined;
 if(typeof value==="number")return Number.isFinite(value)?value:undefined;
 if(Array.isArray(value)){const items=value.map(compactDetailData).filter(v=>v!==undefined);return items.length?items:undefined;}
 if(typeof value==="object"){const pairs=Object.entries(value).flatMap(([k,v])=>{const item=compactDetailData(v);return item===undefined?[]:[[k,item]];});return pairs.length?Object.fromEntries(pairs):undefined;}
 return value;
}
export function detailDate(value:unknown):value is string{
 return typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
}
