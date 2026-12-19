export type TokenKind =
  | 'comment'
  | 'preproc'
  | 'string'
  | 'number'
  | 'keyword'
  | 'type'
  | 'fn'
  | 'plain';

export interface CppToken {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set([
  'int',
  'bool',
  'void',
  'return',
  'if',
  'else',
  'for',
  'while',
  'do',
  'break',
  'continue',
  'struct',
  'class',
  'new',
  'delete',
  'nullptr',
  'true',
  'false',
  'const',
  'auto',
  'using',
  'namespace',
  'public',
  'private',
  'char',
  'long',
  'double',
  'float',
]);

const TYPES = new Set([
  'vector',
  'map',
  'queue',
  'string',
  'cout',
  'cin',
  'endl',
  'Node',
  'std',
  'size_t',
]);

const TOKEN_RE =
  /(\/\/.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/gm;

const lineCache = new Map<string, CppToken[][]>();

function tokenizeSingleLine(line: string): CppToken[] {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('#')) {
    return [{ kind: 'preproc', text: line }];
  }

  const tokens: CppToken[] = [];
  let lastIndex = 0;
  TOKEN_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TOKEN_RE.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'plain', text: line.slice(lastIndex, match.index) });
    }

    const [full, comment, str, num, ident] = match;
    if (comment !== undefined) {
      tokens.push({ kind: 'comment', text: full });
    } else if (str !== undefined) {
      tokens.push({ kind: 'string', text: full });
    } else if (num !== undefined) {
      tokens.push({ kind: 'number', text: full });
    } else if (ident !== undefined) {
      if (KEYWORDS.has(ident)) {
        tokens.push({ kind: 'keyword', text: full });
      } else if (TYPES.has(ident)) {
        tokens.push({ kind: 'type', text: full });
      } else {
        const after = line.slice(match.index + full.length);
        if (/^\s*\(/.test(after)) {
          tokens.push({ kind: 'fn', text: full });
        } else {
          tokens.push({ kind: 'plain', text: full });
        }
      }
    }

    lastIndex = match.index + full.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ kind: 'plain', text: line.slice(lastIndex) });
  }

  return tokens.length > 0 ? tokens : [{ kind: 'plain', text: '' }];
}

export function tokenizeProgram(programId: string, lines: readonly string[]): CppToken[][] {
  const cached = lineCache.get(programId);
  if (cached) return cached;
  const parsed = lines.map(tokenizeSingleLine);
  lineCache.set(programId, parsed);
  return parsed;
}
