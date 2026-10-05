import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const sql=new DatabaseSync(':memory:');for(const f of readdirSync(new URL('../drizzle/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../drizzle/'+f,import.meta.url),'utf8'));
class Statement{constructor(query,args=[]){this.query=query;this.args=args}bind(...args){return new Statement(this.query,args)}async first(column){const row=sql.prepare(this.query).get(...this.args)||null;return column?row?.[column]:row}async all(){return {results:sql.prepare(this.query).all(...this.args)}}async run(){const p=sql.prepare(this.query);if(/RETURNING|^SELECT/i.test(this.query))return {results:p.all(...this.args),success:true};p.run(...this.args);return {results:[],success:true}}}
globalThis.__testEnv={DB:{prepare:q=>new Statement(q),batch:async statements=>{sql.exec('BEGIN');try{const results=[];for(const s of statements)results.push(await s.run());sql.exec('COMMIT');return results}catch(e){sql.exec('ROLLBACK');throw e}}},GCP_AGENT_PLATFORM_API_KEY:'test-key',GCP_VERTEX_PROJECT_ID:'test-project'};
const {cycleContext}=await import('../lib/cycle-context.ts');const {withResearchWork,researchDb}=await import('../lib/research-trace.ts');const {PATCH}=await import('../app/api/cycles/route.ts');const {timeAgo,explainResearchIssue}=await import('../lib/research-status.ts');const {ResearchCycles}=await import('../components/research-cycles.tsx');const {runResearch}=await import('../lib/research-runner.ts');const {MODEL}=await import('../lib/research-core.ts');
const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002';
sql.exec("INSERT INTO questions(id,title,created_at) VALUES(1,'Question A','2026-09-29'),(2,'Question B','2026-09-29');INSERT INTO research_settings(id,daily_cap,paused)VALUES(1,3,0)");for(const id of [a,b])sql.prepare("INSERT INTO research_runs(id,question_id,started_at,status,heartbeat_at)VALUES(?,1,?,'running',?)").run(id,new Date().toISOString(),new Date().toISOString());
const inCycle=(id,fn)=>cycleContext.run({runId:id,questionId:1},fn);
test('separate cycles overlap, duplicate artifacts are shared, and stop fences late writes',async()=>{
 let release;const gate=new Promise(r=>release=r);let began;const started=new Promise(r=>began=r);let calls=0;
 const first=inCycle(a,()=>withResearchWork('article',10,'Assessing article',async()=>{calls++;began();await gate;await researchDb().prepare("UPDATE questions SET title='LATE WRITE' WHERE id=1").run()}));await started;
 assert.equal(await inCycle(b,()=>withResearchWork('article',10,'Same article',async()=>calls++)),null);assert.equal(calls,1);
 assert.equal(await inCycle(b,()=>withResearchWork('article',11,'Different article',async()=>42)),42);
 const wrong=await PATCH(new Request('https://test/api/cycles',{method:'PATCH',body:JSON.stringify({questionId:2,runId:a})}));assert.equal(wrong.status,404);
 const stopped=await PATCH(new Request('https://test/api/cycles',{method:'PATCH',body:JSON.stringify({questionId:1,runId:a})}));assert.equal(stopped.status,200);
 assert.equal(sql.prepare('SELECT status FROM research_runs WHERE id=?').get(b).status,'running');
 assert.equal(await inCycle(b,()=>withResearchWork('article',10,'Released artifact',async()=>43)),43,'no timed wait to reuse stopped work');
 release();await assert.rejects(first,/stopped/);assert.equal(sql.prepare('SELECT title FROM questions WHERE id=1').get().title,'Question A');assert.equal(sql.prepare('SELECT COUNT(*) n FROM research_write_guards').get().n,0);
 assert.ok(sql.prepare("SELECT id FROM research_events WHERE run_id=? AND status='skipped'").get(b));
});
test('two real runner calls coexist and never invoke duplicate conclusion inference',async()=>{
 sql.exec("INSERT INTO articles(id,question_id,url,title,source,excerpt,fetched_at,analysis_status,analysis_version,relevance,source_text)VALUES(80,2,'https://example.com/primary','Preliminary evidence','Example','','2026-09-29','analyzed',2,'high','The evidence is preliminary and does not settle the question.')");
 let release;const gate=new Promise(r=>release=r);let began;const started=new Promise(r=>began=r);let calls=0;
 const opinion={summary:'The evidence leaves the investment thesis unresolved.',keyFacts:[],keyFigures:[],title:'Evidence remains insufficient',answer:'There is no assessed source evidence in this workspace yet.',stance:'insufficient',confidence:'low',reasoningSummary:'A conclusion cannot be established without evidence.',counterargument:'The hypothesis may still prove correct.',supporting:[],opposing:[],unknowns:['Primary evidence missing.'],changeTests:['Collect primary evidence.'],implications:'No valuation judgment is possible.',relatedNodeIds:[],changeNote:'First view.',nextQuestions:[]};
 globalThis.fetch=async()=>{calls++;began();await gate;return Response.json({modelVersion:MODEL,candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(opinion)}]}}],usageMetadata:{promptTokenCount:100,candidatesTokenCount:200,totalTokenCount:300}})};
 const first=runResearch(2,undefined,undefined,true,'20000000-0000-4000-8000-000000000001');await started;
 const second=await runResearch(2,undefined,undefined,true,'20000000-0000-4000-8000-000000000002');assert.equal(second.ok,true);assert.equal(calls,1);assert.ok(sql.prepare("SELECT id FROM research_runs WHERE question_id=2 AND status='running'").get());
 release();const result=await first;assert.equal(result.conclusionsUpdated,1);assert.equal(sql.prepare("SELECT COUNT(*) n FROM conclusions WHERE question_id=2").get().n,1);assert.equal(sql.prepare("SELECT COUNT(*) n FROM research_claims WHERE question_id=2").get().n,0);
 const replay=await runResearch(2,undefined,undefined,true,'20000000-0000-4000-8000-000000000001');assert.equal(replay.reused,true);assert.equal(calls,1);
});
test('relative time, error explanation and current cycle UI are precise',()=>{
 const at=Date.parse('2026-09-29T08:30:00Z');assert.equal(timeAgo('2026-09-29T08:28:00Z',at),'2 minutes ago');assert.equal(timeAgo('2026-09-29T06:30:00Z',at),'2 hours ago');assert.equal(timeAgo(null,at),'Time not recorded');assert.equal(explainResearchIssue('The operation was aborted due to timeout').title,'A request timed out');
 const data={runs:[{id:a,question_id:1,started_at:'2026-09-29T08:29:00Z',finished_at:null,status:'running',added:3,analyzed:1,searches:1,duplicates:0,conclusions:0,message:''}],events:[{id:1,run_id:a,label:'AI is assessing article relevance',stage:'model',status:'running',detail:'Waiting for provider response.',started_at:'2026-09-29T08:29:30Z',finished_at:null}],claims:[],active:[]};
 const html=renderToStaticMarkup(React.createElement(ResearchCycles,{data,onStop:()=>{}}));assert.ok(html.includes('Current cycle'));assert.ok(html.includes('Stop cycle'));assert.ok(html.includes('AI is assessing article relevance'));assert.ok(html.includes('3 articles added'));assert.ok(html.includes('Cycle steps'));
});
