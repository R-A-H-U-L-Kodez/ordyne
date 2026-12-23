import React from 'react';

interface IntelligenceMarkdownProps {
  content: string;
}

type StatusTone = {
  dot: string;
  text: string;
};

const INLINE_STATUS_MAP: Record<string, StatusTone> = {
  'At Risk': { dot: 'bg-[#C2410C]', text: 'text-[#9A3412]' },
  Blocked: { dot: 'bg-[#C2410C]', text: 'text-[#9A3412]' },
  Overdue: { dot: 'bg-[#C2410C]', text: 'text-[#9A3412]' },
  Critical: { dot: 'bg-[#C2410C]', text: 'text-[#9A3412]' },
  High: { dot: 'bg-[#C2410C]', text: 'text-[#9A3412]' },
  Attention: { dot: 'bg-[#B45309]', text: 'text-[#92400E]' },
  Pending: { dot: 'bg-[#B45309]', text: 'text-[#92400E]' },
  'Changes Requested': { dot: 'bg-[#B45309]', text: 'text-[#92400E]' },
  Medium: { dot: 'bg-[#B45309]', text: 'text-[#92400E]' },
  'On Track': { dot: 'bg-[#0F766E]', text: 'text-[#0F766E]' },
  Normal: { dot: 'bg-[#0F766E]', text: 'text-[#0F766E]' },
  Approved: { dot: 'bg-[#0F766E]', text: 'text-[#0F766E]' },
  Completed: { dot: 'bg-[#0F766E]', text: 'text-[#0F766E]' },
  Done: { dot: 'bg-[#0F766E]', text: 'text-[#0F766E]' },
  'In Progress': { dot: 'bg-[#0F766E]', text: 'text-[#115E59]' },
  Low: { dot: 'bg-[#71717A]', text: 'text-[#52525B]' },
  'To Do': { dot: 'bg-[#71717A]', text: 'text-[#52525B]' },
};

const INLINE_TOKEN_REGEX =
  /(\*\*[^*]+\*\*|`[^`]+`|\[(?:At Risk|Blocked|Overdue|Critical|High|Attention|Pending|Changes Requested|Medium|On Track|Normal|Approved|Completed|Done|In Progress|Low|To Do)\]|\*[^*]+\*)/g;

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(INLINE_TOKEN_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    const key = `${keyPrefix}-${idx}`;

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong
          key={key}
          className="font-semibold text-[#18181B] tabular-nums"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className="font-mono-num rounded-[5px] bg-[#EEF2F1] px-1.5 py-[1px] text-[13px] font-medium text-[#18181B]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith('[') && part.endsWith(']')) {
      const label = part.slice(1, -1);
      const tone = INLINE_STATUS_MAP[label];
      if (tone) {
        return (
          <span
            key={key}
            className={`inline-flex items-center gap-1.5 align-baseline text-[13.5px] font-medium ${tone.text}`}
          >
            <span
              className={`inline-block h-[6px] w-[6px] rounded-full ${tone.dot}`}
              aria-hidden="true"
            />
            <span>{label}</span>
          </span>
        );
      }
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={key} className="italic text-[#3F3F46]">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function isTableDivider(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function looksNumericCell(cell: string): boolean {
  const plain = cell.replace(/\*\*/g, '').replace(/`/g, '').trim();
  return /^([+\-₹$€£]?\d[\d.,]*\s?(%|d|days|Cr|L|K|M|hr|hrs)?|—|-)$/.test(plain);
}

type ParsedBlock =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'blockquote'; text: string }
  | { type: 'hr' }
  | { type: 'table'; headers: string[]; rows: string[][] };

function parseMarkdown(content: string): ParsedBlock[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ParsedBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('### ')) {
      blocks.push({ type: 'h3', text: trimmed.slice(4).trim() });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'h2', text: trimmed.slice(3).trim() });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('# ')) {
      blocks.push({ type: 'h2', text: trimmed.slice(2).trim() });
      i += 1;
      continue;
    }

    // Markdown table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableDivider(lines[i + 1])
    ) {
      const headers = parseTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push({ type: 'blockquote', text: quoteLines.join(' ') });
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (join contiguous plain lines)
    const paraLines: string[] = [trimmed];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('> ') &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^---+$/.test(lines[i].trim()) &&
      !(
        lines[i].trim().includes('|') &&
        i + 1 < lines.length &&
        isTableDivider(lines[i + 1])
      )
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}

