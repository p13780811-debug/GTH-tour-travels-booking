export type DestinationBrowseParams = {
 page?: string | string[]; country?: string | string[]; region?: string | string[];
 sort?: string | string[]; view?: string | string[];
};

/** The unfiltered landing is featured. Existing directory URLs still work. */
export function destinationLandingMode(params:DestinationBrowseParams):"featured"|"directory" {
 return params.sort==="name"||params.sort==="country"||
  (typeof params.country==="string"&&!!params.country.trim())||
  (typeof params.region==="string"&&!!params.region.trim())||
  (typeof params.page==="string"&&/^[1-9]\d{0,3}$/.test(params.page))||
  params.view==="list"||params.view==="grid" ? "directory" : "featured";
}
