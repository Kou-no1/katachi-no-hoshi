import { svgEscape as esc } from '../geometry/diagram';
import { mathMarkup } from './answers';

// Typeset short mathematical spans within Japanese sentences. The surrounding text stays selectable
// and available to the same furigana observer as the rest of the worksheet.
const span =
  /(?:√\s*\d+|\d+(?:\.\d+)?|π)(?:\s*\/\s*(?:√\s*\d+|\d+(?:\.\d+)?|π))|√\s*\d+|[A-Za-zα-ω]\^\([0-9]+\/[1-9][0-9]*\)|[A-Za-zα-ω0-9]+[²³]|∫₀ᵃ|∫|(?:sin|cos|tan)(?=\s*[A-Za-zα-ω0-9])/gu;
export function typeset(sentence: string): string {
  let result = '',
    from = 0;
  for (const m of sentence.matchAll(span)) {
    result += esc(sentence.slice(from, m.index));
    from = m.index + m[0].length;
    const text = m[0],
      math = (s: string) => '<math xmlns="http://www.w3.org/1998/Math/MathML">' + s + '</math>';
    if (text === '∫₀ᵃ') result += math('<msubsup><mo>∫</mo><mn>0</mn><mi>a</mi></msubsup>');
    else if (text === '∫') result += math('<mo>∫</mo>');
    else if (['sin', 'cos', 'tan'].includes(text))
      result += math('<mi mathvariant="normal">' + text + '</mi>');
    else if (/[²³]$/.test(text)) {
      const base = text.slice(0, -1),
        tag = /^\d+$/.test(base) ? 'mn' : 'mi';
      result += math(
        '<msup><' +
          tag +
          '>' +
          esc(base) +
          '</' +
          tag +
          '><mn>' +
          (text.endsWith('²') ? '2' : '3') +
          '</mn></msup>'
      );
    } else if (text.includes('^(')) {
      const [n, d] = text.slice(3, -1).split('/');
      result += math(
        '<msup><mi>' + text[0] + '</mi><mfrac><mn>' + n + '</mn><mn>' + d + '</mn></mfrac></msup>'
      );
    } else result += mathMarkup(text) || esc(text);
  }
  return result + esc(sentence.slice(from));
}