export const IntelligenceMarkdown: React.FC<IntelligenceMarkdownProps> = ({
  content,
}) => {
  const blocks = parseMarkdown(content);

  return (
    <div className="space-y-4 text-[15.5px] leading-[1.72] text-[#27272A]">
      {blocks.map((block, index) => {
        const key = `md-${index}`;

        if (block.type === 'h2') {
          return (
            <h2
              key={key}
              className="font-display pt-2 first:pt-0 text-[18px] font-semibold tracking-[-0.018em] text-[#18181B] leading-[1.35]"
            >
              {renderInline(block.text, key)}
            </h2>
          );
        }

        if (block.type === 'h3') {
          return (
            <h3
              key={key}
              className="font-display pt-1.5 first:pt-0 text-[15.5px] font-semibold tracking-[-0.01em] text-[#18181B] leading-[1.4]"
            >
              {renderInline(block.text, key)}
            </h3>
          );
        }

        if (block.type === 'hr') {
          return <hr key={key} className="my-4 border-t border-[#E4E9E7]" />;
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={key}
              className="rounded-[12px] border border-[#E4E9E7] bg-[#F3F6F5] px-4 py-3 text-[14.5px] leading-[1.65] text-[#3F3F46]"
            >
              {renderInline(block.text, key)}
            </blockquote>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={key} className="space-y-2 pl-1">
              {block.items.map((item, itemIdx) => (
                <li
                  key={`${key}-li-${itemIdx}`}
                  className="flex items-start gap-3 text-[15.5px] leading-[1.68] text-[#27272A]"
                >
                  <span
                    className="mt-[10px] h-[5px] w-[5px] shrink-0 rounded-full bg-[#0F766E]/65"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    {renderInline(item, `${key}-li-${itemIdx}`)}
                  </span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={key} className="space-y-2.5 pl-0.5">
              {block.items.map((item, itemIdx) => (
                <li
                  key={`${key}-ol-${itemIdx}`}
                  className="flex items-start gap-3 text-[15.5px] leading-[1.68] text-[#27272A]"
                >
                  <span className="mt-[1px] w-5 shrink-0 text-[13.5px] font-semibold text-[#0F766E] tabular-nums">
                    {itemIdx + 1}.
                  </span>
                  <span className="min-w-0 flex-1">
                    {renderInline(item, `${key}-ol-${itemIdx}`)}
                  </span>
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'table') {
          const numericCols = block.headers.map((_, colIdx) => {
            if (block.rows.length === 0) return false;
            return block.rows.every(
              (r) => r[colIdx] === undefined || looksNumericCell(r[colIdx])
            );
          });

          return (
            <div
              key={key}
              className="overflow-x-auto rounded-[13px] border border-white/90 bg-white/86 backdrop-blur-md shadow-[0_4px_16px_-10px_rgba(24,58,68,0.07)]"
            >
              <table className="w-full border-collapse text-left text-[13.5px]">
                <thead>
                  <tr className="border-b border-[#E4E9E7] bg-[#F5F8F7]">
                    {block.headers.map((header, hIdx) => (
                      <th
                        key={`${key}-th-${hIdx}`}
                        className={`px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#71717A] whitespace-nowrap ${
                          numericCols[hIdx] ? 'text-right' : 'text-left'
                        }`}
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFED]">
                  {block.rows.map((row, rIdx) => (
                    <tr
                      key={`${key}-tr-${rIdx}`}
                      className="transition-colors hover:bg-[#FAFDFC]"
                    >
                      {block.headers.map((_, cIdx) => {
                        const cell = row[cIdx] ?? '';
                        return (
                          <td
                            key={`${key}-td-${rIdx}-${cIdx}`}
                            className={`px-3.5 py-2.5 align-top leading-[1.5] text-[#27272A] ${
                              numericCols[cIdx]
                                ? 'text-right tabular-nums whitespace-nowrap'
                                : 'text-left'
                            }`}
                          >
                            {renderInline(cell, `${key}-c-${rIdx}-${cIdx}`)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return (
          <p key={key} className="text-[15.5px] leading-[1.72] text-[#27272A]">
            {renderInline(block.text, key)}
          </p>
        );
      })}
    </div>
  );
};
