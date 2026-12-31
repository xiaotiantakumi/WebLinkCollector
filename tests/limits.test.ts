import { describe, expect, test } from 'bun:test';
import { ReadableStream } from 'stream/web';
import { TextEncoder } from 'util';
import { readTextWithLimit } from '../src/fetcher';
import { assertHtmlDepth, MAX_HTML_DEPTH } from '../src/limits';
import { extractLinksFromHtml } from '../src/parser';

const nested = (depth: number): string =>
  `${'<div>'.repeat(depth)}<a href="/x">x</a>${'</div>'.repeat(depth)}`;

describe('page limits', () => {
  test('accepts ordinary nesting and unclosed list items', () => {
    expect(() => assertHtmlDepth(nested(100))).not.toThrow();
    expect(() => assertHtmlDepth(`<ul>${'<li>a'.repeat(5000)}</ul>`)).not.toThrow();
    expect(extractLinksFromHtml(nested(100), 'https://test.com').size).toBe(1);
  });

  test('rejects nesting over the limit', () => {
    expect(() => extractLinksFromHtml(nested(MAX_HTML_DEPTH + 1), 'https://test.com')).toThrow();
  });

  test('stops early on extremely deep pages', () => {
    const start = Date.now();
    expect(() => assertHtmlDepth(nested(100000))).toThrow();
    expect(Date.now() - start).toBeLessThan(2000);
  });

  test('gives up on bodies over the size limit and keeps multibyte text intact', async () => {
    expect(await readTextWithLimit(new Response('a'.repeat(1001)), 1000)).toBeNull();
    // 3 バイト文字がチャンクの境目で分かれても壊れないこと
    const bytes = new TextEncoder().encode('あい');
    const split = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, 2));
        controller.enqueue(bytes.slice(2));
        controller.close();
      },
    });
    expect(await readTextWithLimit(new Response(split), 1000)).toBe('あい');
  });
});
