// Deliberately small Markdown renderer for assistant messages. Raw HTML is text.
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));

function inline(text) {
  const saved = [];
  const stash = html => `\u0000${saved.push(html) - 1}\u0000`;
  let result = escapeHtml(text.replace(/\u0000/g, ''));
  result = result.replace(/`([^`\n]+)`/g, (_, code) => stash(`<code>${code}</code>`));
  result = result.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/gi, (_, label, url) =>
    stash(`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`));
  result = result.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_\n]+)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  return result.replace(/\u0000(\d+)\u0000/g, (_, index) => saved[Number(index)]);
}

export function renderMarkdown(text) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
  const output = [];
  let paragraph = [];
  let list = null;
  let code = null;
  const flushParagraph = () => {
    if (paragraph.length) output.push(`<p>${paragraph.map(inline).join('<br>')}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (list) output.push(`<${list.type}>${list.items.map(item => `<li>${inline(item)}</li>`).join('')}</${list.type}>`);
    list = null;
  };
  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      flushParagraph(); flushList();
      if (code !== null) { output.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`); code = null; }
      else code = [];
      continue;
    }
    if (code !== null) { code.push(line); continue; }
    if (!line.trim()) { flushParagraph(); flushList(); continue; }
    const item = line.match(/^\s*(?:([-*+])\s+|(\d+)[.)]\s+)(.*)$/);
    if (item) {
      flushParagraph();
      const type = item[1] ? 'ul' : 'ol';
      if (list && list.type !== type) flushList();
      list ||= {type, items:[]};
      list.items.push(item[3]);
      continue;
    }
    flushList();
    const heading = line.match(/^\s{0,3}#{1,6}\s+(.+)$/);
    if (heading) { flushParagraph(); output.push(`<p><strong>${inline(heading[1])}</strong></p>`); continue; }
    paragraph.push(line);
  }
  flushParagraph(); flushList();
  if (code !== null) output.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
  return output.join('');
}
