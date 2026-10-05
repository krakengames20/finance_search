import test from 'node:test';
import assert from 'node:assert/strict';
import {validateConclusion,followupIdentity,artifactLayer} from '../lib/research-model.ts';
const content={summary:'The evidence leaves the investment thesis unresolved.',keyFacts:[],keyFigures:[],title:'A provisional view',answer:'Evidence is not sufficient to establish the hypothesis.',stance:'mixed',confidence:'high',reasoningSummary:'Separate the facts from the financial inference.',counterargument:'Alternative causes remain plausible.',supporting:[{articleId:8,point:'A reported event.'}],opposing:[],unknowns:[],changeTests:['IF the primary filing confirms demand, revisit this view.'],implications:'Valuation data is absent.',relatedNodeIds:[2],changeNote:'Initial assessment.',nextQuestions:[]};
test('opinions reject article or finding citations outside the supplied workspace context',()=>{
 assert.throws(()=>validateConclusion({...content,supporting:[{articleId:999,point:'Foreign source'}]},new Set([8]),new Set([2]),3),/outside/);
 assert.throws(()=>validateConclusion({...content,relatedNodeIds:[99]},new Set([8]),new Set([2]),3),/outside/);
});
test('repetition cannot produce high confidence and no evidence requires an insufficient judgment',()=>{
 assert.equal(validateConclusion(content,new Set([8]),new Set([2]),1).confidence,'medium');
 assert.throws(()=>validateConclusion({...content,supporting:[]},new Set(),new Set([2]),0),/cited evidence/);
 assert.equal(validateConclusion({...content,stance:'insufficient',supporting:[]},new Set(),new Set([2]),0).confidence,'low');
});
test('follow-up identity preserves its anchor and challenges version-specific opinions',()=>{
 const a={kind:'node',id:8};assert.equal(followupIdentity(' Test this ',a,'followup'),followupIdentity('Test this',a,'followup'));
 assert.notEqual(followupIdentity('Test this',a,'followup'),followupIdentity('Test this',{kind:'article',id:8},'followup'));
 assert.notEqual(followupIdentity('Test this',a,'challenge',1),followupIdentity('Test this',a,'challenge',2));
});
test('source, judgment, investigation and working research have different provenance layers',()=>{
 assert.equal(artifactLayer('source'),'source');assert.equal(artifactLayer('conclusion'),'conclusion');assert.equal(artifactLayer('risk'),'finding');assert.equal(artifactLayer('investigation'),'question');
});
