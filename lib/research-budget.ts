import {cycleContext} from "./cycle-context";
import {assertCycleActive,startTrace,finishTrace} from "./research-trace";
import {env} from "cloudflare:workers";
import {db,now} from "./radar";
import {budgetDay,MODEL,POLICY,modelPricing,reservation,inferenceCost} from "./research-core";
import {vertexStatus,vertexAuthorization,vertexError,type VertexEnv} from "./vertex-auth";
import {geminiRequest,geminiEndpoint,geminiUsage,geminiJSON,geminiText,webReservation,WEB_ALLOWANCE,type WebTools,type GeminiResponse,type ThinkingLevel} from "./vertex-gemini";
import {INVESTMENT_ANALYST_SYSTEM} from "./investment-prompts";
export type Purpose="intake"|"followup"|"exploration"|"synthesis"|"conclusion";
export const modelConfigured=()=>vertexStatus(env as unknown as VertexEnv).configured;
export async function settings(){await db().prepare("INSERT OR IGNORE INTO research_settings (id,daily_cap,paused) VALUES (1,3,0)").bind().run();return (await db().prepare("SELECT * FROM research_settings WHERE id=1").bind().first<{daily_cap:number,paused:number,lock_owner:string|null,lock_until:string|null}>())!}
export async function budgetSnapshot(){const s=await settings();const PRICING=modelPricing();const rows=(await db().prepare("SELECT purpose, SUM(CASE WHEN status='reserved' THEN reserved ELSE charged END) AS committed, SUM(CASE WHEN status='settled' THEN charged ELSE 0 END) AS estimated, SUM(CASE WHEN status='reserved' THEN reserved ELSE 0 END) AS held,SUM(CASE WHEN model=? THEN COALESCE(input_tokens,0) ELSE 0 END) AS inputTokens,SUM(CASE WHEN model=? THEN cached_tokens ELSE 0 END) AS cachedTokens,COUNT(*) AS calls FROM budget_ledger WHERE day=? GROUP BY purpose").bind(MODEL,MODEL,budgetDay()).all<{purpose:string,committed:number,estimated:number,held:number,calls:number,inputTokens:number,cachedTokens:number}>()).results;return {day:budgetDay(),timezone:POLICY.timezone,cap:s.daily_cap,paused:!!s.paused,committed:rows.reduce((n,r)=>n+r.committed,0),estimated:rows.reduce((n,r)=>n+r.estimated,0),held:rows.reduce((n,r)=>n+r.held,0),connection:vertexStatus(env as unknown as VertexEnv),cache:{mode:"implicit",providerDefault:true,observedCachedTokens:rows.reduce((n,r)=>n+r.cachedTokens,0),inputTokens:rows.reduce((n,r)=>n+r.inputTokens,0),estimatedSavings:rows.reduce((n,r)=>n+r.cachedTokens,0)*(PRICING.inputPerMillion-PRICING.cachedInputPerMillion)/1e6,minimumPrefixTokens:6144},categories:rows,policy:POLICY,model:vertexStatus(env as unknown as VertexEnv).model,pricing:PRICING,search:{provider:"Google Search grounding",urlContext:true,queryUSD:WEB_ALLOWANCE.queryUSD,reservedQueries:WEB_ALLOWANCE.queries,invoiceHardCap:false},schedule:{active:false,intervalHours:3,reason:"An unattended scheduler is not connected. Use Start research to process a bounded cycle."}}}
export async function callModel(prompt:string,opts:{questionId:number,branchId?:number|null,purpose:Purpose,maxOutput?:number,thinkingLevel?:ThinkingLevel,web?:WebTools,timeoutMs?:number}){
 await assertCycleActive();
 const connection=vertexStatus(env as unknown as VertexEnv);if(!connection.configured)throw Error(connection.reason);
 if(new TextEncoder().encode(prompt).length>240000)throw Error("Analysis context exceeded its safe size limit.");
 const s=await settings();if(s.paused)throw Error("Research is paused.");const maxOutput=opts.maxOutput||8192;const pricedAt=new Date();const reserve=reservation(INVESTMENT_ANALYST_SYSTEM+prompt,maxOutput,pricedAt)+webReservation(opts.web,pricedAt);const id=crypto.randomUUID();const day=budgetDay();
 // One atomic pool across branches, purposes and workspaces. In-flight and uncertain usage count.
 const admitted=await db().prepare(`INSERT INTO budget_ledger (id,day,question_id,branch_id,purpose,reserved,charged,status,model,created_at)
 SELECT ?,?,?,?,?,?,0,'reserved',?,? FROM research_settings s WHERE s.id=1 AND s.paused=0
 AND COALESCE((SELECT SUM(CASE WHEN status='reserved' THEN reserved ELSE charged END) FROM budget_ledger WHERE day=?),0)+?<=MIN(s.daily_cap,3) RETURNING id`)
 .bind(id,day,opts.questionId,opts.branchId??null,opts.purpose,reserve,MODEL,now(),day,reserve).first();
 if(!admitted){
  const current=await settings();if(current.paused)throw Error("Research is paused in Global settings.");
  const totals=await db().prepare("SELECT COALESCE(SUM(CASE WHEN status='reserved' THEN reserved ELSE charged END),0) AS total FROM budget_ledger WHERE day=?").bind(day).first<{total:number}>();
  const cap=Math.min(current.daily_cap,3),committed=totals?.total||0;
  throw Error(`Budget limit: The shared daily budget has $${Math.max(0,cap-committed).toFixed(3)} available. This step needs a $${reserve.toFixed(3)} reservation before it can start. $${committed.toFixed(3)} of the shared $${cap.toFixed(2)} daily budget is committed, including simultaneous calls. Unfinished research stays queued.`);
 }

 const cycle=cycleContext.getStore();if(cycle)await db().prepare("UPDATE budget_ledger SET run_id=? WHERE id=?").bind(cycle.runId,id).run();
 let event:number|null=null;
 try{
  event=await startTrace("model",opts.web==="search"?"Google Search and source discovery":opts.web==="read"?"Reading the source with Google URL Context":opts.purpose==="conclusion"?"AI is writing a conclusion":opts.purpose==="synthesis"?"AI is planning the research":"AI is assessing article relevance",`Model: ${MODEL}. Waiting for the provider response.`);
  await assertCycleActive();
  // Only the requested serverless Gemini model is reachable; no dedicated deployment or fallback.
  const auth=await vertexAuthorization(env as unknown as VertexEnv);
  const r=await fetch(geminiEndpoint(auth.project),{method:"POST",redirect:"manual",headers:{"Content-Type":"application/json",...auth.headers},body:JSON.stringify(geminiRequest(prompt,maxOutput,opts.thinkingLevel,opts.web)),signal:AbortSignal.timeout(Math.max(1000,Math.min(opts.timeoutMs??(opts.web==="read"?30000:60000),90000)))});
  if(!r.ok)throw Error(await vertexError(r,auth.headers));
  const body=await r.json() as GeminiResponse;
  const usage=geminiUsage(body),{input,output,cached,toolInput}=usage;
  const grounding=body.candidates?.[0]?.groundingMetadata,urlContext=body.candidates?.[0]?.urlContextMetadata;
  const queryCount=grounding?.webSearchQueries?.length;
  // Query metadata is not a billing receipt. If absent, retain the full search allowance.
  const searchCost=opts.web==="search"?(queryCount===undefined?WEB_ALLOWANCE.queries:queryCount)*WEB_ALLOWANCE.queryUSD:0;
  const measured=usage.measured;const cost=measured?inferenceCost(input!,output!,cached,pricedAt)+toolInput*modelPricing(pricedAt).inputPerMillion/1e6+searchCost:reserve;
  await db().prepare("UPDATE budget_ledger SET status=?,charged=?,input_tokens=?,output_tokens=?,cached_tokens=?,detail=? WHERE id=?").bind(measured?"settled":"uncertain",cost,input??null,output??null,cached,measured?`Estimated tokens including tool input at the input rate; ${opts.web==="search"?queryCount??"unknown":0} search queries at $0.014. No free-tier credit assumed. Query metadata is not an invoice; allowances are not provider-enforced.`:"Usage unavailable; full reservation retained.",id).run();
  if(cost>reserve||(opts.web&&toolInput>WEB_ALLOWANCE.retrievalTokens)||(opts.web==="search"&&(queryCount??0)>WEB_ALLOWANCE.queries)){await db().prepare("UPDATE research_settings SET paused=1 WHERE id=1").bind().run();throw Error("Provider usage exceeded the reservation. Research paused for review.")}
  await finishTrace(event,"completed",`${input??"Unknown"} input tokens; ${output??"unknown"} output tokens; estimated $${cost.toFixed(4)}${opts.web==="search"?`; ${queryCount??"unknown"} search queries`:""}.`);
  await assertCycleActive();
  return {value:opts.web==="search"?{text:geminiText(body)}:geminiJSON(body),cost,modelVersion:body.modelVersion,usage,grounding,urlContext};
 }catch(e){await finishTrace(event,"failed",e instanceof Error?e.message:"Provider call failed");await db().prepare("UPDATE budget_ledger SET status='uncertain',charged=reserved,detail='Call failed or timed out; reservation retained conservatively.' WHERE id=? AND status='reserved'").bind(id).run();throw e}
}
