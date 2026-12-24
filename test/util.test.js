import { afterEach, describe, expect, it, vi } from 'vitest';
import { addClass, append, escapeHtml, getUniqId, isHttpUrl, remove, triggerEvent } from '../src/lib/util.js';

afterEach(() => {
  document.body.innerHTML = '';
});

it('append は、HTML に含まれるすべての要素を順に追加する', () => {
  append(document.body, '<i></i> text <b></b>');
  expect(document.body.innerHTML).toBe('<i></i><b></b>');
});

it('remove は、要素を取り除き、すでに無い要素では何もしない', () => {
  document.body.innerHTML = '<i></i>';
  const element = document.querySelector('i');
  remove(element);
  expect(document.body.innerHTML).toBe('');
  expect(() => remove(element)).not.toThrow();
  expect(() => remove(null)).not.toThrow();
});

it('addClass は、元のクラスを残して追加する', () => {
  document.body.className = 'a';
  addClass(document.body, 'b');
  expect(document.body.className).toBe('a b');
  document.body.removeAttribute('class');
});

it('getUniqId は、呼び出すたびに違う値を返す', () => {
  const ids = Array.from({ length: 100 }, getUniqId);
  expect(new Set(ids).size).toBe(100);
  ids.forEach((id) => expect(id).toMatch(/^[0-9A-Z]+$/));
});

it('triggerEvent は、取り消せるイベントを発生させる', () => {
  const listener = vi.fn();
  document.body.addEventListener('click', listener, { once: true });
  triggerEvent(document.body, 'click');
  expect(listener).toHaveBeenCalledOnce();
  expect(listener.mock.calls[0][0].cancelable).toBe(true);
});

it('escapeHtml は、同じ記号が何度あってもすべて置き換える', () => {
  expect(escapeHtml('<a b="&">&"')).toBe('&lt;a b=&quot;&amp;&quot;&gt;&amp;&quot;');
  expect(escapeHtml(1)).toBe('1');
});

describe('isHttpUrl', () => {
  it.each([
    ['https://example.com/', true],
    ['http://example.com/', true],
    ['//example.com/', true],
    ['/movie.mp4', true],
    ['data:text/html,test', false],
    ['mailto:a@example.com', false]
  ])('%s: %s', (url, expected) => {
    expect(isHttpUrl(url)).toBe(expected);
  });
});
