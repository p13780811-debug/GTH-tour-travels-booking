import type {RailPassId} from "./transport-console-data";
import {journeyCityPhoto} from "./journey-gallery-data";

/** Preserve the reviewed Tokyo location asset and existing destination editorial covers. */
export const railPassEditorialCovers:Record<RailPassId,string>={
  japan:"/images/locations/tokyo--1.webp",
  eurail:journeyCityPhoto("amsterdam"),
  swiss:journeyCityPhoto("zurich"),
  korail:journeyCityPhoto("seoul"),
};
