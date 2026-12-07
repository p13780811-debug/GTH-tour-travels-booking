import "server-only";
import rows from "@/data/worldwide-airports.json";
import {createWorldwideAirportResolver} from "./arrival-marketplace";
const resolver=createWorldwideAirportResolver(rows);
export const resolveWorldwideAirport=resolver.get;
export const nearbyWorldwideAirports=resolver.nearby;
export const searchWorldwideAirports=resolver.search;
