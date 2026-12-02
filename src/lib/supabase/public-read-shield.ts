import "server-only";

/** Fixed-operation, anonymous public read guard. No cached promises, request
 * objects, credentials or records are retained between Worker invocations.
 * Only completed failure counters and a cooldown timestamp are shared.
 * Callbacks MUST pass the supplied AbortSignal to the underlying fetch/SDK;
 * the guard intentionally does not race and abandon unresolved I/O.
 */
export type PublicReadFailure="caller_aborted"|"deadline"|"circuit_open"|"upstream_unavailable";
export class PublicReadShieldError extends Error {
 constructor(readonly category:PublicReadFailure){super(category);this.name="PublicReadShieldError";}
}
type Options={deadlineMs:number;failureThreshold?:number;cooldownMs?:number};
export function createPublicReadShield(options:Options){
 const {deadlineMs,failureThreshold=3,cooldownMs=15000}=options;
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>5000||!Number.isInteger(failureThreshold)||failureThreshold<1||failureThreshold>10||!Number.isInteger(cooldownMs)||cooldownMs<1000||cooldownMs>60000)throw Error("Invalid public read shield configuration");
 let failures=0,openUntil=0;
 function fail(category:PublicReadFailure):never{
  if(category!=="caller_aborted"){failures=Math.min(failureThreshold,failures+1);if(failures>=failureThreshold)openUntil=Date.now()+cooldownMs;}
  throw new PublicReadShieldError(category);
 }
 return {
  async run<T>(work:(signal:AbortSignal)=>PromiseLike<T>,callerSignal?:AbortSignal):Promise<T>{
   if(callerSignal?.aborted)throw new PublicReadShieldError("caller_aborted");
   if(openUntil>Date.now())throw new PublicReadShieldError("circuit_open");
   const deadline=AbortSignal.timeout(deadlineMs);
   const signal=callerSignal?AbortSignal.any([callerSignal,deadline]):deadline;
   let value:T;
   try{value=await work(signal);}catch{
    return fail(callerSignal?.aborted?"caller_aborted":deadline.aborted?"deadline":"upstream_unavailable");
   }
   if(signal.aborted)return fail(callerSignal?.aborted?"caller_aborted":"deadline");
   failures=0;openUntil=0;
   return value;
  }
 };
}
