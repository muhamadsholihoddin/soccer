import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Search, X, ArrowUpRight } from 'lucide-react';
import {
  GlossaryCategory,
  STEM_GLOSSARY
} from '../data/stemContent';

type FilterOption = 'Semua' | GlossaryCategory;

const CATEGORIES: FilterOption[] = [
  'Semua',
  'Fisika & Kinematika',
  'Biomekanika & Rekayasa',
  'Teknik Sepak Bola'
];

interface GlossaryDrawerProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}

export const GlossaryDrawer: React.FC<GlossaryDrawerProps> = ({
  isOpen,
  onOpen,
  onClose
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] =
    useState<FilterOption>('Semua');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 60);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
    };
  }, [isOpen, onClose]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STEM_GLOSSARY.filter((entry) => {
      const matchesCat =
        selectedCategory === 'Semua' || entry.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q) ||
        entry.application.toLowerCase().includes(q) ||
        (entry.symbol && entry.symbol.toLowerCase().includes(q)) ||
        (entry.formula && entry.formula.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedCategory]);

  return (
    <>
      {/* End-of-Page Interactive Glossary Callout Band */}
      <section
        id="glosarium"
        className="py-10 border-t border-slate-200 bg-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-sky-700 tracking-wide">
                Referensi Cepat Terminologi
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 mt-1 text-balance">
                Glosarium Istilah Fisika, Biomekanika &amp; Teknik Sepak Bola
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Telusuri definisi, simbol besaran, rumus ringkas, serta keterkaitan {STEM_GLOSSARY.length} istilah inti yang dipakai di laboratorium simulasi dan game Turbo Pitch Chase.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpen}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Buka Glosarium Interaktif</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Slide-Over Interactive Glossary Drawer */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="glossary-drawer-title"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] transition-opacity"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <div className="relative z-10 w-full max-w-2xl bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col">
            {/* Drawer Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-sky-700">
                  Kamus Mini STEM Pitch Lab · {STEM_GLOSSARY.length} Istilah
                </div>
                <h2
                  id="glossary-drawer-title"
                  className="font-display text-xl font-semibold text-slate-900 mt-0.5"
                >
                  Glosarium Fisika &amp; Teknik Olahraga
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup glosarium"
                className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search & Category Filter Bar */}
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-slate-50 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari istilah, simbol (Δt, v₀), atau rumus..."
                  aria-label="Cari istilah di glosarium"
                  className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-sky-600"
                />
              </div>

              <div
                role="tablist"
                aria-label="Filter kategori glosarium"
                className="flex flex-wrap items-center gap-1.5"
              >
                {CATEGORIES.map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(category)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-sky-700 text-white'
                          : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Glossary Entries */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-2 divide-y divide-slate-200">
              {filteredEntries.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-semibold text-slate-900">
                    Istilah tidak ditemukan
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('Semua');
                    }}
                    className="mt-4 px-4 py-2 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors cursor-pointer"
                  >
                    Tampilkan Semua Istilah
                  </button>
                </div>
              ) : (
                filteredEntries.map((entry) => (
                  <article key={entry.id} className="py-4 space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        {entry.term}
                      </h3>
                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <span>{entry.category}</span>
                        {entry.symbol && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-slate-700 font-medium">
                              {entry.symbol}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {entry.formula && (
                      <div className="font-mono tabular-nums text-xs text-sky-800 bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 w-fit">
                        {entry.formula}
                      </div>
                    )}

                    <p className="text-sm text-slate-700 leading-relaxed">
                      {entry.definition}
                    </p>

                    <p className="text-xs text-slate-500 leading-relaxed">
                      <span className="font-semibold text-slate-700">
                        Keterkaitan Praktikum:{' '}
                      </span>
                      {entry.application}
                    </p>
                  </article>
                ))
              )}
            </div>

            {/* Drawer Footer */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-4 text-xs text-slate-600">
              <span className="font-mono tabular-nums">
                Menampilkan {filteredEntries.length} dari {STEM_GLOSSARY.length} istilah
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                Selesai Membaca
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
