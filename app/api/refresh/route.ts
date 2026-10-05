import {json} from "@/lib/radar";
import {runResearch} from "@/lib/research-runner";
import {z} from "zod";
export const refreshQuestion=runResearch;
const inputSchema=z.object({requestId:z.string().uuid().optional(),questionId:z.number().int().positive().optional(),articleId:z.number().int().positive().optional(),followupId:z.number().int().positive().optional(),action:z.enum(["research","synthesize"]).default("research")});
export async function POST(request:Request){try{const parsed=inputSchema.safeParse(await request.json().catch(()=>({})));if(!parsed.success)return json({error:"Invalid research request"},400);const input=parsed.data;return json(await runResearch(input.questionId,input.articleId,input.followupId,input.action==="synthesize",input.requestId))}catch(e){return json({error:e instanceof Error?e.message:"Research failed"},409)}}
