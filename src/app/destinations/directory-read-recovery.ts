/**
 * Retrying a read is safe only for an interrupted network / temporary gateway
 * response. Preserve the original country/sort/range and cap both attempts at
 * one shared deadline. Never retry valid empty results, auth/validation errors,
 * or upstream rate limits. Aborted reads are never returned as catalogue rows.
 */
type ReadResult = { status: number; error: unknown };
const retryableStatus = (status: number) => status===502||status===503||status===504;
const responseNetworkError=(result:ReadResult)=>result.status===0&&!!result.error&&typeof result.error==="object"&&"message" in result.error&&typeof result.error.message==="string"&&/^(?:TypeError:\s*)?(?:fetch failed|Failed to fetch|NetworkError when attempting to fetch resource\.?|Load failed)$/i.test(result.error.message);
const networkError = (err: unknown) => err instanceof TypeError && /^(?:fetch failed|Failed to fetch|NetworkError when attempting to fetch resource\.?|Load failed)$/i.test(err.message);

export async function readDirectoryWithRecovery<T extends ReadResult>(
  read: (signal: AbortSignal) => PromiseLike<T>,
  budget = 6250,
  firstAttempt = 4150,
): Promise<T> {
  if(!Number.isInteger(budget)||!Number.isInteger(firstAttempt)||firstAttempt<1||budget<=firstAttempt||budget>6250)
    throw new Error("Invalid public directory read budget");
  const end = Date.now()+budget;
  for (let attempt=0; attempt<2; attempt++) {
    const left = end-Date.now();
    if (left<1) break;
    const signal = AbortSignal.timeout(Math.min(left,attempt===0?firstAttempt:left));
    try {
      const result = await read(signal);
      if (signal.aborted) {
        if (attempt===0&&end-Date.now()>=100) continue;
        break;
      }
      if (attempt===0&&result.error&&(retryableStatus(result.status)||responseNetworkError(result))&&end-Date.now()>=100) continue;
      return result;
    } catch (error) {
      if (attempt===0&&(signal.aborted||networkError(error))&&end-Date.now()>=100) continue;
      throw error;
    }
  }
  throw new Error("Public catalogue read exceeded its bounded deadline");
}
