import {z} from "zod";
import {keyFactSchema,keyFigureSchema,validateAttributeSources} from "./research-attributes";
export const anchorSchema=z.object({kind:z.enum(["question","node","article","search"]).default("question"),id:z.union([z.string().min(1).max(100),z.number().int().positive()])});
export type ArtifactAnchor=z.infer<typeof anchorSchema>;
export type ResearchAction="followup"|"challenge";
export function artifactLayer(kind:string){return kind==="conclusion"?"conclusion":kind==="source"?"source":["thesis","subquestion","investigation"].includes(kind)?"question":"finding"}
export const layerLabels={conclusion:"AI conclusion",source:"Source material",question:"Research question",finding:"AI working finding"};
const cited=z.object({articleId:z.number().int().positive(),point:z.string().min(1).max(600)});
export const conclusionSchema=z.object({title:z.string().min(5).max(180),answer:z.string().min(20).max(1800),summary:z.string().min(1).max(400),keyFacts:z.array(keyFactSchema).max(6),keyFigures:z.array(keyFigureSchema).max(6),stance:z.enum(["supported","mixed","challenged","insufficient"]),confidence:z.enum(["low","medium","high"]),reasoningSummary:z.string().min(10).max(1600),counterargument:z.string().min(10).max(1200),supporting:z.array(cited).max(6),opposing:z.array(cited).max(6),unknowns:z.array(z.string().max(500)).max(6),changeTests:z.array(z.string().max(650)).max(3),implications:z.string().max(1200),relatedNodeIds:z.array(z.number().int().positive()).max(8),changeNote:z.string().max(600),nextQuestions:z.array(z.object({question:z.string().min(8).max(180),angle:z.enum(["primary","counterevidence","alternative","comparable"]),reason:z.string().max(500)})).max(2)});
export type ConclusionContent=z.infer<typeof conclusionSchema>;
export type ConclusionView={node_id:number,scope_node_id:number,revision:number,content:ConclusionContent,created_at:string,stale:boolean,source_count:number,history:{revision:number,created_at:string,content:ConclusionContent}[]};
export function validateConclusion(value:unknown,articleIds:Set<number>,nodeIds:Set<number>,independentOrigins:number,readableIds=articleIds){
 const result=conclusionSchema.parse(value);
 validateAttributeSources(result.keyFacts,result.keyFigures,readableIds);
 if([...result.supporting,...result.opposing].some(c=>!articleIds.has(c.articleId))||result.relatedNodeIds.some(id=>!nodeIds.has(id)))throw Error("Conclusion cited evidence outside its research context. Previous conclusion retained.");
 if(!result.supporting.length&&!result.opposing.length&&result.stance!=="insufficient")throw Error("A conclusion needs cited evidence or an explicit insufficient-evidence judgment.");
 if(!result.supporting.length&&!result.opposing.length)result.confidence="low";
 if(independentOrigins<2){if(independentOrigins===0)result.confidence="low";else if(result.confidence==="high")result.confidence="medium";result.unknowns=["Independent corroboration is not yet established; confidence is constrained. Publisher repetition is not confirmation.",...result.unknowns].slice(0,6)}
 return result;
}
export function followupIdentity(body:string,anchor:ArtifactAnchor,mode:ResearchAction,revision=0){return JSON.stringify({body:body.trim(),kind:anchor.kind,id:String(anchor.id),mode,revision:mode==="challenge"?revision:0})}
