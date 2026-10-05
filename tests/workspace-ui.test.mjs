import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {QuestionFollowups} from '../components/question-followups.tsx';
import {EvidenceMap,GlobalSettings,WorkspaceActivity} from '../components/research-workspace.tsx';
const render=(component,props)=>renderToStaticMarkup(React.createElement(component,props));
const noop=()=>{};
const base={branch_id:null,depth:0,impact:3,uncertainty:4,next_test:'Seek contrary evidence.',no_novelty:0,cooldown_until:null,attention:1,coverage:1,independentOrigins:1,supporting:1,challenging:0,evidenceBreadth:28,priority:12};
const graph={nodes:[{...base,id:1,kind:'thesis',label:'Question A',summary:'Root hypothesis.'},{...base,id:2,kind:'claim',label:'Claim A',summary:'A concise evidence summary.'}],edges:[{id:1,from_id:2,to_id:1,relation:'affects',rationale:'Test'}],evidence:[{node_id:2,article_id:8,title:'A primary source',source:'Publisher A',url:'https://example.com/a',stance:'supports',quote:'Verified excerpt',rationale:'Supports this claim',duplicate_of:null,origin_group:'A',independence:'primary',evidence_basis:'full text'}],comments:[],jobs:[],followups:[]};
test('duplicate response rows render one follow-up card and a single panel',()=>{
 const followup={id:5,node_id:2,body:'Test this angle',status:'planned',explanation:'One research direction',target_node_id:1,created_at:'2026-09-29'};
 const html=render(QuestionFollowups,{questionId:1,followups:Array(100).fill(followup),busy:false,onReload:noop,onRun:noop,onFocus:noop});
 assert.equal((html.match(/class="followup-panel"/g)||[]).length,1);
 assert.equal((html.match(/class="followup-item"/g)||[]).length,1);
 assert.equal((html.match(/Workspace follow-ups/g)||[]).length,1);
});
test('empty workspace never renders another workspace follow-up',()=>{
 const html=render(QuestionFollowups,{questionId:2,followups:[],busy:false,onReload:noop,onRun:noop,onFocus:noop});
 assert.equal((html.match(/class="followup-item"/g)||[]).length,0);
 assert.ok(!html.includes('Test this angle'));
});
test('node click state collapses the map and puts one summary before its articles',()=>{
 const html=render(EvidenceMap,{graph,questionId:1,focusNodeId:2,onSelectNode:noop,onArticle:noop,onReload:noop,onBackToSummary:noop});
 assert.ok(html.includes('is-inspecting'));assert.ok(html.includes('concept-map'));
 assert.equal((html.match(/class="node-summary-box"/g)||[]).length,1);
 assert.ok(html.indexOf('CURRENT SUMMARY')<html.indexOf('A primary source'));
 assert.ok(html.includes('concept-edges'));
});
test('article drill-down retains map context and has a return to summary',()=>{
 const html=render(EvidenceMap,{graph,questionId:1,focusNodeId:2,onSelectNode:noop,onArticle:noop,onReload:noop,onBackToSummary:noop,articleDetail:React.createElement('div',null,'Selected article detail')});
 assert.ok(html.includes('concept-map'));assert.ok(html.includes('Selected article detail'));assert.ok(html.includes('Back to node summary'));
 assert.ok(!html.includes('node-summary-box'));
});
test('expanded map gives every visible node one summary',()=>{
 const html=render(EvidenceMap,{graph,questionId:1,focusNodeId:null,onSelectNode:noop,onArticle:noop,onReload:noop,onBackToSummary:noop});
 assert.ok(html.includes('concept-node-open'));assert.ok(html.includes('Claim A'));assert.ok(!html.includes('node-inspector'));
});
test('conclusions lead the research view, distinguish provenance and expose challenge actions',()=>{
 const content={title:'Considered judgment',answer:'A careful aggregate answer across the evidence.',stance:'mixed',confidence:'medium',reasoningSummary:'Observed data does not settle the alternative explanation.',counterargument:'Strong contrary evidence could still exist.',supporting:[{articleId:8,point:'Documented observation.'}],opposing:[],unknowns:['Demand remains unknown.'],changeTests:['Check the signed contracts.'],implications:'Valuation is not established.',nextQuestions:[],changeNote:'Initial view.'};
 const c={node_id:3,scope_node_id:1,revision:1,source_count:1,stale:true,created_at:'2026-09-29',content,history:[]};
 const g={...graph,evidence:[...graph.evidence,{...graph.evidence[0],node_id:3}],nodes:[...graph.nodes,{...base,id:3,kind:'conclusion',label:content.title,summary:content.answer,branch_id:1}],conclusions:[c],edges:[...graph.edges,{id:2,from_id:3,to_id:1,relation:'answers',rationale:'Aggregate view'}]};
 const props={graph:g,questionId:1,onSelectNode:noop,onArticle:noop,onReload:noop,onBackToSummary:noop,onAction:noop};
 const map=render(EvidenceMap,props);assert.ok(map.indexOf('Considered judgment')<map.indexOf('Claim A'));assert.ok(map.includes('AI conclusion'));assert.ok(map.includes('AI working finding'));assert.ok(map.includes('Source material'));assert.ok(map.includes('Challenge'));assert.ok(map.includes('Follow up'));assert.ok(map.includes('Needs update'));
 const detail=render(EvidenceMap,{...props,focusNodeId:3});assert.ok(detail.includes('Read opinion, reasoning'));assert.ok(detail.includes('Node attributes'));assert.ok(detail.includes('Figures'));assert.ok(detail.includes('A primary source'));
});
