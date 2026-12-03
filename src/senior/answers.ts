import type { Answer } from './types';

type Expr = { text: string; args: Expr[] };
const node = (text: string, ...args: Expr[]): Expr => ({ text, args });
function parse(source: string): Expr {
  const compact = source
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[−–]/g, '-')
    .replace(/×|·/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/(^|[^\d.])\.(?=\d)/g, '$10.')
    .replace(/(\d)\.(?=$|[^\d.])/g, '$1.0')
    .trim();
  if (compact.length > 120) throw Error('length');
  const tokens = compact.match(/sqrt|pi|\d+(?:\.\d+)?|[^\s]/g) ?? [];
  let at = 0;
  function atom(): Expr {
    const t = tokens[at++];
    if (t === '(') {
      const e = sum();
      if (tokens[at++] !== ')') throw Error(')');
      return e;
    }
    if (t === 'sqrt') return node(t, atom());
    if (t === 'pi' || /^\d{1,10}(?:\.\d{1,10})?$/.test(t ?? '')) return node(t);
    throw Error('number');
  }
  function signed(): Expr {
    if (tokens[at] === '-' || tokens[at] === '+') {
      const sign = tokens[at++];
      const e = signed();
      return sign === '-' ? node('neg', e) : e;
    }
    const e = atom();
    if (tokens[at] !== '^') return e;
    at++;
    return node('^', e, signed());
  }
  function product(): Expr {
    let e = signed();
    while (at < tokens.length) {
      const t = tokens[at];
      if (t === '*' || t === '/') {
        at++;
        e = node(t, e, signed());
      } else if (t === '(' || t === 'sqrt' || t === 'pi') e = node('*', e, signed());
      else break;
    }
    return e;
  }
  function sum(): Expr {
    let e = product();
    while (tokens[at] === '+' || tokens[at] === '-') e = node(tokens[at++], e, product());
    return e;
  }
  const e = sum();
  if (at !== tokens.length) throw Error('trailing');
  return e;
}
// A term is coefficient × π^power × √radical, with square-free positive radical.
// Keep a quotient of polynomials so conjugate denominators compare by cross multiplication.
type Term = { power: number; radical: bigint; coefficient: bigint };
type Poly = Term[];
type Value = { n: Poly; d: Poly };
const integer = (x: bigint): Poly => (x === 0n ? [] : [{ power: 0, radical: 1n, coefficient: x }]);
function gcd(a: bigint, b: bigint): bigint {
  while (b) [a, b] = [b, a % b];
  return a;
}
function collect(terms: Poly): Poly {
  const p = new Map<string, Term>();
  for (const t of terms) {
    const key = t.power + ',' + t.radical;
    const coefficient = (p.get(key)?.coefficient ?? 0n) + t.coefficient;
    if (coefficient.toString().length > 180 || t.power > 60) throw Error('size');
    if (coefficient) p.set(key, { ...t, coefficient });
    else p.delete(key);
  }
  if (p.size > 32) throw Error('terms');
  return [...p.values()];
}
function times(a: Poly, b: Poly): Poly {
  return collect(
    a.flatMap((x) =>
      b.map((y) => {
        const g = gcd(x.radical, y.radical);
        return {
          power: x.power + y.power,
          radical: (x.radical / g) * (y.radical / g),
          coefficient: x.coefficient * y.coefficient * g,
        };
      })
    )
  );
}
const negative = (p: Poly) => p.map((t) => ({ ...t, coefficient: -t.coefficient }));
function value(n: Poly, d: Poly = integer(1n)): Value {
  if (!d.length) throw Error('zero denominator');
  return { n, d };
}
const constant = (p: Poly) =>
  !p.length
    ? 0n
    : p.length === 1 && p[0].power === 0 && p[0].radical === 1n
      ? p[0].coefficient
      : undefined;
