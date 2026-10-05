import {db,json,now,seed} from "@/lib/radar";
import {questionError} from "@/lib/questions";
export async function POST(request:Request){try{
 const {title}=await request.json() as {title?:unknown};const error=questionError(title);if(error)return json({error},400);
 await seed();const fullQuestion=(title as string).trim();const d=db();
 const q=await d.prepare("INSERT INTO questions (title,created_at) VALUES (?,?) RETURNING id").bind(fullQuestion,now()).first<{id:number}>();
 return json({id:q!.id},201);
 }catch(e){return json({error:e instanceof Error?e.message:"Unable to create question"},500)}}
