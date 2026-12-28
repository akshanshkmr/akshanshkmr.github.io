import { parseResume, renderResume } from './lib/resume-parser.js?v=20261228k';
import { answerQuestion } from './lib/chat-fallback.js?v=20261228k';
import { fetchGitHubStats } from './lib/github-stats.js?v=20261228k';
import { renderMarkdown } from './lib/markdown.js?v=20261228m';

const content = document.querySelector('#content');
const input = document.querySelector('#chat-input');
const form = document.querySelector('#chat-form');
const breadcrumb = document.querySelector('#breadcrumb');
const themeToggle = document.querySelector('#theme-toggle');
const profileToggle = document.querySelector('#profile-toggle');
const profilePanel = document.querySelector('#profile-panel');
const avatar = document.querySelector('.profile-toggle .avatar');
if (window.LINKEDIN_PHOTO_URL && avatar) {
  const photo = document.createElement('img');
  photo.alt = '';
  photo.referrerPolicy = 'no-referrer';
  photo.addEventListener('error', () => photo.remove());
  photo.src = window.LINKEDIN_PHOTO_URL;
  avatar.appendChild(photo);
}

function setProfileOpen(open, restoreFocus = false){
  profilePanel.hidden = !open;
  profileToggle.setAttribute('aria-expanded', String(open));
  profileToggle.setAttribute('aria-label', open ? 'Close profile menu' : 'Open profile menu');
  if (restoreFocus) profileToggle.focus();
}
profileToggle.addEventListener('click', () => setProfileOpen(profilePanel.hidden));
document.addEventListener('click', event => {
  if (!profilePanel.hidden && !event.target.closest('.profile-menu')) setProfileOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !profilePanel.hidden) setProfileOpen(false, true);
});
async function loadVisitCount(){
  const target = document.querySelector('#visitor-count');
  try {
    const response = await fetch('https://akshanshkmr.goatcounter.com/counter/TOTAL.json', {cache:'no-store'});
    if (!response.ok) throw new Error('Count unavailable');
    const data = await response.json();
    if (data.count == null || !/^[\d,]+$/.test(String(data.count))) throw new Error('Invalid count');
    target.textContent = String(data.count);
  } catch { target.textContent = 'Unavailable'; }
}
loadVisitCount();
let resume;
let thread = [];
let busy = false;
const API_URL = window.PORTFOLIO_CHAT_API || '';
document.querySelector('#chat-note').textContent = API_URL ? 'Questions are sent to Gemini. Answers may be inaccurate.' : 'Explore verified resume topics. This is not a live AI chat.';
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean = (value) => String(value ?? '').replace(/\*\*/g, '');
const projects = [
  {id:'genai', icon:'✧', title:'Risk GenAI', match:/GenAI/i, desc:'Making risk knowledge and data easier to access with natural language.', tags:'Applied AI · RAG · Semantic search', metric:'45%', outcome:'lower hallucination rates', focus:'Hierarchical routing across a 100k+ line codebase'},
  {id:'replay', icon:'▷', title:'Session Replay', match:/Session Replay/i, desc:'A hackathon-winning debugging platform adopted by engineers.', tags:'Developer tools · Telemetry · Test generation', metric:'50+', outcome:'daily engineers', focus:'First place in the 2024 firm-wide hackathon'},
  {id:'risk', icon:'▥', title:'Risk Engineering', match:/Attribution/i, desc:'Reliable validation and root-cause workflows for portfolio risk.', tags:'Performance attribution · Automation · Analytics', metric:'50%', outcome:'less manual debugging', focus:'Root-cause isolation for portfolio risk workflows'},
  {id:'platform', icon:'▦', title:'Workflow & Metrics', match:/Workflow/i, desc:'Engineering visibility and orchestration across 15+ teams.', tags:'Developer platforms · Observability', metric:'15+', outcome:'engineering teams', focus:'Shared operational and developer metrics'},
  {id:'servers', icon:'◫', title:'Server Performance', match:/Server Performance/i, desc:'Resource monitoring and anomaly detection across server fleets.', tags:'Infrastructure · Monitoring · Optimization', metric:'18%', outcome:'lower cloud infrastructure spend', focus:'Monitoring across thousands of servers'}
];
const projectVisuals = {
  genai:{title:'From questions to knowledge', intro:'Natural-language access to risk data and engineering knowledge.', nodes:[['Ask','Natural-language questions'],['Route','Relevant modular namespaces'],['Retrieve','FAISS and semantic search'],['Answer','LLM-supported discovery']]},
  replay:{title:'A clearer path to a fix', intro:'Session context gives engineers a reproducible view of issues.', nodes:[['Capture','User journey and telemetry'],['Replay','Video-like session playback'],['Understand','Logs and session summaries'],['Test','Cypress test generation']]},
  risk:{title:'From portfolio to position', intro:'Validation and root-cause isolation across portfolio-risk workflows.', nodes:[['Measure','PnL and risk exposures'],['Validate','Limits, schemas and anomalies'],['Investigate','Portfolio-level aggregation'],['Trace','Raw position mutations']]},
  platform:{title:'One view across teams', intro:'A shared home for operational and engineering visibility.', nodes:[['Quality','QA telemetry'],['Health','Frontend and backend metrics'],['Workflows','Task orchestration'],['Visibility','Used across 15+ teams']]},
  servers:{title:'Finding capacity in the fleet', intro:'Resource monitoring across bare-metal and cloud servers.', nodes:[['Observe','CPU, memory and threads'],['Detect','Anomalies and idle resources'],['Reclaim','30+ enterprise CPUs'],['Optimize','Infrastructure spend']]}
};
function projectInfographic(p){
  const visual=projectVisuals[p.id];
  if(!visual)return '';
  return `<section class="project-visual" aria-labelledby="project-visual-title"><div class="project-visual-heading"><div><h2 id="project-visual-title">${escape(visual.title)}</h2><p>${escape(visual.intro)}</p></div></div><ol class="project-visual-steps">${visual.nodes.map(([label,description])=>`<li><span class="project-visual-dot" aria-hidden="true"></span><strong>${escape(label)}</strong><span>${escape(description)}</span></li>`).join('')}</ol></section>`;
}
function projectData(p){return resume.experience.flatMap(j=>j.projects).find(item=>p.match.test(item.title));}
function rows(items){return `<div class="work-list">${items.map(p=>`<a class="work-row" href="#project/${p.id}"><span class="work-icon" aria-hidden="true">${p.icon}</span><span><span class="work-title">${p.title}</span><span class="work-desc">${p.desc}</span></span><span class="work-result"><strong>${p.metric}</strong><span>${p.outcome}</span></span><span class="work-arrow" aria-hidden="true">↗</span></a>`).join('')}</div>`;}
function prompts(){return `<div class="prompts"><div><h2>Explore the details</h2><p>${API_URL?'Choose a question to ask about my work.':'Choose a question to find an answer in my resume.'}</p></div><div class="prompt-list"><button class="prompt-chip" data-ask="Tell me about your GenAI work">How have you used GenAI?</button><button class="prompt-chip" data-ask="Tell me about your session replay platform">What did you build at the hackathon?</button><button class="prompt-chip" data-ask="What is your tech stack?">What’s your tech stack?</button></div></div>`;}
function impactChart(){return `<section class="impact-section" aria-labelledby="impact-title"><div class="section-heading"><div><h2 id="impact-title">Impact in numbers</h2><p>Selected improvements reported across different projects.</p></div></div><div class="impact-chart"><a href="#project/genai" class="impact-row"><span>Hallucination rate <small>Risk GenAI</small></span><span class="impact-track" aria-hidden="true"><span style="width:45%"></span></span><strong>45% lower</strong></a><a href="#project/risk" class="impact-row"><span>Manual debugging <small>Risk engineering</small></span><span class="impact-track" aria-hidden="true"><span style="width:50%"></span></span><strong>50% less</strong></a><a href="#project/servers" class="impact-row"><span>Infrastructure spend <small>Server performance</small></span><span class="impact-track" aria-hidden="true"><span style="width:18%"></span></span><strong>18% lower</strong></a></div><p class="impact-caption">Each bar shows the reported reduction for that project, on a 0–100% scale.</p></section>`;}
function careerTimeline(){
  const items = resume.experience.map((job, index) => `<li class="career-event${index===0?' current':''}"><span class="career-marker" aria-hidden="true"></span><div><span class="career-date">${escape(job.date)}</span><h3>${escape(job.role)}</h3><p>${escape(job.company)}</p></div></li>`).join('');
  return `<section class="career-section" aria-labelledby="career-title"><div class="career-heading"><h2 id="career-title">Career journey</h2><p>Roles over time</p></div><ol class="career-timeline">${items}</ol></section>`;
}

