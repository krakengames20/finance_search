import test from 'node:test';
import assert from 'node:assert/strict';
import {mapLayout} from '../lib/concept-map.ts';
const base={branch_id:null,depth:1,impact:3,uncertainty:3,no_novelty:0,attention:1,priority:10,summary:'Evidence still incomplete.'};
const graph={nodes:[{...base,id:1,kind:'thesis',label:'A very long question '.repeat(100)},{...base,id:2,kind:'conclusion',label:'Current considered answer'}],edges:[{id:1,from_id:2,to_id:1,relation:'answers',rationale:'Versioned answer'}],evidence:[],followups:[],conclusions:[{node_id:2,scope_node_id:1}],jobs:[],comments:[]};
for(let i=3;i<103;i++)graph.nodes.push({...base,id:i,kind:i%3?'investigation':'concept',branch_id:i<12?2:1,label:'A long research question '.repeat(i%8+1),priority:103-i});
graph.nodes.push({...base,id:103,kind:'source',label:'Source file'});
graph.followups=[{id:1,node_id:102,body:'A new user question'}];graph.edges.push({id:2,from_id:102,to_id:2,relation:'tests',rationale:'Tests the answer'});
test('overview prioritizes the current opinion and user follow-up without fabricating edges',()=>{
 const map=mapLayout(graph);assert.equal(map.points[0].node.id,2);assert.ok(map.points.some(p=>p.node.id===102));assert.ok(!map.points.some(p=>p.node.id===103));assert.ok(map.hidden>0);assert.equal(map.edges.length,2);
 assert.equal(mapLayout(graph,{all:true,sources:true}).points.length,graph.nodes.length);
 // Node hit areas and labels have bounded, non-overlapping geometry even with long questions.
 for(const a of map.points)for(const b of map.points){if(a.node.id===b.node.id)continue;assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y)}
});
test('focus keeps connected nodes and branch contents; selecting a folded node exposes it',()=>{
 const focused=mapLayout(graph,{scope:2});assert.ok(focused.points.some(p=>p.node.id===102));assert.ok(focused.points.some(p=>p.node.id===1));assert.ok(focused.points.some(p=>p.node.id===5));assert.ok(!focused.points.some(p=>p.node.id===50));
 assert.ok(mapLayout(graph,{selected:50}).points.some(p=>p.node.id===50));
 assert.equal(new Set(focused.points.map(p=>p.node.id)).size,focused.points.length);
 assert.ok(focused.edges.every(e=>focused.points.some(p=>p.node.id===e.from_id)&&focused.points.some(p=>p.node.id===e.to_id)));
});
