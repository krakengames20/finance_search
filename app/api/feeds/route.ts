import {json} from "@/lib/radar";
export async function POST(){return json({error:"RSS discovery has been retired. Use Run research for native Google Search, or Save article for a URL."},410)}
export async function DELETE(){return json({error:"RSS discovery has been retired; previous feed records are archived."},410)}
