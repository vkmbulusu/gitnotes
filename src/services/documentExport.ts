import { zipSync } from 'fflate';
import { UNTITLED_NOTE_TITLE } from './noteSort';
import { Note } from '../types';
import { markdownToHtml } from './markdown';

function exportStem(note: Note): string {
  const pathName = note.path.split('/').pop()?.replace(/\.md$/i, '').trim();
  const source = pathName || note.title || 'note';
  return source
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80) || 'note';
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function downloadNoteAsMarkdown(note: Note): void {
  downloadBlob(
    new Blob([note.content], { type: 'text/markdown;charset=utf-8' }),
    `${exportStem(note)}.md`
  );
}

type RunStyle = { bold?: boolean; italic?: boolean; code?: boolean; strike?: boolean };

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function textRun(text: string, style: RunStyle = {}): string {
  if (!text) return '';
  const props = [
    style.bold ? '<w:b/>' : '',
    style.italic ? '<w:i/>' : '',
    style.strike ? '<w:strike/>' : '',
    style.code ? '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/>' : '',
  ].join('');
  const preserve = /^\s|\s$|\s{2}/.test(text) ? ' xml:space="preserve"' : '';
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}<w:t${preserve}>${escapeXml(text)}</w:t></w:r>`;
}

function collectInline(node: Node, style: RunStyle = {}): string {
  if (node.nodeType === Node.TEXT_NODE) return textRun(node.textContent || '', style);
  if (!(node instanceof Element)) return '';

  const tag = node.tagName.toLowerCase();
  if (tag === 'br') return '<w:r><w:br/></w:r>';
  const nextStyle: RunStyle = {
    bold: style.bold || tag === 'strong' || tag === 'b',
    italic: style.italic || tag === 'em' || tag === 'i' || tag === 'blockquote',
    code: style.code || tag === 'code',
    strike: style.strike || tag === 'del' || tag === 's',
  };
  if (tag === 'input') {
    const checked = node.getAttribute('checked') !== null;
    return textRun(checked ? '☑ ' : '☐ ', style);
  }
  if (tag === 'img') return textRun(node.getAttribute('alt') || '', style);
  return Array.from(node.childNodes).map((child) => collectInline(child, nextStyle)).join('');
}

function paragraph(runs: string, style?: string, indent = false): string {
  const pPr = [
    style ? `<w:pStyle w:val="${style}"/>` : '',
    indent ? '<w:ind w:left="480"/>' : '',
  ].join('');
  return `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${runs || '<w:r><w:t></w:t></w:r>'}</w:p>`;
}

function listParagraphs(list: Element, depth = 0): string[] {
  const ordered = list.tagName.toLowerCase() === 'ol';
  let index = Number(list.getAttribute('start') || 1);
  const result: string[] = [];
  Array.from(list.children).filter((child) => child.tagName.toLowerCase() === 'li').forEach((item) => {
    const nestedLists = Array.from(item.children).filter((child) => ['ul', 'ol'].includes(child.tagName.toLowerCase()));
    const inlineNodes = Array.from(item.childNodes).filter((child) =>
      !(child instanceof Element && ['ul', 'ol'].includes(child.tagName.toLowerCase()))
    );
    const marker = ordered ? `${index++}. ` : '• ';
    result.push(paragraph(textRun(marker) + inlineNodes.map((node) => collectInline(node)).join(''), undefined, depth > 0));
    nestedLists.forEach((nested) => result.push(...listParagraphs(nested, depth + 1)));
  });
  return result;
}

function blockToParagraphs(element: Element): string[] {
  const tag = element.tagName.toLowerCase();
  if (tag === 'ul' || tag === 'ol') return listParagraphs(element);
  if (tag === 'table') {
    return Array.from(element.querySelectorAll('tr')).map((row) =>
      paragraph(Array.from(row.children).map((cell) => cell.textContent?.trim() || '').join('   |   ')
        .split(/(\s+\|\s+)/).map((part) => textRun(part, { bold: row.parentElement?.tagName.toLowerCase() === 'thead' })).join(''))
    );
  }
  if (tag === 'pre') {
    const lines = (element.textContent || '').replace(/\n$/, '').split('\n');
    return lines.map((line) => paragraph(textRun(line || ' ', { code: true })));
  }
  if (tag === 'hr') return [paragraph(textRun('────────────────────────────────'))];
  if (tag === 'blockquote') {
    const content = Array.from(element.children).map((child) => collectInline(child)).join('');
    return [paragraph(textRun('“') + content + textRun('”'), 'Quote', true)];
  }
  const heading = tag.match(/^h([1-6])$/);
  if (heading) return [paragraph(collectInline(element), `Heading${heading[1]}`)];
  if (['p', 'div'].includes(tag)) {
    const nestedBlocks = Array.from(element.children).filter((child) =>
      ['ul', 'ol', 'p', 'pre', 'blockquote', 'table'].includes(child.tagName.toLowerCase())
    );
    if (nestedBlocks.length) return nestedBlocks.flatMap(blockToParagraphs);
  }
  return [paragraph(collectInline(element))];
}

function markdownBodyXml(note: Note): string {
  const parsed = new DOMParser().parseFromString(markdownToHtml(note.content), 'text/html');
  return Array.from(parsed.body.children).flatMap(blockToParagraphs).join('') || paragraph('');
}

function makeDocx(note: Note): Uint8Array {
  const title = escapeXml(note.title || UNTITLED_NOTE_TITLE);
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
${paragraph(textRun(note.title || UNTITLED_NOTE_TITLE, { bold: true }), 'Title')}${markdownBodyXml(note)}
<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>
</w:body></w:document>`;
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr><w:pPr><w:spacing w:after="160"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="36"/></w:rPr><w:pPr><w:spacing w:after="240"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:rPr><w:i/><w:color w:val="666666"/></w:rPr></w:style>
${[1, 2, 3, 4, 5, 6].map((n) => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:rPr><w:b/><w:sz w:val="${Math.max(22, 32 - n * 2)}"/></w:rPr><w:pPr><w:keepNext/></w:pPr></w:style>`).join('')}
</w:styles>`;
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;
  const documentRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${title}</dc:title><dc:creator>GitNotes</dc:creator></cp:coreProperties>`;
  return zipSync({
    '[Content_Types].xml': new TextEncoder().encode(contentTypes),
    '_rels/.rels': new TextEncoder().encode(rootRels),
    'word/document.xml': new TextEncoder().encode(documentXml),
    'word/styles.xml': new TextEncoder().encode(stylesXml),
    'word/_rels/document.xml.rels': new TextEncoder().encode(documentRels),
    'docProps/core.xml': new TextEncoder().encode(core),
  });
}

export function downloadNoteAsDocx(note: Note): void {
  const bytes = makeDocx(note);
  const exactArrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  downloadBlob(
    new Blob([exactArrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }),
    `${exportStem(note)}.docx`
  );
}
