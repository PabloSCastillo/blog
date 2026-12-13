import { common, createLowlight } from 'lowlight';
import { parseFragment } from './contentHtml';

// `common` (~37 lenguajes) en lugar de `all` (~190): misma cobertura práctica, fracción del peso.
const lowlight = createLowlight(common);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function highlightPlainText(rawText: string, hasParentToken: boolean): string {
  const tokenRegex =
    /([{}()[\];:,=<>+\-/*&|!]+|[A-Za-z0-9_$]+|\s+|[^\sA-Za-z0-9_${}()[\];:,=<>+\-/*&|!]+)/g;
  let result = '';
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(rawText)) !== null) {
    const part = match[0];
    const escaped = escapeHtml(part);

    if (/^\s+$/.test(part)) {
      result += escaped;
    } else if (/^[{}()[\];:,=<>+\-/*&|!]+$/.test(part)) {
      result += `<span class="preview-punct">${escaped}</span>`;
    } else if (!hasParentToken) {
      result += `<span class="preview-word">${escaped}</span>`;
    } else {
      result += escaped;
    }
  }

  return result;
}

function hastToHtml(nodes: unknown[], hasParentToken = false): string {
  return nodes
    .map((node) => {
      if (!node || typeof node !== 'object') return '';
      const n = node as {
        type?: string;
        value?: string;
        tagName?: string;
        properties?: { className?: string[] };
        children?: unknown[];
      };

      if (n.type === 'text') {
        return highlightPlainText(n.value ?? '', hasParentToken);
      }

      if (n.type === 'element' && n.tagName) {
        const classList = n.properties?.className ?? [];
        const classes = classList.join(' ');
        const classAttr = classes ? ` class="${escapeHtml(classes)}"` : '';
        const inner = n.children
          ? hastToHtml(n.children, hasParentToken || classList.length > 0)
          : '';
        return `<${n.tagName}${classAttr}>${inner}</${n.tagName}>`;
      }

      return '';
    })
    .join('');
}

/** Resalta todos los bloques `<pre><code>` de un HTML de artículo. */
export function highlightHtml(html: string): string {
  if (!html) return html;
  const doc = parseFragment(html);
  if (!doc) return html;

  doc.querySelectorAll('pre code').forEach((codeEl) => {
    const rawCode = codeEl.textContent ?? '';
    const langClass = Array.from(codeEl.classList).find((c) =>
      c.startsWith('language-')
    );
    const lang = langClass ? langClass.replace('language-', '') : '';

    try {
      const result =
        lang && lowlight.registered(lang)
          ? lowlight.highlight(lang, rawCode)
          : lowlight.highlightAuto(rawCode);

      codeEl.innerHTML = hastToHtml(result.children as unknown[]);
      codeEl.classList.add('hljs');
    } catch {
      codeEl.innerHTML = highlightPlainText(rawCode, false);
    }
  });

  return doc.body.innerHTML;
}
