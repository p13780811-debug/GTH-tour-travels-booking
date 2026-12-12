export type SightCandidate={id:string;title:string;city:string;country:string;image:string;category:string};
export function selectSightCards<T extends SightCandidate>(rows:readonly T[],city:string,country:string,verifiedImages:ReadonlySet<string>):T[];
export function experienceRegion(code:string):"asia"|"global";
