import { describe, expect, it } from 'vitest';
import { defineCpp } from '../../lib/cpp';

describe('defineCpp', () => {
  it('strips marks and maps them to 1-based line numbers', () => {
    const prog = defineCpp(
      'test-basic',
      'test.cpp',
      String.raw`
#include <iostream>
int main() { //@main
    return 0; //@ret
}
`,
    );
    expect(prog.lines).toHaveLength(4);
    expect(prog.line('main')).toBe(2);
    expect(prog.line('ret')).toBe(3);
    expect(prog.source).not.toContain('//@');
  });

  it('throws on duplicate marks', () => {
    expect(() =>
      defineCpp(
        'test-dup',
        'dup.cpp',
        String.raw`
int a = 1; //@same
int b = 2; //@same
`,
      ),
    ).toThrow(/Duplicate mark/);
  });

  it('throws on unknown mark lookup', () => {
    const prog = defineCpp('test-miss', 'miss.cpp', 'int x = 0; //@ok');
    expect(() => prog.line('missing')).toThrow(/Unknown mark/);
  });

  it('substitutes params without changing line counts', () => {
    const p6 = defineCpp(
      'test-param',
      'param.cpp',
      'const int MAX = {{MAX}};\nint arr[MAX]; //@arr',
      { MAX: 6 },
    );
    const p10 = defineCpp(
      'test-param',
      'param.cpp',
      'const int MAX = {{MAX}};\nint arr[MAX]; //@arr',
      { MAX: 10 },
    );
    expect(p6.lines).toHaveLength(2);
    expect(p10.lines).toHaveLength(2);
    expect(p6.lines[0]).toBe('const int MAX = 6;');
    expect(p10.lines[0]).toBe('const int MAX = 10;');
    expect(p6.line('arr')).toBe(2);
    expect(p10.line('arr')).toBe(2);
  });
});
