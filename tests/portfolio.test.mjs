import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseResume, renderResume } from '../src/lib/resume-parser.js';
import { answerQuestion } from '../src/lib/chat-fallback.js';
import handler from '../api/chat.js';
import { fetchGitHubStats } from '../src/lib/github-stats.js';

const read = path => readFile(new URL('../' + path.replace(/^\.\//, ''), import.meta.url), 'utf8');
const resume = parseResume(await read('./resume.md'));
const printed = renderResume(resume);
assert.match(printed, /Risk GenAI &amp; Natural-Language Data Access/);
assert.doesNotMatch(printed, /Senior Member, Tech|Tech Associate|Jan 2023/);
assert.match(answerQuestion('Tell me about GenAI', resume).answer, /FAISS/);
assert.match(answerQuestion('What is your tech stack?', resume).answer, /Python/);
assert.equal(answerQuestion('What is the weather?', resume), null);
assert.match(answerQuestion('hello!', resume).answer, /Hi!/);
assert.match(answerQuestion('Do you know Python?', resume).answer, /Python/);
assert.match(answerQuestion('Why should we hire you?', resume).answer, /FAISS/);
assert.match(answerQuestion('Why should we hire you?', resume).answer, /50\+ active daily engineers/);
assert.equal(answerQuestion('How can I contact you to hire you?', resume).title, 'Contact');
assert.match(answerQuestion('Tell me about session replay', resume).answer, /replay/i);
const html = await read('./index.html');
assert.match(html, /id="theme-toggle"/);
assert.match(html, /id="chat-form"/);
assert.match(html, /config\.js/);
assert.doesNotMatch(await read('./src/lib/chat-fallback.js'), /generativelanguage|atob\(/);
function response(){return {headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(v){this.body=v;return this},end(){return this}}}
let res=response(); await handler({method:'POST',headers:{origin:'https://untrusted.example'},body:{question:'hello'}},res); assert.equal(res.code,403);
res=response(); await handler({method:'GET',headers:{origin:'https://akshanshkmr.github.io'}},res); assert.equal(res.code,405);
const saved = [process.env.GEMINI_API_KEY,process.env.UPSTASH_REDIS_REST_URL,process.env.UPSTASH_REDIS_REST_TOKEN];
delete process.env.GEMINI_API_KEY; delete process.env.UPSTASH_REDIS_REST_URL; delete process.env.UPSTASH_REDIS_REST_TOKEN;
res=response(); await handler({method:'POST',headers:{origin:'https://akshanshkmr.github.io'},body:{question:'hello'}},res); assert.equal(res.code,503);
['GEMINI_API_KEY','UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN'].forEach((key,i)=>{if(saved[i]!==undefined)process.env[key]=saved[i]});
// Exercise the Vercel Marketplace variable names and the full success path without live credentials.
const oldFetch=globalThis.fetch;
const oldEnv={...process.env};
process.env.GEMINI_API_KEY='test-key';
process.env.KV_REST_API_URL='https://redis.example';
process.env.KV_REST_API_TOKEN='test-token';
delete process.env.UPSTASH_REDIS_REST_URL; delete process.env.UPSTASH_REDIS_REST_TOKEN;
let calls=0;
let modelRequest;
globalThis.fetch=async (url, options)=>{
  calls++;
  if(String(url)==='https://redis.example')return {ok:true,json:async()=>({result:1})};
  modelRequest = JSON.parse(options.body);
  return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'A grounded answer.'}]}}]})};
};
res=response(); await handler({method:'POST',headers:{origin:'https://akshanshkmr.github.io'},body:{question:'Tell me about GenAI'}},res);
assert.equal(res.code,200); assert.equal(res.body.answer,'A grounded answer.'); assert.equal(calls,2);
assert.match(modelRequest.systemInstruction.parts[0].text, /strongest relevant case/);
assert.match(modelRequest.systemInstruction.parts[0].text, /never invent/i);
assert.doesNotMatch(await read('./assets/styles/resume-print.css'), /height:\s*297mm|overflow:\s*hidden/);
assert.match(await read('./src/app.js'), /Impact in numbers/);
globalThis.fetch=oldFetch;
for(const key of ['GEMINI_API_KEY','KV_REST_API_URL','KV_REST_API_TOKEN','UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN']){
  if(oldEnv[key]===undefined)delete process.env[key];else process.env[key]=oldEnv[key];
}
const githubFetch = async url => ({ok:true,json:async()=>url.includes('/repos?')?[{stargazers_count:3},{stargazers_count:5}]:{public_repos:2,followers:7}});
assert.deepEqual(await fetchGitHubStats('example-user',githubFetch),{repositories:2,stars:8,followers:7});
await assert.rejects(fetchGitHubStats('bad/name',githubFetch));
await assert.rejects(fetchGitHubStats('example-user',async()=>({ok:false})));
console.log('Portfolio checks passed.');
