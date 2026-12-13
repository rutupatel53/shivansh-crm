/* Adapted from https://github.com/Paul-Taiwo/openlisten/blob/main/packages/sources/src/text/keywordFinder.ts
MIT License

Copyright (c) 2026 Paul Adedokun

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const REGEX_SPECIALS = /[.*+?^${}()|[\]\\]/g;

export function keywordFinder(keywords: string[]): (text: string) => string[] {
  const terms = [
    ...new Set(keywords.map((term) => term.trim()).filter(Boolean)),
  ];
  if (terms.length === 0) return () => [];
  const byLowercase = new Map(terms.map((term) => [term.toLowerCase(), term]));
  const alternatives = terms
    .map((term) => term.replace(REGEX_SPECIALS, '\\$&'))
    .join('|');
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${alternatives})(?![\\p{L}\\p{N}])`,
    'giu',
  );
  return (text) => [
    ...new Set(
      [...text.matchAll(pattern)].flatMap(([found]) => {
        const term = byLowercase.get(found.toLowerCase());
        return term === undefined ? [] : [term];
      }),
    ),
  ];
}
