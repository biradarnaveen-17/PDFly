import { ArrowDown, ArrowRight, Check, ChevronRight, Files, LockKeyhole, MousePointer2, ShieldCheck, Sparkles } from 'lucide-react';
import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import SiteFooter from './components/SiteFooter';
import SiteHeader from './components/SiteHeader';
import ToolCard from './components/ToolCard';
import UploadDropzone from './components/UploadDropzone';
import { toolCategories } from './tools';

const MergeWorkspace = lazy(() => import('./tools/merge/MergeWorkspace'));
const SplitWorkspace = lazy(() => import('./tools/split/SplitWorkspace'));
const ExtractWorkspace = lazy(() => import('./tools/extract/ExtractWorkspace'));
const EditWorkspace = lazy(() => import('./tools/edit/EditWorkspace'));

function LandingPage() {
  const navigate = useNavigate();

  return (
    <>
      <section className="hero-grid">
        <div className="page-wrap grid items-center gap-12 py-16 md:grid-cols-[1.05fr_.95fr] md:gap-16 md:py-24">
          <div className="max-w-xl">
            <p className="eyebrow"><span className="size-1.5 rounded-full bg-forest" /> A little more freedom for your files</p>
            <h1 className="mt-5 font-serif text-[clamp(3.35rem,8vw,5.6rem)] leading-[.99] tracking-[-.055em] text-ink">
              Every PDF tool.<br /><span className="italic text-forest">Free for everyone.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-muted md:text-lg md:leading-8">
              The useful tools your documents need, without subscriptions, sign-ups, or sending your files away.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className="button-primary" to="/tools/merge">Try Merge PDF <ArrowRight size={16} /></Link>
              <Link className="button-secondary" to="/tools">Explore all tools <ArrowDown size={15} /></Link>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5"><Check className="text-forest" size={13} /> Free to use</span>
              <span className="inline-flex items-center gap-1.5"><Check className="text-forest" size={13} /> No account needed</span>
              <span className="inline-flex items-center gap-1.5"><Check className="text-forest" size={13} /> Files stay local</span>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 rounded-[30px] bg-gradient-to-br from-sage/70 via-transparent to-paper/80 blur-xl" />
            <div className="relative rounded-[22px] border border-ink/10 bg-white/80 p-4 shadow-xl shadow-forest/5 md:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-ink">Start with your PDFs</p>
                  <p className="mt-1 text-xs text-muted">Private, browser-based tools ready when you are.</p>
                </div>
                <span className="grid size-9 place-items-center rounded-full bg-sage text-forest"><Files size={17} /></span>
              </div>
              <UploadDropzone onFiles={(files) => navigate('/tools/merge', { state: { files } })} />
              <p className="mt-3 text-center text-[10px] text-muted">No upload. No account. Just your browser doing the work.</p>
            </div>
            <div className="absolute -bottom-5 -left-5 hidden items-center gap-2 rounded-xl border border-ink/5 bg-white px-3 py-2.5 shadow-lg sm:flex">
              <span className="grid size-7 place-items-center rounded-lg bg-sage text-forest"><ShieldCheck size={15} /></span>
              <span className="text-[10px] font-medium leading-tight text-ink">Your files never<br />leave your device</span>
            </div>
          </div>
        </div>
      </section>

      <section className="page-wrap py-16 md:py-20" id="tools">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow">A useful place to begin</p>
            <h2 className="section-title mt-3">The tools people reach for.</h2>
          </div>
          <Link className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:text-forest-dark" to="/tools">See all tools <ArrowRight size={15} /></Link>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {toolCategories[0].tools.slice(0, 4).map((tool) => <ToolCard key={tool.name} compact tool={tool} />)}
        </div>
      </section>

      <section className="bg-white/65 py-16 md:py-20">
        <div className="page-wrap">
          <div className="max-w-2xl">
            <p className="eyebrow">Thoughtful by default</p>
            <h2 className="section-title mt-3">Less friction. More peace of mind.</h2>
            <p className="mt-4 text-sm leading-7 text-muted">PDFly is an independent, open-source project built around a simple idea: everyday document tools should be useful, honest, and respectful of your privacy.</p>
          </div>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {[
              { icon: LockKeyhole, title: 'Private from the start', text: 'Supported tools run in your browser. Your document contents are not sent to PDFly servers.' },
              { icon: Sparkles, title: 'Free, without the fine print', text: 'No subscriptions, usage credits, mandatory accounts, or artificial daily limits.' },
              { icon: MousePointer2, title: 'Clear about what works', text: 'Tools are marked as available only when there is a real workflow behind them.' },
            ].map(({ icon: Icon, title, text }) => (
              <article className="rounded-2xl border border-ink/10 bg-white p-5" key={title}>
                <span className="grid size-10 place-items-center rounded-xl bg-sage text-forest"><Icon size={18} /></span>
                <h3 className="mt-4 text-sm font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-xs leading-6 text-muted">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="page-wrap py-16 md:py-20" id="catalog">
        <div className="max-w-2xl">
          <p className="eyebrow">The growing toolkit</p>
          <h2 className="section-title mt-3">Tools, grouped around your work.</h2>
          <p className="mt-4 text-sm leading-6 text-muted">Merge, Split, Extract, and Edit PDF are available now; other tools remain planned until their real workflows ship.</p>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {toolCategories.map((category) => {
            const Icon = category.icon;
            return (
              <article className="rounded-2xl border border-ink/10 bg-white/80 p-4" key={category.name}>
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-lg bg-sage text-forest"><Icon size={15} /></span>
                  <div><h3 className="text-xs font-semibold text-ink">{category.name}</h3><p className="mt-0.5 text-[10px] text-muted">{category.tools.length} tools</p></div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {category.tools.map((tool) => tool.href
                    ? <Link className="rounded-md bg-sage px-2 py-1 text-[9px] font-semibold text-forest hover:bg-forest hover:text-white" key={tool.name} to={tool.href}>{tool.name}</Link>
                    : <span className="rounded-md bg-paper px-2 py-1 text-[9px] text-muted" key={tool.name}>{tool.name} · planned</span>)}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="page-wrap grid gap-10 py-16 md:grid-cols-2 md:items-center md:py-20" id="privacy">
        <div>
          <p className="eyebrow">How it works</p>
          <h2 className="section-title mt-3">Your browser. Your documents.</h2>
          <div className="mt-6 space-y-4">
            {[
              ['Choose your files', 'Select PDFs from your device or drop them into a tool.'],
              ['Make your changes', 'The supported PDF engine processes your files locally in this browser.'],
              ['Save your result', 'Download the new PDF directly. Original files are left untouched.'],
            ].map(([title, text], index) => (
              <div className="flex gap-3" key={title}>
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sage text-[11px] font-semibold text-forest">{index + 1}</span>
                <div><h3 className="text-sm font-semibold text-ink">{title}</h3><p className="mt-1 text-xs leading-5 text-muted">{text}</p></div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl bg-forest p-7 text-white md:p-9">
          <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-white/55">Privacy, without the asterisk</p>
          <h3 className="mt-3 font-serif text-3xl leading-tight">We don't need your PDFs to help you with them.</h3>
          <p className="mt-4 text-sm leading-6 text-white/70">Merge, Split, Extract, and Edit use open-source code in your browser. There is no PDF upload endpoint, account, or analytics request containing document data.</p>
          <Link className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-white underline underline-offset-4" to="/tools">Explore available tools <ChevronRight size={14} /></Link>
        </div>
      </section>
    </>
  );
}

function ToolsPage() {
  const [search, setSearch] = useState('');
  const normalizedSearch = search.trim().toLowerCase();
  const filteredCategories = useMemo(() => toolCategories
    .map((category) => ({
      ...category,
      tools: category.tools.filter((tool) => !normalizedSearch
        || tool.name.toLowerCase().includes(normalizedSearch)
        || tool.description.toLowerCase().includes(normalizedSearch)),
    }))
    .filter((category) => category.tools.length), [normalizedSearch]);

  return (
    <main className="page-wrap min-h-[65vh] py-12 md:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">The PDFly toolkit</p>
        <h1 className="section-title mt-3">Tools for the work in front of you.</h1>
        <p className="mt-4 text-sm leading-6 text-muted">Merge, Split, Extract, and Edit PDF are ready to use today; other tools are clearly marked as planned while they are being built.</p>
      </div>
      <label className="mt-7 flex max-w-lg items-center gap-3 rounded-xl border border-ink/10 bg-white px-4 py-3 text-muted focus-within:border-forest/40 focus-within:ring-2 focus-within:ring-forest/10">
        <span aria-hidden="true" className="text-sm">⌕</span>
        <input aria-label="Search PDF tools" className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted/70" onChange={(event) => setSearch(event.currentTarget.value)} placeholder="Search PDF tools..." value={search} />
      </label>
      <div className="mt-10 space-y-11">
        {filteredCategories.map((category) => {
          const Icon = category.icon;
          return (
            <section aria-label={category.name} key={category.name}>
              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-xl bg-sage text-forest"><Icon size={17} /></span>
                <div><h2 className="text-base font-semibold text-ink">{category.name}</h2><p className="mt-0.5 text-xs text-muted">{category.description}</p></div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {category.tools.map((tool) => <ToolCard key={tool.name} tool={tool} />)}
              </div>
            </section>
          );
        })}
        {!filteredCategories.length && <p className="rounded-xl border border-dashed border-ink/15 p-8 text-center text-sm text-muted">No tools match “{search}”. Try a different search.</p>}
      </div>
    </main>
  );
}

function NotFound() {
  return <main className="page-wrap grid min-h-[60vh] place-content-center text-center"><h1 className="section-title">That page wandered off.</h1><Link className="mt-4 text-sm font-semibold text-forest" to="/">Back to PDFly</Link></main>;
}

function InfoPage({ title, eyebrow, children }: { title: string; eyebrow: string; children: ReactNode }) {
  return (
    <main className="page-wrap min-h-[65vh] py-12 md:py-16">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="section-title mt-3">{title}</h1>
      <div className="mt-7 max-w-3xl space-y-4 text-sm leading-7 text-muted">{children}</div>
    </main>
  );
}

export default function App() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/tools" element={<ToolsPage />} />
        <Route path="/tools/merge" element={<Suspense fallback={<main className="page-wrap min-h-[65vh] py-16 text-sm text-muted">Loading the PDF workspace…</main>}><MergeWorkspace /></Suspense>} />
        <Route path="/tools/split" element={<Suspense fallback={<main className="page-wrap min-h-[65vh] py-16 text-sm text-muted">Loading the Split PDF workspace…</main>}><SplitWorkspace /></Suspense>} />
        <Route path="/tools/extract" element={<Suspense fallback={<main className="page-wrap min-h-[65vh] py-16 text-sm text-muted">Loading the Extract PDF workspace…</main>}><ExtractWorkspace /></Suspense>} />
        <Route path="/tools/edit" element={<Suspense fallback={<main className="page-wrap min-h-[65vh] py-16 text-sm text-muted">Loading the PDF Edit workspace…</main>}><EditWorkspace /></Suspense>} />
        <Route path="/privacy" element={<InfoPage eyebrow="The short version" title="Privacy, by design"><p>The Merge, Split, Extract, and Edit PDF workflows process files in your browser. PDFly has no document upload endpoint, analytics integration, account system, or server-side PDF processor.</p><p>Selected documents are held in browser memory while you work. Each tool creates a new output file, leaves originals unchanged, and releases temporary browser resources when possible. Closing or refreshing the tab discards in-memory state.</p><p>Encrypted, damaged, unusual, or very large PDFs may fail. Other tools shown in the catalog are planned and have no processing flow yet. The full policy is in <code className="rounded bg-paper px-1.5 py-0.5 text-xs text-ink">PRIVACY.md</code> in the source distribution.</p></InfoPage>} />
        <Route path="/license" element={<InfoPage eyebrow="Open source" title="GNU AGPL-3.0-or-later License"><p>PDFly is free software licensed under the GNU Affero General Public License, version 3 or (at your option) any later version. You may use, study, modify, and share it under those terms.</p><p>Copyright © 2026 PDFly contributors. PDFly is provided without warranty. The complete license is included as <code className="rounded bg-paper px-1.5 py-0.5 text-xs text-ink">LICENSE</code> in the source distribution and at <a className="font-medium text-forest underline" href="https://www.gnu.org/licenses/agpl-3.0.html" rel="noreferrer" target="_blank">gnu.org/licenses/agpl-3.0.html</a>.</p><p>PDF text editing uses MuPDF.js, also licensed under AGPL-3.0-or-later. See the source distribution for the corresponding source and notices.</p></InfoPage>} />
        <Route path="/docs" element={<InfoPage eyebrow="Get started" title="PDFly documentation"><p>Run the development server with <code className="rounded bg-paper px-1.5 py-0.5 text-xs text-ink">npm install</code> and <code className="rounded bg-paper px-1.5 py-0.5 text-xs text-ink">npm run dev</code>. Choose Merge PDF to combine and arrange pages, Split PDF to create multiple outputs from page ranges or groups, Extract PDF pages to select visual page previews for one new document, or Edit PDF to replace supported existing text lines and add separate text, image, rectangle, ellipse, or line overlays.</p><p>Existing-text edits remove original glyphs with MuPDF redaction before writing replacement text. They are limited to selectable text on unrotated, uncropped pages; overlay tools do not change existing content. The searchable tool catalog marks tools that are not implemented as Planned. Project architecture, implementation status, feature matrix, decisions, and roadmap are maintained in the repository's README and docs directory.</p><p>PDFly has not yet been published to a public GitHub repository; project and contribution links will be added when one exists.</p></InfoPage>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <SiteFooter />
    </div>
  );
}
