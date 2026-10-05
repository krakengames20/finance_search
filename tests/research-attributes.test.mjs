import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {publicationDate,publicationMetadata} from '../lib/article-publication.ts';
import {attributesForNode,readAttributes,validateAttributeSources} from '../lib/research-attributes.ts';
import {PublicationTime} from '../components/publication-time.tsx';
import {NodeFacts,NodeFigures} from '../components/node-attributes.tsx';
const render=(C,p)=>renderToStaticMarkup(React.createElement(C,p));

test('original publication date preserves precision and does not adopt event or modified dates',()=>{
 assert.equal(publicationDate('2026-09-29'),'2026-09-29');
 assert.equal(publicationDate('2026-09-29T23:35:00-07:00'),'2026-09-29T23:35:00-07:00');
 for(const value of ['2026-02-30','2026-09-29T12:00:00','yesterday',null,'2026-13-01'])assert.equal(publicationDate(value),null);
 const html='<meta property="article:modified_time" content="2026-09-29T08:00:00Z"><script type="application/ld+json">{"@graph":[{"@type":"Event","datePublished":"2020-01-01"},{"@type":"NewsArticle","datePublished":"2026-09-20","dateModified":"2026-09-29"}]}</script>';
 assert.equal(publicationMetadata(html).date,'2026-09-20');
 assert.equal(publicationMetadata('<meta content="2026-09-21T11:45:00+05:30" property="article:published_time">').date,'2026-09-21T11:45:00+05:30');
 assert.equal(publicationMetadata('<meta property="article:modified_time" content="2026-09-29">'),null);
 const day=render(PublicationTime,{value:'2026-09-29'});assert.ok(day.includes('Published 2026-09-29'));assert.ok(day.includes('time not stated'));assert.ok(!day.includes('ago'));assert.ok(!day.includes('00:00'));
 const exact=render(PublicationTime,{value:'2026-09-29T23:35:00-07:00',note:'Publisher metadata'});assert.ok(exact.includes('2026-09-29T23:35:00-07:00'));assert.ok(exact.includes('Published 2026-09-29'));assert.ok(exact.includes('Publisher metadata'));
 assert.ok(render(PublicationTime,{}).includes('Publication date unknown'));
});

test('navigable facts and figures retain citations, qualifications and dates while legacy prose stays untagged',()=>{
 const attributes={summary:'Source summary.',opinion:'Demand is still unproven.',keyFacts:[{text:'The company announced capacity.',articleId:8,kind:'attributed_claim'}],keyFigures:[{metric:'Planned capacity',value:'about 40',unit:'MW',period:'2027',context:'Proposed, not operational.',articleId:8,kind:'source_estimate'}]};
 const graph={nodes:[{id:2,summary:'A legacy summary mentions 40 MW.'}],evidence:[{node_id:2,article_id:8,attributes,title:'Original filing',source:'Publisher',published_at:'2026-09-20'}],conclusions:[]};
 const props={graph,nodeId:2,onArticle:()=>{}};
 const facts=render(NodeFacts,props),figures=render(NodeFigures,props);
 for(const html of [facts,figures]){assert.ok(html.includes('Original filing'));assert.ok(html.includes('Published 2026-09-20'))}
 assert.ok(facts.includes('Attributed claim'));for(const text of ['about 40','MW','2027','Proposed, not operational.','Source estimate'])assert.ok(figures.includes(text));
 assert.throws(()=>validateAttributeSources([],attributes.keyFigures,new Set([9])),/outside/);
 assert.equal(readAttributes({...attributes,keyFigures:[{metric:'No citation'}]}),null);
 const legacy=attributesForNode({...graph,evidence:graph.evidence.map(e=>({...e,attributes:'{}'}))},2);
 assert.deepEqual(legacy.facts,[]);assert.deepEqual(legacy.figures,[]);assert.deepEqual(legacy.opinions,[]);assert.equal(legacy.structured,false);
});
