export interface CodeProgram {
  id: string;
  fileName: string;
  lines: string[];
  source: string;
  marks: Record<string, number>;
  line(mark: string): number;
}

const MARK_RE = /\s*\/\/@([A-Za-z][\w-]*)\s*$/;
const PARAM_RE = /\{\{([A-Za-z_][\w]*)\}\}/g;
const programCache = new Map<string, CodeProgram>();

export function defineCpp(
  id: string,
  fileName: string,
  raw: string,
  params?: Record<string, string | number>,
): CodeProgram {
  const cacheKey = params ? `${id}:${JSON.stringify(params)}` : id;
  const cached = programCache.get(cacheKey);
  if (cached) return cached;

  let text = raw.replace(/^\r?\n/, '').replace(/\r?\n$/, '');
  if (params) {
    text = text.replace(PARAM_RE, (match, key: string) => {
      if (Object.prototype.hasOwnProperty.call(params, key)) {
        return String(params[key]);
      }
      return match;
    });
  }

  const rawLines = text.split(/\r?\n/);
  const lines: string[] = [];
  const marks: Record<string, number> = {};

  for (let i = 0; i < rawLines.length; i++) {
    const lineText = rawLines[i];
    const match = MARK_RE.exec(lineText);
    if (match) {
      const markName = match[1];
      if (Object.prototype.hasOwnProperty.call(marks, markName)) {
        throw new Error(`Duplicate mark "${markName}" in ${id}`);
      }
      marks[markName] = i + 1;
      lines.push(lineText.slice(0, match.index));
    } else {
      lines.push(lineText);
    }
  }

  const program: CodeProgram = {
    id,
    fileName,
    lines,
    source: lines.join('\n'),
    marks,
    line(mark: string): number {
      const lineNum = marks[mark];
      if (lineNum === undefined) {
        throw new Error(`Unknown mark ${mark} in ${id}`);
      }
      return lineNum;
    },
  };

  programCache.set(cacheKey, program);
  return program;
}
