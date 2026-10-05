import type {Graph,GraphNode} from "@/components/research-workspace";

export type MapRole="opinion"|"concept"|"risk"|"question"|"source"|"root";
export const mapRole=(kind:string):MapRole=>kind==="conclusion"?"opinion":kind==="thesis"?"root":kind==="source"?"source":kind==="risk"?"risk":["investigation","subquestion"].includes(kind)?"question":"concept";
export const roleName:Record<MapRole,string>={opinion:"AI conclusion",concept:"AI working finding",risk:"Risk",question:"Research question",source:"Source material",root:"Workspace question"};
export type MapPoint={node:GraphNode,role:MapRole,x:number,y:number,width:number,height:number,radius:number};
export function mapLayout(graph:Graph,options:{all?:boolean,scope?:number|null,selected?:number|null,sources?:boolean}={}){
 const root=graph.nodes.find(n=>n.kind==="thesis");
 const main=graph.conclusions?.find(c=>c.scope_node_id===root?.id);
 const userIds=new Set(graph.followups.map(f=>f.node_id));
 const neighbors=(id:number)=>new Set(graph.edges.filter(e=>e.from_id===id||e.to_id===id).flatMap(e=>[e.from_id,e.to_id]));
 const scope=options.scope?neighbors(options.scope):null;
 if(scope){scope.add(options.scope!);graph.nodes.filter(n=>n.branch_id===options.scope).forEach(n=>scope.add(n.id))}
 const priority=(n:GraphNode)=>(n.id===main?.node_id?100000:0)+(userIds.has(n.id)?10000:0)+n.priority;
 const ordered=[...graph.nodes].sort((a,b)=>priority(b)-priority(a)||a.id-b.id);
 const lanes=[ordered.filter(n=>["opinion","root"].includes(mapRole(n.kind))),ordered.filter(n=>["concept","risk"].includes(mapRole(n.kind))),ordered.filter(n=>mapRole(n.kind)==="question"),ordered.filter(n=>mapRole(n.kind)==="source")];
 const required=options.selected?neighbors(options.selected):new Set<number>();
 if(options.selected)required.add(options.selected);
 const caps=[5,8,10,8];
 const columns=lanes.map((nodes,lane)=>nodes.filter(n=>(scope?scope.has(n.id):true)&&(lane!==3||options.sources||n.id===options.selected)).filter((n,i)=>options.all||scope||i<caps[lane]||required.has(n.id)));
 const points:MapPoint[]=columns.flatMap((nodes,lane)=>nodes.map((node,index)=>({node,role:mapRole(node.kind),x:32+lane*344,y:62+index*144,width:284,height:120,radius:mapRole(node.kind)==="opinion"?27:mapRole(node.kind)==="root"?17:10+Math.max(0,Math.min(5,node.impact||0))*1.8})));
 const ids=new Set(points.map(n=>n.node.id));
 const edges=graph.edges.filter(e=>ids.has(e.from_id)&&ids.has(e.to_id)&&e.from_id!==e.to_id).filter((e,i,a)=>a.findIndex(x=>x.from_id===e.from_id&&x.to_id===e.to_id&&x.relation===e.relation)===i);
 const maxLane=columns.reduce((max,n,i)=>n.length?i:max,0);
 return {points,edges,width:Math.max(1028,32+maxLane*344+316),height:Math.max(410,...points.map(p=>p.y+p.height+40)),hidden:graph.nodes.filter(n=>n.kind!=="source"&&!ids.has(n.id)).length,sourceCount:lanes[3].length};
}
export function edgePath(a:MapPoint,b:MapPoint){
 if(a.x===b.x){const x=a.x+14,ay=a.y+38,by=b.y+38;return `M ${x} ${ay} C ${x-55} ${ay}, ${x-55} ${by}, ${x} ${by}`}
 const right=a.x<b.x,ax=right?a.x+a.width:a.x,bx=right?b.x:b.x+b.width,ay=a.y+44,by=b.y+44,mid=(ax+bx)/2;
 return `M ${ax} ${ay} C ${mid} ${ay}, ${mid} ${by}, ${bx} ${by}`;
}
export function relationshipLabel(relation:string){return ({"raises-question":"raises question","follows-from":"follows from","synthesizes":"draws on","answers":"answers","challenges":"challenges","tests":"tests","supports":"supports","affects":"affects","causes":"may cause"} as Record<string,string>)[relation]||relation.replaceAll("-"," ")}