function achievementIcon(text){
  const path=/hackathon|1st place/i.test(text)?'<path d="M8 4h8v4a4 4 0 0 1-8 0V4Zm0 2H5v1a4 4 0 0 0 3 4m8-5h3v1a4 4 0 0 1-3 4M12 12v5m-3 3h6m-7 0h8"/>':/bug|security/i.test(text)?'<path d="M12 3 5 6v5c0 4 3 7 7 9 4-2 7-5 7-9V6l-7-3Zm-3 8 2 2 4-4"/>':'<path d="m9 7-5 5 5 5m6-10 5 5-5 5m-2-12-2 14"/>';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}
function achievementsList(){return `<ul class="achievement-list">${resume.achievements.map(a=>`<li><span class="achievement-icon">${achievementIcon(a.text)}</span><span class="achievement-copy">${escape(clean(a.text))}</span>${a.year?`<span class="achievement-year">${escape(a.year)}</span>`:''}</li>`).join('')}</ul>`;}

function overview(){return `<div class="page"><section class="hero"><div><p class="eyebrow">Akshansh Kumar / Lead, Tech</p><h1>Building systems for high-stakes decisions.</h1><p class="hero-copy">I build reliable software and applied AI for risk teams at D. E. Shaw, from natural-language access to knowledge and data to the systems behind portfolio decisions.</p><div class="actions"><a href="#projects" class="button primary">Explore selected work <span aria-hidden="true">↗</span></a><a href="#resume" class="button">View resume</a></div></div><aside class="hero-aside"><span class="hero-aside-label">A little context</span><strong>Engineering for the moments that matter.</strong><p>From portfolio risk to the tools engineers use every day.</p><span class="hero-aside-foot">Based in Gurugram, India</span></aside></section><section><div class="section-heading"><div><h2>Selected work</h2><p>Real problems, measurable outcomes.</p></div><a href="#projects">All projects <span aria-hidden="true">↗</span></a></div>${rows(projects.slice(0,3))}</section>${impactChart()}<section class="referral-callout"><div><span>OPPORTUNITIES AT D. E. SHAW</span><h2>Looking for a referral?</h2><p>Share a role and your background for consideration.</p></div><a class="button" href="#referral">Request a referral ↗</a></section>${prompts()}</div>`;}
function detail(title, intro, body){return `<div class="page"><header class="detail-head"><p class="eyebrow">Akshansh Kumar / ${escape(title)}</p><h1>${escape(title)}</h1>${intro?`<p class="page-intro">${escape(intro)}</p>`:''}</header>${body}</div>`;}
function makeView(view){
 if(view==='overview')return overview();
 if(view==='projects')return detail('Selected work','A closer look at the systems, tools, and applied AI I’ve built.',rows(projects));
 if(view.startsWith('project/')){let p=projects.find(x=>x.id===view.split('/')[1]);if(!p)return overview();let data=projectData(p);return detail(p.title,p.desc,`<div class="project-summary"><div><span>Outcome</span><strong>${escape(p.metric)}</strong><p>${escape(p.outcome)}</p></div><div><span>Focus</span><strong>${escape(p.focus)}</strong><p>${escape(p.tags)}</p></div></div>${projectInfographic(p)}<div class="detail-card"><h2>What I built</h2><p>${escape(clean(data?.desc || ''))}</p></div><div class="actions"><button class="button" data-ask="${escape(`Tell me about ${p.title}`)}">Ask about this work ↗</button><a class="button" href="#projects">All work</a></div>`);}
 if(view==='experience')return detail('Experience','Engineering reliable systems and AI tools in high-stakes environments.',`<div class="experience-layout"><aside class="experience-rail">${careerTimeline()}</aside><div class="experience-main"><div class="detail-card experience-current"><p class="meta">December 2026 – present · Gurugram, India</p><h2>Lead, Tech · D. E. Shaw</h2><p>${escape(resume.summary)}</p></div><div class="section-heading"><div><h2>Work in focus</h2><p>A closer look at the systems behind the outcomes.</p></div></div>${projects.map(p=>{let d=projectData(p);return `<div class="detail-card"><p class="meta">${escape(p.tags)}</p><h2>${escape(p.title)}</h2><p>${escape(clean(d?.desc || ''))}</p></div>`}).join('')}</div></div>`);
 if(view==='resume')return detail('Resume','Experience, skills, education, and achievements.',`<div class="actions"><button class="button primary" id="print-resume">Print or save as PDF ↗</button><a class="button" href="./resume.md" download>Download text</a></div><div class="resume-overview"><div class="resume-overview-text"><span>Professional profile</span><h2>${escape(resume.meta.name)}</h2><p>${escape(resume.meta.title)} at D. E. Shaw</p></div><div class="resume-overview-stats"><a href="#project/genai"><strong>45%</strong><span>lower hallucination rates</span></a><a href="#project/replay"><strong>50+</strong><span>daily engineers</span></a><a href="#project/risk"><strong>50%</strong><span>less manual debugging</span></a></div></div><div class="detail-card"><h2>Summary</h2><p>${escape(resume.summary)}</p></div><section class="resume-visual-section"><h2>Skills</h2><p class="resume-section-subtitle">Tools and technologies I work with.</p><div class="skill-visual-grid">${resume.skills.map(r=>`<div class="skill-visual-group"><h3>${escape(r[0])}</h3><ul>${r.slice(1).join(', ').split(',').map(item=>`<li>${escape(item.trim())}</li>`).join('')}</ul></div>`).join('')}</div></section><section class="resume-visual-section"><h2>Education</h2><div class="education-visual-list">${resume.education.map(r=>`<article class="education-visual"><span class="education-symbol" aria-hidden="true">▧</span><div><h3>${escape(r[0])}</h3><p>${escape(r[1] || '')}</p>${r[3]?`<small>${escape(r[3])}</small>`:''}</div><span class="education-date">${escape(r[2] || '')}</span></article>`).join('')}</div></section><div class="detail-card"><h2>Achievements</h2>${achievementsList()}</div><div class="actions"><a href="#experience" class="button">Explore experience ↗</a></div>`);
 if(view==='referral')return detail('Request a referral','Interested in a role at D. E. Shaw? Share the details below and I’ll take a look.',`<div class="referral-layout"><section class="referral-card"><span class="referral-step">REFERRAL REQUEST</span><h2>Tell me about the opportunity.</h2><p>Find an open role that matches your experience, then share your background through the form.</p><a class="button primary" href="https://docs.google.com/forms/d/e/1FAIpQLSeTX51ZuzSxivLu5sPOUjRevNmBAi-zu18nVQNgh6uEPAHxKg/viewform?usp=publish-editor" target="_blank" rel="noopener noreferrer">Open referral form ↗</a><p class="referral-note">Opens in Google Forms. You’ll need to sign in to Google to upload your documents.</p></section><aside class="referral-aside"><h2>Before you start</h2><ol><li><strong>Find a role</strong><span>Include the link to an open D. E. Shaw position.</span></li><li><strong>Prepare your documents</strong><span>Have your resume (PDF) and cover letter ready.</span></li><li><strong>Share your preferences</strong><span>Rank Hyderabad, Bengaluru and Gurugram, and explain your fit in 2–3 lines.</span></li></ol><a href="https://www.deshawindia.com/careers" target="_blank" rel="noopener noreferrer">Browse D. E. Shaw India careers ↗</a></aside></div><p class="referral-disclosure">Your responses and documents are collected by Google Forms and shared with Akshansh for review. Submitting a request does not guarantee a referral or a response.</p>`);
 if(view==='contact')return detail('Let’s connect','Have a role, a project, or an interesting engineering problem in mind? I’d be glad to hear from you.',`<div class="contact-grid"><a class="contact-item" href="mailto:${escape(resume.meta.email)}"><span>Email</span><strong>${escape(resume.meta.email)}</strong><small>Start a conversation ↗</small></a><a class="contact-item" href="https://${escape(resume.meta.linkedin)}" target="_blank" rel="noopener noreferrer"><span>LinkedIn</span><strong>Connect professionally</strong><small>View profile ↗</small></a><a class="contact-item" href="https://${escape(resume.meta.github)}" target="_blank" rel="noopener noreferrer"><span>GitHub</span><strong>Explore my code</strong><small>View repositories ↗</small></a></div><section class="github-stats" aria-labelledby="github-stats-title"><div class="github-stats-heading"><div><h2 id="github-stats-title">GitHub at a glance</h2><p>Public profile and repository counts from GitHub.</p></div><a href="https://${escape(resume.meta.github)}" target="_blank" rel="noopener noreferrer">View profile ↗</a></div><div id="github-stats-content" aria-live="polite"><p class="github-stats-status">Loading GitHub stats…</p></div></section>`);
 if(view==='chat')return `<div class="chat-thread"><div class="chat-welcome"><p class="eyebrow">Portfolio assistant</p><h1>Let’s talk about the work.</h1><p>Choose a topic or ask about my experience, technical skills, or projects. ${API_URL?'Answers use my resume as context.':'Answers are selected from my resume.'}</p>${thread.length?'':prompts()}</div><div class="chat-messages" aria-live="polite">${thread.map(m=>`<div class="message ${m.role}"><span class="message-icon" aria-hidden="true">${m.role==='user'?'You':'✧'}</span><div class="message-body">${m.role==='assistant'?`<div class="message-markdown">${renderMarkdown(m.text)}</div>`:escape(m.text)}${m.source?'<a class="source" href="#resume">Source: resume and project information ↗</a>':''}</div></div>`).join('')}</div>${thread.length?'<div class="chat-tools"><button class="button" data-clear-chat>Start a new conversation</button></div>':''}</div>`;
 return overview();
}
let githubCache = null;
let githubRequest = null;
async function showGitHubStats(force = false){
  const target = document.querySelector('#github-stats-content');
  if(!target)return;
  target.innerHTML = '<p class="github-stats-status">Loading GitHub stats…</p>';
  try {
    if(force) githubCache = null;
    if(!githubCache){
      const username = (resume.meta.github || '').replace(/^https?:\/\//,'').replace(/^github\.com\//i,'').split('/')[0];
      githubRequest ||= fetchGitHubStats(username).finally(()=>{githubRequest=null;});
      githubCache = await githubRequest;
    }
    if(!target.isConnected)return;
    const format = n => new Intl.NumberFormat().format(n);
    target.innerHTML = `<div class="github-metrics"><div><strong>${format(githubCache.repositories)}</strong><span>Public repositories</span></div><div><strong>${format(githubCache.stars)}</strong><span>Stars on public repositories</span></div><div><strong>${format(githubCache.followers)}</strong><span>Followers</span></div></div><p class="github-stats-caption">Live public data · Stars include public forks.</p>`;
  } catch {
    if(target.isConnected)target.innerHTML='<p class="github-stats-status">GitHub stats are temporarily unavailable. <button type="button" data-retry-github>Try again</button></p>';
  }
}
function render(){const view=decodeURIComponent(location.hash.slice(1))||'overview';document.querySelector('.composer-area').hidden=view!=='chat';content.innerHTML=makeView(view);const label=({overview:'Overview',experience:'Experience',projects:'Selected work',resume:'Resume',referral:'Request a referral',contact:'Contact',chat:'Ask'})[view] || (view.startsWith('project/')?'Selected work':'Overview');breadcrumb.innerHTML=`Portfolio <span>/</span> ${escape(label)}`;document.querySelectorAll('.nav a').forEach(a=>{let active=a.dataset.view===(view.startsWith('project/')?'projects':view);a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});content.scrollTop=0;if(view==='contact')showGitHubStats();}
async function ask(question){
  question=question.trim();
  if(!question||busy)return;
  busy=true;
  input.value='';
  const sendButton=form.querySelector('button[type="submit"]');
  sendButton.disabled=true;
  thread.push({role:'user',text:question});
  thread.push({role:'assistant',text:'Looking through the portfolio…'});
  if(location.hash!=='#chat')location.hash='chat';else render();
  const localAnswer=()=>{
    const result=answerQuestion(question,resume);
    return result ? {text:result.answer,source:result.title!=='Welcome'} : {text:'I can answer questions about Akshansh’s GenAI work, engineering projects, skills, education, achievements, and contact details. Try asking about one of those topics.',source:false};
  };
  try{
    let reply;
    if(API_URL){
      try {
        const response=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,history:thread.slice(0,-2).slice(-8).map(({role,text})=>({role,text:text.slice(0,2000)}))})});
        if(!response.ok)throw new Error('Chat unavailable');
        const data=await response.json();
        if(typeof data.answer!=='string'||!data.answer.trim())throw new Error('Empty response');
        reply={text:data.answer,source:true};
      } catch {
        const fallback=localAnswer();
        reply={...fallback,text:`Live chat is unavailable right now. Here’s what I found in the resume:\n\n${fallback.text}`};
      }
    }else reply=localAnswer();
    thread[thread.length-1]={role:'assistant',...reply};
  }finally{
    busy=false;
    sendButton.disabled=false;
    if(location.hash==='#chat'){render();content.scrollTop=content.scrollHeight;}
  }
}

