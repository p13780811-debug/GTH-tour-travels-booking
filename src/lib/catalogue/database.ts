import "server-only"

type Param=string|number
interface Statement {
 bind(...params:Param[]):Statement
 all<T>():Promise<{success:boolean;results:T[]}>
}
export type Database={prepare(statement:string):Statement}
type Binding="GTH_ATTRACTIONS"|"GTH_MAHARERA"
type Env=Partial<Record<Binding,Database> & Record<`${Binding}_READS`,string>>

// Never use credentials or public client variables to select the storage backend.
export function database(name:Binding):Database|null{
 const context=Reflect.get(globalThis,Symbol.for("__cloudflare-context__")) as {env?:Env}|undefined
 const env=context?.env
 if(!env||env[`${name}_READS`]!=="enabled")return null
 const db=env[name]
 if(!db||typeof db.prepare!=="function")throw Error("Catalogue binding unavailable")
 return db
}
export async function read<T>(db:Database,sql:string,args:Param[]=[]){
 const statement=db.prepare(sql)
 const result=await (args.length?statement.bind(...args):statement).all<T>()
 if(!result.success||!Array.isArray(result.results))throw Error("Catalogue query failed")
 return result.results
}
