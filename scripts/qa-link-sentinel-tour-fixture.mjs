import {createServer} from "node:http";
const row={id:123,title:"Fixture London tour",city:"London",city_slug:"london",country:"United Kingdom",price_numeric:25,currency:"GBP",tags:["city-tour"],image_url:"/placeholder.jpg",affiliate_link:"https://www.getyourguide.com/london-l57/fixture-london-tour-t123/",provider:"getyourguide",source_name:"CI fixture",source_url:"",is_public:true,media_rights_verified:true};
createServer((req,res)=>{
 const u=new URL(req.url,"http://127.0.0.1");res.setHeader("Content-Type","application/json");
 if(req.method==="GET"&&u.pathname==="/__fixture"){res.end('{"fixtureOnly":true}');return;}
 if(req.method!=="GET"){res.statusCode=405;res.end("{}");return;}
 if(u.pathname==="/rest/v1/tours"&&u.searchParams.get("id")==="eq.123"&&u.searchParams.get("is_public")==="eq.true"&&u.searchParams.get("media_rights_verified")==="eq.true"){
  res.end(JSON.stringify([row]));return;
 }
 res.end("[]");
}).listen(4314,"127.0.0.1");
