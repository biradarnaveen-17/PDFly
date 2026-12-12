import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/90 backdrop-blur-xl">
      <div className="page-wrap flex h-[72px] items-center justify-between">
        <Link aria-label="PDFly home" className="flex items-center gap-2.5 font-semibold tracking-tight text-ink" to="/">
          <span className="grid size-8 place-items-center rounded-[10px_10px_10px_3px] bg-forest font-serif text-lg text-white">p</span>
          <span className="text-[19px]">pdfly</span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-muted md:flex" aria-label="Main navigation">
          <NavLink className={({ isActive }) => isActive ? 'text-forest' : 'hover:text-ink'} end to="/">Home</NavLink>
          <NavLink className={({ isActive }) => isActive ? 'text-forest' : 'hover:text-ink'} to="/tools">All tools</NavLink>
          <NavLink className={({ isActive }) => isActive ? 'text-forest' : 'hover:text-ink'} to="/privacy">Privacy</NavLink>
        </nav>

        <Link className="hidden items-center gap-1.5 rounded-full bg-forest px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-forest-dark sm:flex" to="/tools/merge">
          Open PDFly <ArrowUpRight size={14} />
        </Link>

        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="grid size-10 place-items-center rounded-lg border border-ink/10 text-ink md:hidden"
          onClick={() => setMenuOpen(!menuOpen)}
          type="button"
        >
          {menuOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
      </div>
      {menuOpen && (
        <nav className="page-wrap flex flex-col gap-4 border-t border-ink/10 py-4 text-sm text-muted md:hidden" aria-label="Mobile navigation">
          <Link onClick={() => setMenuOpen(false)} to="/">Home</Link>
          <Link onClick={() => setMenuOpen(false)} to="/tools">All tools</Link>
          <Link onClick={() => setMenuOpen(false)} to="/privacy">Privacy</Link>
          <Link className="font-semibold text-forest" onClick={() => setMenuOpen(false)} to="/tools/merge">Open PDFly</Link>
        </nav>
      )}
    </header>
  );
}
