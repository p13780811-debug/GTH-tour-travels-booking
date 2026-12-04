export const dynamic="force-dynamic";
// Non-Cloudflare hosting never trusts arbitrary visitor-supplied headers.
export function GET(){return Response.json({country:"",city:""},{headers:{"Cache-Control":"private, no-store","X-Robots-Tag":"noindex"}});}
