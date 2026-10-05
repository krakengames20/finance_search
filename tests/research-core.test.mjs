import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalUrl,fingerprint,hamming,hash,budgetDay,reservation,researchPriority,evidenceStrength,inferenceCost,modelPricing} from '../lib/research-core.ts';
test('canonical URLs discard tracking but preserve content identity',()=>{
 assert.equal(canonicalUrl('https://example.com/story?id=2&utm_source=rss#text'),'https://example.com/story?id=2');
 assert.notEqual(canonicalUrl('https://example.com/story?id=2'),canonicalUrl('https://example.com/story?id=3'));
});
test('body fingerprint catches copied text but does not equate unrelated reporting',async()=>{
 const story='Microsoft delayed construction of a data center due to a shortage of electrical transformers. '.repeat(30);
 assert.equal(await hash(story),await hash(story.toUpperCase()));
 assert.ok(hamming(fingerprint(story),fingerprint(story+' Updated Monday.'))<=4);
 assert.ok(hamming(fingerprint(story),fingerprint('New enterprise software profits exceeded forecasts as subscribers grew. '.repeat(30)))>4);
});
test('budget day resets at Shanghai midnight',()=>{
 assert.equal(budgetDay(new Date('2026-09-29T15:59:59Z')),'2026-09-29');
 assert.equal(budgetDay(new Date('2026-09-29T16:00:00Z')),'2026-09-30');
});
const PRICING=modelPricing();
test('preflight reserves input bytes, full output, and a safety margin',()=>{
 assert.ok(reservation('A'.repeat(10000),4608)>(10000*PRICING.inputPerMillion+4608*PRICING.outputPerMillion)/1e6);
 assert.ok(reservation('你好'.repeat(100),4608)>reservation('hi'.repeat(100),4608));
});
test('independent evidence has diminishing returns; unproductive repetition reduces priority',()=>{
 assert.equal(evidenceStrength(0),0);
 assert.ok(evidenceStrength(2)-evidenceStrength(1)>evidenceStrength(10)-evidenceStrength(9));
 assert.ok(researchPriority(5,5,1,2)<researchPriority(5,5,1,0));
});

test('cache discounts reduce input cost only and cannot exceed input usage',()=>{
 assert.ok(Math.abs(inferenceCost(10000,1000,5000,new Date('2026-09-29'))-.007875)<1e-10);
 assert.equal(inferenceCost(10000,1000,50000),inferenceCost(10000,1000,10000));
 assert.equal(inferenceCost(10000,1000,-100),inferenceCost(10000,1000,0));
});

test('published 2027 price change updates both reservation and settlement',()=>{
 const before=new Date('2026-12-31T23:59:59Z'),after=new Date('2027-01-01T00:00:00Z');
 assert.equal(modelPricing(before).inputPerMillion,.75);assert.equal(modelPricing(after).inputPerMillion,1.5);
 assert.equal(inferenceCost(10000,1000,5000,after),2*inferenceCost(10000,1000,5000,before));
 assert.ok(reservation('test',8192,after)>reservation('test',8192,before));
});
