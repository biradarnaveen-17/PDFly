import { ArrowUpRight, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function SiteFooter() {
  return (
    <footer className="border-t border-ink/10 bg-paper">
      <div className="page-wrap grid gap-8 py-9 sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <Link className="flex w-fit items-center gap-2 font-semibold text-ink" to="/">
            <span className="grid size-7 place-items-center rounded-[9px_9px_9px_3px] bg-forest font-serif text-sm text-white">p</span>
            pdfly
          </Link>
          <p className="mt-2 text-xs text-muted">Every PDF tool. Free for everyone.</p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-muted">
          <Link className="hover:text-forest" to="/tools">Tools</Link>
          <Link className="hover:text-forest" to="/privacy">Privacy</Link>
          <Link className="hover:text-forest" to="/license">License</Link>
          <Link className="inline-flex items-center gap-1 hover:text-forest" to="/docs">Documentation <ArrowUpRight size={12} /></Link>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-muted sm:col-span-2 sm:border-t sm:border-ink/10 sm:pt-5">
          Made with <Heart className="text-rose-500" fill="currentColor" size={12} /> for your files. No accounts, no upload servers.
          <span className="ml-auto">© PDFly · Open source</span>
        </div>
      </div>
    </footer>
  );
}
