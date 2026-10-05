import {refreshQuestion} from "@/app/api/refresh/route";
import {db,seed} from "@/lib/radar";
export const dynamic="force-dynamic";
const rpc=(id:unknown,result:unknown)=>Response.json({jsonrpc:"2.0",id,result});
const error=(id:unknown,code:number,message:string)=>Response.json({jsonrpc:"2.0",id,error:{code,message}});
export async function POST(req:Request){
 const identity=req.headers.get("oai-authenticated-user-id");
 // The private Site's dispatcher authenticates requests, including service calls.
 // MCP data tools require a signed-in user, never the service bypass.
 const input=await req.json().catch(()=>null) as {jsonrpc?:string,id?:unknown,method?:string,params?:{name?:string,arguments?:{questionId?:number}}}|null;
 if(!input||input.jsonrpc!=="2.0")return error(null,-32600,"Invalid request");
 if(input.method==="initialize")return rpc(input.id,{protocolVersion:"2025-06-18",capabilities:{tools:{listChanged:false}},serverInfo:{name:"Thesis Radar",version:"1.0.0"}});
 if(input.method==="notifications/initialized")return new Response(null,{status:202});
 if(input.method==="tools/list")return rpc(input.id,{tools:[
 {name:"get_research_status",description:"Read the user's private research questions and last refresh status.",inputSchema:{type:"object",properties:{},additionalProperties:false}},
 {name:"refresh_research",description:"Use native Google Search and URL Context, then evaluate discovered and pending sources for saved investment research questions within the shared budget.",inputSchema:{type:"object",properties:{},additionalProperties:false}}
 ]});
 if(input.method!=="tools/call")return error(input.id,-32601,"Method not found");
 if(!identity)return new Response("Sign in required",{status:401});
 try{
  await seed();
  if(input.params?.name==="get_research_status"){
   const result=(await db().prepare("SELECT id,title,last_refresh_at,last_error FROM questions ORDER BY id DESC").bind().all()).results;
   return rpc(input.id,{content:[{type:"text",text:JSON.stringify(result)}]});
  }
  if(input.params?.name==="refresh_research"){
   const qs=(await db().prepare("SELECT id FROM questions ORDER BY id DESC LIMIT 10").bind().all<{id:number}>()).results;
   const results=[];for(const q of qs)results.push({questionId:q.id,...await refreshQuestion(q.id)});
   return rpc(input.id,{content:[{type:"text",text:JSON.stringify(results)}]});
  }
  return error(input.id,-32602,"Unknown tool");
 }catch(e){return rpc(input.id,{isError:true,content:[{type:"text",text:e instanceof Error?e.message:"Tool failed"}]})}
}
