import {canonicalUrl} from "@/lib/research-core";
import {db,json,now,seed,validFeedUrl} from "@/lib/radar";

export async function POST(request:Request){try{
 await seed();const input=await request.json() as {questionId?:number,url?:string,title?:string,note?:string,articleId?:number};
 if(!Number.isInteger(input.questionId)||!input.questionId)return json({error:"Choose a research question"},400);
 const d=db();const q=await d.prepare("SELECT id FROM questions WHERE id=?").bind(input.questionId).first();if(!q)return json({error:"Question not found"},404);
 const note=String(input.note||"").trim().slice(0,1500);
 if(input.articleId){
  const a=await d.prepare("SELECT id FROM articles WHERE id=? AND question_id=?").bind(input.articleId,input.questionId).first();if(!a)return json({error:"Article not found"},404);
  await d.prepare("UPDATE articles SET significant=1,curator_note=?,saved_at=?,analysis_status='pending' WHERE id=?").bind(note,now(),input.articleId).run();
  return json({id:input.articleId,significant:true});
 }
 const raw=String(input.url||"").trim();if(!validFeedUrl(raw))return json({error:"Paste a public HTTPS article URL"},400);
 const u=new URL(raw);u.hash="";const url=canonicalUrl(raw);
 const existing=await d.prepare("SELECT id FROM articles WHERE question_id=? AND (url=? OR canonical_url=?)").bind(input.questionId,url,url).first<{id:number}>();
 if(existing){await d.prepare("UPDATE articles SET significant=1,curator_note=?,saved_at=?,analysis_status='pending' WHERE id=?").bind(note,now(),existing.id).run();return json({id:existing.id,significant:true})}
 const title=String(input.title||"").trim().slice(0,260)||`${u.hostname}${decodeURIComponent(u.pathname).replace(/[-_/]+/g," ").slice(0,160)}`;
 await d.prepare("INSERT INTO articles (question_id,url,title,source,excerpt,published_at,fetched_at,analysis_status,significant,curator_note,saved_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
  .bind(input.questionId,url,title,u.hostname,"",null,now(),"pending",1,note,now()).run();
 const a=await d.prepare("SELECT id FROM articles WHERE question_id=? AND (url=? OR canonical_url=?)").bind(input.questionId,url,url).first<{id:number}>();
 return json({id:a!.id,significant:true},201);
 }catch(e){return json({error:e instanceof Error?e.message:"Could not save article"},500)}}

export async function DELETE(request:Request){try{
 const {questionId,articleId}=await request.json() as {questionId:number,articleId:number};
 await db().prepare("UPDATE articles SET significant=0,curator_note='',saved_at=NULL WHERE id=? AND question_id=?").bind(articleId,questionId).run();
 return json({ok:true});
 }catch{return json({error:"Could not unpin article"},500)}}

export async function GET(req:Request){try{const p=new URL(req.url).searchParams;const q=Number(p.get("questionId")),id=Number(p.get("articleId"));if(!Number.isInteger(q)||!Number.isInteger(id))return json({error:"Invalid article"},400);const a=await db().prepare("SELECT * FROM articles WHERE question_id=? AND id=?").bind(q,id).first();return a?json(a):json({error:"Article not found"},404)}catch{return json({error:"Article unavailable"},503)}}