form.addEventListener('submit',e=>{e.preventDefault();ask(input.value)});
document.addEventListener('click',e=>{if(e.target.closest('[data-retry-github]'))showGitHubStats(true);const askButton=e.target.closest('[data-ask]');if(askButton)ask(askButton.dataset.ask);if(e.target.closest('[data-clear-chat]')&&!busy){thread=[];render();input.focus();}if(e.target.closest('#print-resume')){const w=window.open('','_blank');if(!w){alert('Allow pop-ups for this site to print your resume.');return;}w.addEventListener('load',()=>w.print(),{once:true});w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Akshansh Kumar — Resume</title><link rel="stylesheet" href="${new URL('assets/styles/resume-print.css',location.href)}"></head><body><div class="resume">${renderResume(resume)}</div></body></html>`);w.document.close();}});
function updateThemeLabel(){const dark=document.documentElement.dataset.theme==='dark';themeToggle.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');themeToggle.setAttribute('title',dark?'Switch to light theme':'Switch to dark theme');}
updateThemeLabel();
themeToggle.addEventListener('click',()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;updateThemeLabel();try{localStorage.setItem('portfolio-theme',next)}catch{}});
window.addEventListener('hashchange',()=>{render();if(location.hash!=='#chat')content.focus({preventScroll:true});});
try{const response=await fetch('./resume.md', {cache:'no-store'});if(!response.ok)throw new Error('Resume unavailable');resume=parseResume(await response.text());render();}catch{content.innerHTML='<div class="page"><h1>Portfolio unavailable</h1><p>Could not load the resume. Please refresh the page or <a href="mailto:akshanshkmr821@gmail.com">get in touch</a>.</p></div>';}
