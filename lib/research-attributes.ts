import {z} from "zod";
import type {Graph} from "@/components/research-workspace";
export const keyFactSchema=z.object({text:z.string().min(1).max(400),articleId:z.number().int().positive(),kind:z.enum(["reported_fact","attributed_claim"])});
export const keyFigureSchema=z.object({metric:z.string().min(1).max(120),value:z.string().min(1).max(80),unit:z.string().max(60),period:z.string().max(100),context:z.string().max(300),articleId:z.number().int().positive(),kind:z.enum(["reported","source_estimate"])});
export const attributesSchema=z.object({summary:z.string().max(400),opinion:z.string().max(800),keyFacts:z.array(keyFactSchema).max(12),keyFigures:z.array(keyFigureSchema).max(12)});
export type KeyFact=z.infer<typeof keyFactSchema>;
export type KeyFigure=z.infer<typeof keyFigureSchema>;
export type NodeAttributes=z.infer<typeof attributesSchema>;
export function readAttributes(value:unknown):NodeAttributes|null{try{const parsed=attributesSchema.safeParse(typeof value==="string"?JSON.parse(value):value);return parsed.success?parsed.data:null}catch{return null}}
export function validateAttributeSources(facts:KeyFact[],figures:KeyFigure[],allowed:Set<number>){if([...facts,...figures].some(x=>!allowed.has(x.articleId)))throw Error("Structured fact or figure cited evidence outside its readable source context. Previous analysis retained.")}
export const ATTRIBUTE_INSTRUCTIONS=`Use distinct structured fields, not headings embedded in prose. summary is a neutral 1–2 sentence gist, at most 400 characters. opinion is your conditional interpretation, at most 800 characters; use an empty string when no opinion is justified. keyFacts holds atomic source-reported facts or attributed claims, never your own inference. keyFigures holds only material quantities explicitly present in readable source material: preserve exact value/range/approximation, unit or currency, period and denominator/comparison context. Leave unknown unit or period empty; never infer them. kind=source_estimate for a forecast or estimate attributed to the source; kind=reported for an observed/reporting-period quantity. Do not put your own calculations in keyFigures. Every fact and figure must cite its supplied articleId. A fact tag means source-reported, not independently verified. Empty arrays are correct when evidence is missing. Do not extract facts/figures from headlines, user comments, prior AI opinions or Google Search summaries. Retain conflicting measurements separately with their sources; do not average them. No extra prose or Markdown outside JSON.`;
export const ATTRIBUTE_FORMAT=`keyFacts:[{text:string(max400),articleId:number,kind:"reported_fact|attributed_claim"}],keyFigures:[{metric:string(max120),value:string(max80),unit:string(max60),period:string(max100),context:string(max300),articleId:number,kind:"reported|source_estimate"}]`;

// Read explicit fields only. Legacy prose is never heuristically promoted to facts or figures.
export function attributesForNode(graph:Graph,nodeId:number){
 const node=graph.nodes.find(n=>n.id===nodeId),conclusion=graph.conclusions?.find(c=>c.node_id===nodeId)||graph.conclusions?.find(c=>c.scope_node_id===nodeId);
 const extracted=graph.evidence.filter(e=>e.node_id===nodeId&&!e.duplicate_of).flatMap(e=>{const a=readAttributes(e.attributes);return a?[{...a,articleId:e.article_id}]:[]});
 const dedupe=<T,>(rows:T[])=>[...new Map(rows.map(row=>[JSON.stringify(row),row])).values()];
 const facts=dedupe(conclusion?.content.keyFacts??extracted.flatMap(a=>a.keyFacts));
 const figures=dedupe(conclusion?.content.keyFigures??extracted.flatMap(a=>a.keyFigures));
 return {summary:conclusion?.content.summary||node?.summary||"",facts,figures,structured:!!conclusion?.content.keyFacts||extracted.length>0,conclusion,
  opinions:conclusion?[{text:conclusion.content.answer,articleId:null}]:dedupe(extracted.filter(a=>a.opinion).map(a=>({text:a.opinion,articleId:a.articleId})))};
}
