import {db,json,seed} from "@/lib/radar";
import {graphSnapshot,ensureRoot} from "@/lib/research-graph";
import {budgetSnapshot,modelConfigured} from "@/lib/research-budget";
export const dynamic="force-dynamic";
export async function GET(request:Request){try{
 await seed();const d=db();const u=new URL(request.url);const questions=(await d.prepare("SELECT * FROM questions ORDER BY id DESC").bind().all()).results;
 const selected=Number(u.searchParams.get("questionId"))||Number((questions[0] as {id:number}).id);
 const q=questions.find(x=>Number((x as {id:number}).id)===selected);if(!q)return json({error:"Question not found"},404);
 await ensureRoot(selected,(q as {title:string}).title);
 const [articles,findings]=await Promise.all([
  d.prepare("SELECT * FROM articles WHERE question_id=? ORDER BY significant DESC, published_at DESC, id DESC LIMIT 250").bind(selected).all(),
  d.prepare("SELECT f.* FROM findings f JOIN articles a ON a.id=f.article_id WHERE f.question_id=? ORDER BY a.published_at DESC LIMIT 500").bind(selected).all()
 ]);
 const [graph,budget,runs,counts,searches]=await Promise.all([graphSnapshot(selected),budgetSnapshot(),d.prepare("SELECT * FROM research_runs WHERE question_id=? ORDER BY started_at DESC LIMIT 20").bind(selected).all(),d.prepare("SELECT COUNT(*) AS total,SUM(CASE WHEN analysis_status='pending' OR analysis_version<2 THEN 1 ELSE 0 END) AS pending FROM articles WHERE question_id=?").bind(selected).first(),d.prepare("SELECT id,query,response_text,metadata,created_at FROM web_searches WHERE question_id=? ORDER BY created_at DESC LIMIT 15").bind(selected).all()]);
 return json({questions,question:q,articles:articles.results.map(a=>{const {source_text,...rest}=a as Record<string,unknown>;void source_text;return rest}),findings:findings.results,modelConfigured:modelConfigured(),graph,budget,runs:runs.results,counts,searches:searches.results.map(row=>{const r=row as {id:string,query:string,response_text:string,metadata:string,created_at:string};const m=JSON.parse(r.metadata);return {id:r.id,query:r.query,text:r.response_text,created_at:r.created_at,queries:m.grounding?.webSearchQueries||[],sources:(m.grounding?.groundingChunks||[]).flatMap((c:{web?:{uri?:string,title?:string}})=>c.web?.uri?.startsWith("https://")?[{url:c.web.uri,title:c.web.title||"Source"}]:[])}})});
 }catch(e){return json({error:e instanceof Error?e.message:"Database unavailable"},503)}}
