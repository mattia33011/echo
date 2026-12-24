const EXPRESSION = /[$*]\{([^}]*)\}/g;
const EACH = /th:each\s*=\s*(["'])\s*([\w\s,]+?)\s*:/g;
const PATH = /(?<![\w.#'])[a-z_]\w*(?:\??\.\w+(?!\w*\())*(?!\w*\()/gi;
const KEYWORDS = new Set(
  'true false null and or not eq ne neq lt gt le ge div mod instanceof new T it'.split(' '),
);

/** The data a template needs, e.g. `order.number`: its variables, minus those of its own loops. */
export function findInputs(source: string): string[] {
  const local = new Set<string>();
  for (const [, , names] of source.matchAll(EACH)) {
    for (const name of names.split(',')) {
      local.add(name.trim());
      local.add(`${name.trim()}Stat`);
    }
  }
  const inputs = new Set<string>();
  for (const [, expression] of source.matchAll(EXPRESSION)) {
    const code = expression.replace(/'[^']*'|"[^"]*"/g, ' ');
    for (const [match] of code.matchAll(PATH)) {
      const path = match.replaceAll('?', '');
      if (!KEYWORDS.has(path) && !local.has(path.split('.')[0])) inputs.add(path);
    }
  }
  return [...inputs].sort();
}

export interface InputChanges {
  added: string[];
  removed: string[];
}

export function compareInputs(before: string, after: string): InputChanges {
  const old = findInputs(before);
  const current = findInputs(after);
  return {
    added: current.filter((name) => !old.includes(name)),
    removed: old.filter((name) => !current.includes(name)),
  };
}
