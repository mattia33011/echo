export type ExpressionKind = 'inline' | 'variable' | 'link';

export interface Expression {
  kind: ExpressionKind;
  /** What is between the braces, e.g. `user.firstname`. */
  name: string;
  source: string;
  start: number;
  end: number;
}

// [(${x})] or [[${x}]] | ${x} | @{x}. Inline forms come first so they win over the inner ${x}.
const EXPRESSION =
  /\[\(\$\{([\s\S]*?)\}\)\]|\[\[\$\{([\s\S]*?)\}\]\]|\$\{([\s\S]*?)\}|@\{([\s\S]*?)\}/g;

export function findExpressions(text: string): Expression[] {
  return Array.from(text.matchAll(EXPRESSION), (match) => {
    const [source, unescaped, escaped, variable, link] = match;
    const inline = unescaped ?? escaped;
    return {
      kind: inline !== undefined ? 'inline' : variable !== undefined ? 'variable' : 'link',
      name: (inline ?? variable ?? link).trim(),
      source,
      start: match.index,
      end: match.index + source.length,
    };
  });
}
