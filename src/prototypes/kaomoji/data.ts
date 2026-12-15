// Parses kaomoji.txt (imported as a raw string so kaomoji full of `\` and
// backticks need no escaping) into categories.
import raw from './kaomoji.txt?raw';

export interface Category {
  id: string;
  name: string;
  /** Lower-case search words (name + synonyms). */
  keywords: string;
  items: string[];
}

export function parseLibrary(text: string = raw): Category[] {
  const out: Category[] = [];
  let cur: Category | null = null;
  for (const line of text.split('\n')) {
    const t = line.trim();
    if (!t) continue;
    if (t.startsWith('@@ ')) {
      const [id, name, keywords = ''] = t.slice(3).split('|').map((s) => s.trim());
      cur = { id, name, keywords: `${name} ${keywords}`.toLowerCase(), items: [] };
      out.push(cur);
    } else if (cur && !cur.items.includes(t)) {
      cur.items.push(t);
    }
  }
  return out;
}
