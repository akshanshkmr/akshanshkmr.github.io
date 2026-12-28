// Answers are drawn from the same resume used by the rest of the portfolio.
// No visitor questions or credentials are sent to a third party.
export function answerQuestion(message, resume) {
     const q = message.toLowerCase();
     const projects = resume.experience.flatMap((job) => job.projects);
     const project = (pattern) => projects.find((item) => pattern.test(item.title));
     let title;
     let answer;
     const hiringQuestion = /\b(hire|hiring|candidate|recruit|employ)\b/.test(q) && /\b(why|should|would|worth|good|fit|suitable|strong|candidate|reasons|hire)\b/.test(q) && !/\b(contact|email|reach)\b/.test(q);
     if (hiringQuestion) {
          const ai = project(/GenAI/i);
          const replay = project(/Session Replay/i);
          const highlights = [ai, replay].filter(Boolean).map(p => p.desc.replace(/\*\*/g, ''));
          return { title: 'Why consider Akshansh', answer: 'If you are hiring for software engineering or applied AI, my work offers a strong reason to consider me: I have built production systems for high-stakes risk workflows and developer tools. Here are two examples from my experience:\n\n' + highlights.join('\n\n') + '\n\nI would welcome a conversation about how that experience fits your team’s needs.' };
     }
     if (/^(hi|hello|hey|hiya|good morning|good afternoon|good evening)[!.\s]*$/.test(q.trim())) {
          return { title: 'Welcome', answer: 'Hi! Ask me about Akshansh’s GenAI work, engineering projects, skills, education, or how to get in touch.' };
     } else if (/contact|reach|email|hire|linkedin/.test(q)) {
          title = 'Contact';
          answer = `Email: ${resume.meta.email}\nLinkedIn: ${resume.meta.linkedin}\nGitHub: ${resume.meta.github}`;
     } else if (/hackathon|award|achievement|winner/.test(q)) {
          title = 'Achievements';
          answer = resume.achievements.map((item) => `• ${item.text}${item.year ? ` (${item.year})` : ''}`).join('\n');
     } else if (/education|degree|college|university|study|studying/.test(q)) {
          title = 'Education';
          answer = resume.education.map((row) => row.join(' — ')).join('\n');
     } else if (/skill|stack|language|technolog|framework|python|javascript|typescript|sql|fastapi|react|database|docker|kafka/.test(q)) {
          title = 'Skills';
          answer = resume.skills.map((row) => `${row[0]}: ${row.slice(1).join(', ')}`).join('\n');
     } else {
          let match;
          if (/genai|gen ai|\bai\b|llm|rag|retrieval|semantic/.test(q)) match = project(/GenAI/i);
          else if (/replay|telemetry|debugging platform/.test(q)) match = project(/Session Replay/i);
          else if (/attribution|portfolio|risk|root.cause/.test(q)) match = project(/Attribution/i);
          else if (/server|infrastructure|cpu|cloud/.test(q)) match = project(/Server Performance/i);
          else if (/workflow|metrics|platform/.test(q)) match = project(/Workflow/i);
          if (match) {
               title = match.title;
               answer = match.desc.replace(/\*\*/g, '');
          } else if (/experience|work|build|built|about|who|shaw|background|introduction|introduce|career/.test(q)) {
               title = 'Experience';
               answer = resume.summary;
          }
     }
     return title ? { title, answer } : null;
}

export default async function handleChatFallback(message, { renderBlock, scroll, resume }) {
     const result = answerQuestion(message, resume);
     renderBlock(scroll, {
          type: 'tool',
          header: result ? result.title : 'Explore the portfolio',
          meta: 'from resume',
          bodyText: result ? result.answer : 'Try asking about GenAI, risk engineering, skills, education, or hackathon wins. You can also use /resume or /contact.',
     });
     scroll.scrollTop = scroll.scrollHeight;
}
