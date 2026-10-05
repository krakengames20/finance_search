import {z} from "zod";
import {json} from "@/lib/radar";
import {questionError} from "@/lib/questions";
import {saveFollowup} from "@/lib/question-followups";
import {anchorSchema} from "@/lib/research-model";
export async function POST(req:Request){try{
 const {questionId,body,anchor,mode}=z.object({questionId:z.number().int().positive(),body:z.string(),anchor:anchorSchema.optional(),mode:z.enum(["followup","challenge"]).default("followup")}).parse(await req.json());
 if(!Number.isInteger(questionId)||questionId<1)return json({error:"Choose a question."},400);
 const error=questionError(body);if(error)return json({error},400);
 if(!["followup","challenge"].includes(mode))return json({error:"Unknown research action."},400);
 return json(await saveFollowup(questionId,body,anchor?anchorSchema.parse(anchor):undefined,mode),201);
}catch(e){return json({error:e instanceof Error?e.message:"Could not save follow-up"},400)}}
