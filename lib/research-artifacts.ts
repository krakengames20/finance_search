import {db} from "./radar";
import {ensureRoot,sourceNode,type NodeRow} from "./research-graph";
import {anchorSchema,type ArtifactAnchor} from "./research-model";
export async function resolveAnchor(question:{id:number,title:string},input?:ArtifactAnchor){
 const anchor=anchorSchema.parse(input||{kind:"question",id:question.id});
 if(anchor.kind==="question"){if(String(anchor.id)!==String(question.id))throw Error("Question does not belong to this workspace.");const node=await ensureRoot(question.id,question.title);return {anchor,node,snapshot:{title:question.title,summary:node.summary,revision:0}}}
 if(anchor.kind==="article"){const node=await sourceNode(question.id,Number(anchor.id));const article=await db().prepare("SELECT id,title,url,source,excerpt,substr(source_text,1,6000) AS source_text,evidence_basis,relevance,relevance_reason,curator_note,analysis_status FROM articles WHERE id=? AND question_id=?").bind(Number(anchor.id),question.id).first();return {anchor,node,snapshot:{title:node.label,summary:node.summary,revision:0,article}}}
 if(anchor.kind==="node"){
  const node=await db().prepare("SELECT * FROM graph_nodes WHERE id=? AND question_id=?").bind(Number(anchor.id),question.id).first<NodeRow>();if(!node)throw Error("Node not found in this workspace.");
  const c=await db().prepare("SELECT revision,content FROM conclusions WHERE node_id=? AND question_id=?").bind(node.id,question.id).first<{revision:number,content:string}>();
  return {anchor,node,snapshot:{title:node.label,summary:node.summary,revision:c?.revision||0,conclusion:c?JSON.parse(c.content):null}};
 }
 const search=await db().prepare("SELECT query,response_text,job_id FROM web_searches WHERE id=? AND question_id=?").bind(String(anchor.id),question.id).first<{query:string,response_text:string,job_id:number|null}>();if(!search)throw Error("Research note not found in this workspace.");
 const job=search.job_id?await db().prepare("SELECT node_id FROM research_jobs WHERE id=? AND question_id=?").bind(search.job_id,question.id).first<{node_id:number}>():null;
 const node=job?await db().prepare("SELECT * FROM graph_nodes WHERE id=? AND question_id=?").bind(job.node_id,question.id).first<NodeRow>():null;
 return {anchor,node:node||await ensureRoot(question.id,question.title),snapshot:{title:search.query,summary:search.response_text.slice(0,5000),revision:0}};
}
