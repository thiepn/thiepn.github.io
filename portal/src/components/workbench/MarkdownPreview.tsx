import React from 'react';
import { CheckSquare, Square } from 'lucide-react';

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'blockquote'; text: string }
  | { type: 'code'; lang: string; content: string }
  | { type: 'hr' }
  | {
      type: 'list';
      ordered: boolean;
      items: Array<{
        text: string;
        checked?: boolean;
        lineIndex: number;
      }>;
    };

/**
 * Pure, safe Markdown block parser (zero HTML injection).
 * Tracks original line indices for task-list checkboxes so clicking a checkbox in Preview
 * updates the underlying Markdown text cleanly.
 */
export function parseMarkdownBlocks(raw: string): MarkdownBlock[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // consume closing ```
      blocks.push({ type: 'code', lang, content: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^(?:---|\*\*\*|___)\s*$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Headings H1-H3
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length as 1 | 2 | 3,
        text: headingMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', text: quoteLines.join(' ') });
      continue;
    }

    // Unordered or checklist list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: Array<{ text: string; checked?: boolean; lineIndex: number }> = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        const currentTrimmed = lines[i].trim();
        const checkMatch = /^[-*+]\s+\[([ xX])\]\s*(.*)$/.exec(currentTrimmed);
        if (checkMatch) {
          items.push({
            checked: checkMatch[1].toLowerCase() === 'x',
            text: checkMatch[2],
            lineIndex: i,
          });
        } else {
          items.push({
            text: currentTrimmed.replace(/^[-*+]\s+/, ''),
            lineIndex: i,
          });
        }
        i += 1;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: Array<{ text: string; checked?: boolean; lineIndex: number }> = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push({
          text: lines[i].trim().replace(/^\d+\.\s+/, ''),
          lineIndex: i,
        });
        i += 1;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Paragraph (join consecutive non-special lines)
    const paraLines: string[] = [trimmed];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s+|```|>|[-*+]\s+|\d+\.\s+|(?:---|\*\*\*|___)\s*$)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}

export function toggleMarkdownCheckboxLine(content: string, lineIndex: number): string {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  if (lineIndex < 0 || lineIndex >= lines.length) return content;
  const line = lines[lineIndex];
  if (/^(\s*[-*+]\s+)\[ \]/.test(line)) {
    lines[lineIndex] = line.replace(/^(\s*[-*+]\s+)\[ \]/, '$1[x]');
  } else if (/^(\s*[-*+]\s+)\[[xX]\]/.test(line)) {
    lines[lineIndex] = line.replace(/^(\s*[-*+]\s+)\[[xX]\]/, '$1[ ]');
  }
  return lines.join('\n');
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern =
    /(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    if (match[2] && match[3]) {
      nodes.push(
        <a
          key={`lnk-${keyIdx++}`}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#2563EB] dark:text-[#60A5FA] underline underline-offset-2 hover:opacity-80"
        >
          {match[2]}
        </a>
      );
    } else if (match[4]) {
      nodes.push(
        <code
          key={`code-${keyIdx++}`}
          className="px-1.5 py-0.5 rounded bg-[#F1F5F9] dark:bg-[#1C2330] font-mono text-[12px] text-[#0F172A] dark:text-[#F1F5F9]"
        >
          {match[4]}
        </code>
      );
    } else if (match[5]) {
      nodes.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          {match[5]}
        </strong>
      );
    } else if (match[6]) {
      nodes.push(
        <em key={`i-${keyIdx++}`} className="italic">
          {match[6]}
        </em>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function MarkdownPreview({
  content,
  emptyLabel,
  onToggleCheckbox,
}: {
  content: string;
  emptyLabel: string;
  onToggleCheckbox?: (lineIndex: number) => void;
}) {
  const blocks = parseMarkdownBlocks(content);

  if (blocks.length === 0) {
    return (
      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] italic py-4">
        {emptyLabel}
      </p>
    );
  }

  return (
    <div className="space-y-3 text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.level === 1) {
            return (
              <h1
                key={idx}
                className="font-display text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] pt-1"
              >
                {renderInlineMarkdown(block.text)}
              </h1>
            );
          }
          if (block.level === 2) {
            return (
              <h2
                key={idx}
                className="font-display text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] pt-2 border-b border-[#E2E6ED] dark:border-[#262F3D] pb-1"
              >
                {renderInlineMarkdown(block.text)}
              </h2>
            );
          }
          return (
            <h3
              key={idx}
              className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] pt-1"
            >
              {renderInlineMarkdown(block.text)}
            </h3>
          );
        }

        if (block.type === 'hr') {
          return <hr key={idx} className="border-[#E2E6ED] dark:border-[#262F3D]" />;
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={idx}
              className="px-3.5 py-2 rounded-lg bg-[#F7F9FC] dark:bg-[#0D1117] border border-[#E2E6ED] dark:border-[#262F3D] text-xs italic text-[#475569] dark:text-[#94A3B8]"
            >
              {renderInlineMarkdown(block.text)}
            </blockquote>
          );
        }

        if (block.type === 'code') {
          return (
            <pre
              key={idx}
              className="p-3 rounded-lg bg-[#0F172A] dark:bg-[#0D1117] border border-[#262F3D] text-[#E2E8F0] font-mono text-xs overflow-x-auto"
            >
              <code>{block.content}</code>
            </pre>
          );
        }

        if (block.type === 'list') {
          if (block.ordered) {
            return (
              <ol key={idx} className="list-decimal pl-5 space-y-1">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{renderInlineMarkdown(item.text)}</li>
                ))}
              </ol>
            );
          }
          return (
            <ul key={idx} className="space-y-1.5">
              {block.items.map((item, itemIdx) =>
                typeof item.checked === 'boolean' ? (
                  <li key={itemIdx} className="flex items-start gap-2">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.checked}
                      onClick={() => onToggleCheckbox?.(item.lineIndex)}
                      aria-label={item.text}
                      className="mt-0.5 text-[#2563EB] dark:text-[#60A5FA] hover:opacity-80 cursor-pointer shrink-0"
                    >
                      {item.checked ? (
                        <CheckSquare className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
                      ) : (
                        <Square className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />
                      )}
                    </button>
                    <span
                      className={
                        item.checked ? 'line-through text-[#64748B] dark:text-[#94A3B8]' : ''
                      }
                    >
                      {renderInlineMarkdown(item.text)}
                    </span>
                  </li>
                ) : (
                  <li key={itemIdx} className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-[#94A3B8] select-none">
                      ·
                    </span>
                    <span>{renderInlineMarkdown(item.text)}</span>
                  </li>
                )
              )}
            </ul>
          );
        }

        return <p key={idx}>{renderInlineMarkdown(block.text)}</p>;
      })}
    </div>
  );
}
