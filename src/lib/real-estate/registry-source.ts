/** Imported records and legacy manual registrations never represent offers. */
export function isRegistrySource(value:unknown):boolean{
 if(!value || typeof value!=="object")return false
 const row=value as Record<string,unknown>
 const source=String(row.source_type||"").trim().toLowerCase()
 return row.registry_only===true || source==="registry" || source==="rera" ||
   (source==="manual" && !!row.rera_id && !row.ingestion_source)
}
