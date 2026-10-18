"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { searchAll, type SearchResult } from "@/app/dashboard/search/actions";

const OPEN_EVENT = "mijnhuisje:open-search";

export default function CommandPalette() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [pending, startTransition] = useTransition();

  function open() {
    setQuery("");
    setResults([]);
    dialogRef.current?.showModal();
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function close() {
    dialogRef.current?.close();
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_EVENT, open);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_EVENT, open);
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function handleChange(value: string) {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 2) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(() => {
      startTransition(async () => {
        const r = await searchAll(value);
        setResults(r);
      });
    }, 200);
  }

  function handleDialogClick(e: React.MouseEvent<HTMLDialogElement>) {
    if (e.target === dialogRef.current) close();
  }

  const grouped = new Map<string, SearchResult[]>();
  for (const r of results) {
    const list = grouped.get(r.category) ?? [];
    list.push(r);
    grouped.set(r.category, list);
  }

  return (
    <dialog
      ref={dialogRef}
      onClick={handleDialogClick}
      onClose={() => {
        setQuery("");
        setResults([]);
      }}
      className="m-auto w-full max-w-lg rounded-2xl bg-surface-solid p-0 text-foreground shadow-xl backdrop:bg-black/40"
    >
      <div className="flex flex-col">
        <input
          ref={inputRef}
          type="text"
          aria-label="Zoeken"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Zoeken... (bv. een aankoop, kostenpost of klus)"
          className="border-b border-border bg-transparent px-4 py-3 text-sm outline-none"
        />
        <div className="max-h-80 overflow-y-auto p-2">
          {query.trim().length < 2 ? (
            <p className="px-2 py-4 text-sm text-muted">Typ minimaal 2 tekens om te zoeken.</p>
          ) : pending ? (
            <p className="px-2 py-4 text-sm text-muted">Zoeken…</p>
          ) : results.length === 0 ? (
            <p className="px-2 py-4 text-sm text-muted">Niets gevonden voor &quot;{query}&quot;.</p>
          ) : (
            [...grouped.entries()].map(([category, items]) => (
              <div key={category} className="mb-2">
                <p className="px-2 py-1 text-xs font-semibold tracking-wide text-muted uppercase">
                  {category}
                </p>
                {items.map((r, i) => (
                  <Link
                    key={`${category}-${i}`}
                    href={r.href}
                    onClick={close}
                    className="block truncate rounded-lg px-2 py-2 text-sm hover:bg-black/5"
                  >
                    {r.label}
                  </Link>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </dialog>
  );
}
