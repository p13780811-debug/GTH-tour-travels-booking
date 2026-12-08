// Keep the existing workflow entrypoint; both gates use the same permanent policy.
import {runBoundaryGuard} from "./check-connected-travel-boundaries.mjs";
runBoundaryGuard("Hotel landing");
