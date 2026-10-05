import {MODEL,modelPricing} from "./research-core";
import {INVESTMENT_ANALYST_SYSTEM} from "./investment-prompts";
export type ThinkingLevel="LOW"|"MEDIUM";
export type WebTools="search"|"read";
// Reservations are conservative allowances, not a provider-enforced query/token ceiling.
export const WEB_ALLOWANCE={queries:6,queryUSD:.014,retrievalTokens:65536};
export function webReservation(mode?:WebTools,at=new Date()){return mode?((mode==="search"?WEB_ALLOWANCE.queries*WEB_ALLOWANCE.queryUSD:0)+WEB_ALLOWANCE.retrievalTokens*modelPricing(at).inputPerMillion/1e6)*1.25:0}
export function geminiRequest(prompt:string,maxOutput:number,thinkingLevel:ThinkingLevel="MEDIUM",web?:WebTools){
 return {systemInstruction:{parts:[{text:INVESTMENT_ANALYST_SYSTEM+(web==="search"?"\nFor this discovery task, use Google Search and URL Context to find evidence. Return a short cited research digest in plain text; this overrides JSON-only output for discovery.":"")}]},contents:[{role:"user",parts:[{text:prompt}]}],...(web?{tools:web==="search"?[{googleSearch:{}},{urlContext:{}}]:[{urlContext:{}}]}:{}),generationConfig:{candidateCount:1,maxOutputTokens:maxOutput,...(web==="search"?{}:{responseMimeType:"application/json"}),thinkingConfig:{thinkingLevel,includeThoughts:false}}};
}
export function geminiEndpoint(project:string){return `https://aiplatform.googleapis.com/v1/projects/${encodeURIComponent(project)}/locations/global/publishers/google/models/${MODEL}:generateContent`;}
export type Grounding={webSearchQueries?:string[],searchEntryPoint?:{renderedContent?:string},groundingChunks?:{web?:{uri?:string,title?:string}}[],groundingSupports?:{segment?:{text?:string,startIndex?:number,endIndex?:number},groundingChunkIndices?:number[]}[]};
export type URLContext={urlMetadata?:{retrievedUrl?:string,urlRetrievalStatus?:string}[]};
export type GeminiResponse={modelVersion?:string,promptFeedback?:{blockReason?:string},usageMetadata?:{promptTokenCount?:number,candidatesTokenCount?:number,thoughtsTokenCount?:number,totalTokenCount?:number,cachedContentTokenCount?:number,toolUsePromptTokenCount?:number},candidates?:{finishReason?:string,content?:{parts?:{text?:string,thought?:boolean}[]},groundingMetadata?:Grounding,urlContextMetadata?:URLContext}[]};
const count=(n:unknown):n is number=>typeof n==="number"&&Number.isFinite(n)&&n>=0;
export function geminiUsage(body:GeminiResponse){
 const u=body.usageMetadata,input=u?.promptTokenCount,toolInput=u?.toolUsePromptTokenCount??0;
 const knownOutput=count(u?.candidatesTokenCount)||count(u?.totalTokenCount);
 const output=u?Math.max((u.candidatesTokenCount??0)+(u.thoughtsTokenCount??0),(u.totalTokenCount??0)-(input??0)-toolInput):undefined;
 const measured=count(input)&&count(output)&&knownOutput&&[u?.promptTokenCount,u?.candidatesTokenCount,u?.thoughtsTokenCount,u?.totalTokenCount,u?.cachedContentTokenCount,toolInput].every(v=>v===undefined||count(v));
 const reported=u?.cachedContentTokenCount??0;
 return {input,output,toolInput,measured,cached:count(reported)?Math.min(count(input)?input:0,reported):0};
}
export function geminiText(body:GeminiResponse){
 if(!body.modelVersion||!/^gemini-3\.8-flash(?:-\d[\w.-]*)?$/.test(body.modelVersion))throw Error("Vertex returned an unverified model version. No graph changes were applied.");
 if(body.promptFeedback?.blockReason)throw Error("Gemini could not evaluate this input. No graph changes were applied.");
 const candidate=body.candidates?.[0];if(candidate?.finishReason!=="STOP")throw Error("Gemini response was incomplete or blocked. Nothing from it was added to the graph.");
 return candidate.content?.parts?.filter(p=>!p.thought).map(p=>p.text||"").join("")||"";
}
export function geminiJSON(body:GeminiResponse){return JSON.parse(geminiText(body).replace(/^```(?:json)?\s*|\s*```$/g,""))}
export function groundingSources(g:Grounding|undefined){
 // URLs only from provider citation metadata, never model-generated links.
 return (g?.groundingChunks||[]).flatMap((c,index)=>{const url=c.web?.uri;if(!url)return [];try{if(new URL(url).protocol!=="https:")return []}catch{return []}
 const summary=(g?.groundingSupports||[]).filter(s=>s.groundingChunkIndices?.includes(index)).map(s=>s.segment?.text||"").join(" ").slice(0,1700);
 return [{url,title:c.web?.title||new URL(url).hostname,summary}];}).filter((s,i,a)=>a.findIndex(x=>x.url===s.url)===i);
}
