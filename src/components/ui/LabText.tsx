import { cn } from '@/lib/cn';

// ─── Types ────────────────────────────────────────────────────────────────────

type SegBullets = { type: 'bullets'; items: string[] };
type SegSteps   = { type: 'steps';   items: string[] };
type SegPara    = { type: 'para';    text: string };
type SegGap     = { type: 'gap' };
type Segment = SegBullets | SegSteps | SegPara | SegGap;

interface Props {
  text: string;
  // timeline = numbered circles with connector lines (procedure steps)
  variant?: 'default' | 'timeline';
  className?: string;
}

// ─── Inline renderer ──────────────────────────────────────────────────────────
// Handles: **[date/value]** → chip, **text** → bold, plain text → text node

const INLINE_RE = /(\*\*\[[^\]]*\]\*\*|\*\*[^*\n]+\*\*)/g;

const renderInline = (text: string): React.ReactNode => {
  const parts = text.split(INLINE_RE);
  return parts.map((part, i) => {
    // Date/value chip: **[content]**
    if (part.startsWith('**[') && part.endsWith(']**')) {
      return (
        <span
          key={i}
          className="inline-flex items-center px-1.5 py-px bg-primary/10 text-primary text-[11px] font-mono rounded-sm font-medium mx-0.5 align-baseline"
        >
          {part.slice(3, -3)}
        </span>
      );
    }
    // Bold: **text**
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i} className="font-semibold text-tx1">{part.slice(2, -2)}</strong>;
    }
    return part || null;
  });
};

// ─── Line parser ─────────────────────────────────────────────────────────────
// Groups consecutive bullet/numbered lines into blocks

const parseSegments = (text: string): Segment[] => {
  const lines = text.split('\n');
  const segs: Segment[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      if (segs[segs.length - 1]?.type !== 'gap') segs.push({ type: 'gap' });
      i++;
      continue;
    }

    const bulletM = trimmed.match(/^[-*]\s+(.*)/);
    const numM    = trimmed.match(/^\d+\.\s+(.*)/);

    if (bulletM) {
      const items = [bulletM[1]];
      while (i + 1 < lines.length && /^[-*]\s+/.test(lines[i + 1].trim())) {
        i++;
        const m = lines[i].trim().match(/^[-*]\s+(.*)/);
        if (m) items.push(m[1]);
      }
      segs.push({ type: 'bullets', items });
    } else if (numM) {
      const items = [numM[1]];
      while (i + 1 < lines.length && /^\d+\.\s+/.test(lines[i + 1].trim())) {
        i++;
        const m = lines[i].trim().match(/^\d+\.\s+(.*)/);
        if (m) items.push(m[1]);
      }
      segs.push({ type: 'steps', items });
    } else {
      segs.push({ type: 'para', text: trimmed });
    }
    i++;
  }

  return segs;
};

// ─── Sub-renderers ────────────────────────────────────────────────────────────

const Timeline = ({ items }: { items: string[] }) => (
  <ol className="mb-3">
    {items.map((item, ii) => (
      <li key={ii} className="flex gap-3 min-h-[28px]">
        <div className="flex flex-col items-center w-6 flex-shrink-0">
          <span className="w-6 h-6 rounded-full bg-primary/12 text-primary text-[10px] font-bold flex items-center justify-center flex-shrink-0 ring-1 ring-primary/25">
            {ii + 1}
          </span>
          {ii < items.length - 1 && (
            <div className="w-px flex-1 bg-primary/18 mt-0.5" />
          )}
        </div>
        <p className="flex-1 leading-relaxed pt-[3px] pb-3 text-[13px]">
          {renderInline(item)}
        </p>
      </li>
    ))}
  </ol>
);

const BulletList = ({ items }: { items: string[] }) => (
  <ul className="mb-2 space-y-1">
    {items.map((item, ii) => (
      <li key={ii} className="flex gap-2 items-start">
        <span className="w-1.5 h-1.5 rounded-full bg-current flex-shrink-0 mt-[6px] opacity-50" />
        <span className="leading-relaxed text-[13px]">{renderInline(item)}</span>
      </li>
    ))}
  </ul>
);

const NumberedList = ({ items }: { items: string[] }) => (
  <ol className="mb-2 space-y-1">
    {items.map((item, ii) => (
      <li key={ii} className="flex gap-2 items-start">
        <span className="text-[11px] font-bold text-current opacity-60 flex-shrink-0 w-4 mt-[2px] text-right">{ii + 1}.</span>
        <span className="leading-relaxed text-[13px]">{renderInline(item)}</span>
      </li>
    ))}
  </ol>
);

// ─── Main component ───────────────────────────────────────────────────────────

export const LabText = ({ text, variant = 'default', className }: Props) => {
  if (!text?.trim()) return null;
  const segments = parseSegments(text);

  return (
    <div className={cn('text-[13px] leading-relaxed text-tx1', className)}>
      {segments.map((seg, si) => {
        if (seg.type === 'gap')  return <div key={si} className="h-1.5" />;
        if (seg.type === 'para') return <p key={si} className="mb-1.5">{renderInline(seg.text)}</p>;

        if (seg.type === 'bullets') {
          return variant === 'timeline'
            ? <Timeline key={si} items={seg.items} />
            : <BulletList key={si} items={seg.items} />;
        }
        if (seg.type === 'steps') {
          return variant === 'timeline'
            ? <Timeline key={si} items={seg.items} />
            : <NumberedList key={si} items={seg.items} />;
        }
        return null;
      })}
    </div>
  );
};
