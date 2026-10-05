import { env } from "cloudflare:workers";

export const db = () => (env as unknown as {DB:D1Database}).DB;
export const now = () => new Date().toISOString();
export const json = (data:unknown,status=200) => Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function seed(){
 const d=db();
 const q=await d.prepare("SELECT id FROM questions LIMIT 1").bind().first<{id:number}>();
 if(q) return q.id;
 await d.prepare("INSERT INTO questions (title,created_at) VALUES (?,?)").bind("Is AI infrastructure capacity outrunning profitable demand?",now()).run();
 const created=await d.prepare("SELECT id FROM questions ORDER BY id DESC LIMIT 1").bind().first<{id:number}>();
 const id=created!.id;
 return id;
}
export function validFeedUrl(input:string){
 try {const u=new URL(input);const h=u.hostname.toLowerCase();return u.protocol==="https:"&&!u.username&&!u.password&&!/^(localhost|.*\.local|.*\.internal)$/.test(h)&&!/^\d+\.\d+\.\d+\.\d+$/.test(h)&&!h.includes(":")&&h.includes(".")&&(!u.port||u.port==="443")&&h.length<200&&input.length<1000;}catch{return false}
}
export function decodeXml(s:string){return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&amp;/g,"&").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim()}
export type SourceItem={title:string,url:string,excerpt:string,source:string,publishedAt:string|null,discoveryBasis?:string};
export const themes=["Capacity & demand","Power & deployment","Financing & returns","Models & pricing","Healthcare discovery","Regulation","Other"] as const;
