export async function POST(){
 return Response.json({error:"Registry research is read-only."},{status:410,headers:{"Cache-Control":"private, no-store"}})
}
