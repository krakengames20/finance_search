import {MODEL} from "@/lib/research-core";
import {json} from "@/lib/radar";
import {callModel} from "@/lib/research-budget";
export async function POST(){try{
 const result=await callModel('Connection test. Return JSON {"ok":true}.',{questionId:0,purpose:"intake",maxOutput:1024,thinkingLevel:"LOW"});
 return json({ok:true,model:MODEL,modelVersion:result.modelVersion,result:result.value,estimatedCost:result.cost,usage:result.usage});
}catch(e){return json({ok:false,error:e instanceof Error?e.message:"Connection failed"},503)}}
