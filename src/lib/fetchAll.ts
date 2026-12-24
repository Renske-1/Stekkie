type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string; code?: string } | null }>;

/** Haalt alle rijen op, ook als het er meer zijn dan Supabase in één keer geeft (1000). Sorteer op een vaste kolom. */
export async function fetchAll<T>(page: (from: number, to: number) => Page<T>, size = 1000): Promise<{ data: T[]; error: { message: string; code?: string } | null }> {
  const rows: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error) return { data: rows, error };
    rows.push(...(data ?? []));
    if (!data || data.length < size) return { data: rows, error: null };
  }
}
