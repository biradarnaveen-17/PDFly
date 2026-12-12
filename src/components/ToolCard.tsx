import { ArrowUpRight, LockKeyhole } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { PdfTool } from '../tools';

interface ToolCardProps {
  tool: PdfTool;
  compact?: boolean;
}

export default function ToolCard({ tool, compact = false }: ToolCardProps) {
  const Icon = tool.icon;
  const content = (
    <>
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tool.href ? 'bg-forest text-white' : 'bg-sage text-forest'}`}>
        <Icon size={18} strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm font-semibold text-ink">
          {tool.name}
          {tool.href ? <ArrowUpRight className="ml-auto text-forest" size={15} /> : <LockKeyhole className="ml-auto text-muted/50" size={12} />}
        </span>
        <span className={`mt-1 block text-xs leading-relaxed text-muted ${compact ? 'line-clamp-1' : ''}`}>{tool.description}</span>
        {!tool.href && <span className="mt-2 inline-flex rounded-full bg-paper px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-muted">Planned</span>}
      </span>
    </>
  );

  return tool.href
    ? <Link className="tool-card group flex gap-3" to={tool.href}>{content}</Link>
    : <div aria-label={`${tool.name}, planned`} className="tool-card flex gap-3 opacity-80">{content}</div>;
}