function exact(e: Expr): Value {
  const [left, right] = e.args;
  if (!left) {
    if (e.text === 'pi') return value([{ power: 1, radical: 1n, coefficient: 1n }]);
    const [whole, decimal = ''] = e.text.split('.');
    return value(integer(BigInt(whole + decimal)), integer(10n ** BigInt(decimal.length)));
  }
  const a = exact(left);
  if (e.text === 'neg') return value(negative(a.n), a.d);
  if (e.text === 'sqrt') {
    let n = constant(a.n),
      d = constant(a.d);
    if (n === undefined || d === undefined || n * d < 0n) throw Error('real rational radicand');
    if (n === 0n) return value([]);
    const g = gcd(n, d);
    n /= g;
    d /= g;
    let rad = n * d,
      outside = 1n;
    if (rad > 100000000n) throw Error('radicand');
    for (let k = 2n; k * k <= rad; k++)
      while (rad % (k * k) === 0n) {
        rad /= k * k;
        outside *= k;
      }
    return value([{ power: 0, radical: rad, coefficient: outside }], integer(d < 0n ? -d : d));
  }
  const b = exact(right);
  if (e.text === '*') return value(times(a.n, b.n), times(a.d, b.d));
  if (e.text === '/') return value(times(a.n, b.d), times(a.d, b.n));
  if (e.text === '^') {
    const n = constant(b.n),
      d = constant(b.d);
    if (
      n === undefined ||
      d === undefined ||
      n % d !== 0n ||
      n / d > 12n ||
      n / d < -12n ||
      (!a.n.length && n === 0n)
    )
      throw Error('exponent');
    const exponent = Number(n / d);
    let result = value(integer(1n));
    for (let i = 0; i < Math.abs(exponent); i++)
      result = value(times(result.n, a.n), times(result.d, a.d));
    return exponent < 0 ? value(result.d, result.n) : result;
  }
  const r = times(b.n, a.d);
  return value(collect([...times(a.n, b.d), ...(e.text === '-' ? negative(r) : r)]), times(a.d, b.d));
}
function equivalent(raw: string, expected: string): boolean {
  const a = exact(parse(raw)),
    b = exact(parse(expected));
  return !collect([...times(a.n, b.d), ...negative(times(b.n, a.d))]).length;
}
export function displayAnswer(answer: Answer): string {
  switch (answer.kind) {
    case 'proof':
      return answer.reference;
    case 'tuple':
      return '(' + answer.values.join(', ') + ')';
    case 'set':
      return '{' + answer.values.join(', ') + '}';
    case 'approx':
      return String(answer.value);
    default:
      return answer.value;
  }
}
export function matchesSenior(answer: Answer, raw: string): boolean {
  try {
    if (raw.length > 300 || !raw.trim() || answer.kind === 'proof') return false;
    if (answer.kind === 'choice') return raw === answer.value;
    if (answer.kind === 'scalar') return equivalent(raw, answer.value);
    if (answer.kind === 'approx') {
      const a = exact(parse(raw));
      const approx = (p: Poly) =>
        p.reduce(
          (s, t) => s + Number(t.coefficient) * Math.PI ** t.power * Math.sqrt(Number(t.radical)),
          0
        );
      const v = approx(a.n) / approx(a.d);
      return (
        Number.isFinite(v) &&
        Math.abs(v - answer.value) <=
          answer.tolerance + Number.EPSILON * Math.max(1, Math.abs(answer.value))
      );
    }
    let input = raw.normalize('NFKC').trim();
    const wrap = answer.kind === 'tuple' ? '()' : '{}';
    if (input.startsWith(wrap[0]) && input.endsWith(wrap[1])) input = input.slice(1, -1);
    const values = input.split(/[,、;]/).map((s) => s.trim());
    if (values.length !== answer.values.length) return false;
    if (answer.kind === 'tuple') return values.every((s, i) => equivalent(s, answer.values[i]));
    const pending = answer.values.slice();
    for (const v of values) {
      const i = pending.findIndex((s) => equivalent(v, s));
      if (i < 0) return false;
      pending.splice(i, 1);
    }
    return !pending.length;
  } catch {
    return false;
  }
}
function mathNode(e: Expr): string {
  const [a, b] = e.args;
  if (!a) return e.text === 'pi' ? '<mi>π</mi>' : '<mn>' + e.text + '</mn>';
  const op = (s: string) => '<mo>' + s + '</mo>';
  const fenced = (arg: Expr) => '<mrow>' + op('(') + mathNode(arg) + op(')') + '</mrow>';
  if (e.text === 'sqrt') return '<msqrt>' + mathNode(a) + '</msqrt>';
  if (e.text === '/') return '<mfrac>' + mathNode(a) + mathNode(b) + '</mfrac>';
  if (e.text === '^')
    return '<msup>' + (a.args.length ? fenced(a) : mathNode(a)) + mathNode(b) + '</msup>';
  if (e.text === 'neg')
    return '<mrow>' + op('−') + (a.args.length ? fenced(a) : mathNode(a)) + '</mrow>';
  const term = (arg: Expr) => (['+', '-'].includes(arg.text) ? fenced(arg) : mathNode(arg));
  return (
    '<mrow>' + term(a) + op(e.text === '*' ? '·' : e.text === '-' ? '−' : '+') + term(b) + '</mrow>'
  );
}
export function mathMarkup(expression: string): string {
  try {
    return '<math xmlns="http://www.w3.org/1998/Math/MathML">' + mathNode(parse(expression)) + '</math>';
  } catch {
    return '';
  }
}
