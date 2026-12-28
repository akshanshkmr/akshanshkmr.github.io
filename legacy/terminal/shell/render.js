/**
    * Render an echo of the user's command into the scroll: `> /projects`.
    */
export function renderEcho(scroll, raw) {
     const div = document.createElement('div');
     div.className = 'user-line';
     const gt = document.createElement('span');
     gt.className = 'gt';
     gt.textContent = '>';
     const text = document.createElement('span');
     text.className = 'text';
     text.textContent = ' ' + raw.trim();
     div.append(gt, text);
     scroll.appendChild(div);
     scroll.scrollTop = scroll.scrollHeight;
}

/**
    * Render a compact command result block.
    */
export function renderBlock(scroll, options) {
     const {
          type = 'tool',
          header,
          meta,
          count,
          durationMs,
          bodyHTML,
          bodyText,
     } = options;

     const wrap = document.createElement('div');
     wrap.className = `tool tool--${type}`;

     const head = document.createElement('div');
     head.className = 'tool-head';
     const dot = document.createElement('span');
     dot.className = 'dot';
     dot.textContent = '› ';
     const name = document.createElement('span');
     name.className = 'name';
     name.textContent = header || '';

     const metaParts = [];
     if (meta) metaParts.push(meta);
     if (count != null) metaParts.push(`${count} result${count === 1 ? '' : 's'}`);
     if (durationMs != null) metaParts.push(`${(durationMs / 1000).toFixed(1)}s`);
     const metaSpan = document.createElement('span');
     metaSpan.className = 'meta';
     metaSpan.textContent = metaParts.length ? `(${metaParts.join(' · ')})` : '';

     head.append(dot, name, metaSpan);
     wrap.appendChild(head);

     if (bodyHTML != null || bodyText != null) {
          const body = document.createElement('div');
          body.className = 'tool-body';
          const branch = document.createElement('span');
          branch.className = 'branch-col';
          branch.textContent = '';
          const inner = document.createElement('div');
          inner.className = 'body-col';
          if (bodyHTML != null) inner.innerHTML = bodyHTML;
          else inner.textContent = bodyText;
          body.append(branch, inner);
          wrap.appendChild(body);
     }

     scroll.appendChild(wrap);
     scroll.scrollTop = scroll.scrollHeight;
     return wrap;
}

/**
    * Show a transient toast notification at the bottom.
    */
export function showToast(message, durationMs = 1800) {
     const toast = document.getElementById('toast');
     if (!toast) return;
     toast.textContent = message;
     toast.classList.add('toast--visible');
     clearTimeout(toast._timer);
     toast._timer = setTimeout(() => {
          toast.classList.remove('toast--visible');
     }, durationMs);
}

/**
    * Clear the scroll buffer.
    */
export function clearScroll(scroll) {
     scroll.innerHTML = '';
}
