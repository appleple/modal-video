const assert = require('assert');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<!DOCTYPE html><body></body>', { url: 'https://example.com/page/' });
global.window = dom.window;
global.document = dom.window.document;
global.CustomEvent = dom.window.CustomEvent;

const ModalVideo = require('../src/index');

/** ボタンを押してモーダルを開き、iframe の src を返す（開かなかったときは null） */
const open = (attributes, options) => {
  const button = document.createElement('button');
  Object.keys(attributes).forEach(name => button.setAttribute(name, attributes[name]));
  document.body.appendChild(button);
  new ModalVideo([button], options);
  button.click();
  const iframe = document.querySelector('iframe');
  return iframe && iframe.getAttribute('src');
};

describe('ModalVideo', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('動画の ID・URL を指定して開ける', () => {
    it('YouTube', () => {
      assert(/^\/\/www\.youtube\.com\/embed\/abc_-123\?autoplay=1&cc_load_policy=1&/.test(open({ 'data-video-id': 'abc_-123' })));
    });

    it('Vimeo', () => {
      assert(/^\/\/player\.vimeo\.com\/video\/202177974\?/.test(open({ 'data-video-id': '202177974', 'data-channel': 'vimeo' })));
    });

    ['https://example.com/v?a=1&b=2', '/media/movie.mp4', 'movie.mp4', '//example.com/movie.mp4'].forEach((url) => {
      it(`data-video-url: ${url}`, () => {
        assert.strictEqual(open({ 'data-video-url': url }), url);
      });

      it(`url オプション: ${url}`, () => {
        assert.strictEqual(open({}, { channel: 'custom', url }), url);
      });
    });
  });

  describe('属性の値を HTML として解釈しない', () => {
    [
      { 'data-video-id': 'x"></iframe><i id="added"></i>' },
      { 'data-video-url': 'https://example.com/"></iframe><i id="added"></i>' },
      { 'data-video-id': 'x" title="added' },
      { 'data-video-url': 'https://example.com/" title="added' },
    ].forEach((attributes) => {
      it(JSON.stringify(attributes), () => {
        assert(open(attributes));
        assert.strictEqual(document.querySelector('#added'), null);
        assert.strictEqual(document.querySelector('iframe').hasAttribute('title'), false);
      });
    });

    it('文字参照の形の値は、復号せずにそのまま使う', () => {
      const url = 'https://example.com/?a=1&amp;b=2';
      assert.strictEqual(open({ 'data-video-url': url }), url);
    });
  });

  describe('http(s) 以外の URL は開かない', () => {
    ['javascript:void(0)', ' java\nscript:void(0)', 'data:text/html,test', 'http://['].forEach((url) => {
      it(JSON.stringify(url), () => {
        assert.strictEqual(open({ 'data-video-url': url }), null);
      });
    });
  });

  it('開いたあとに属性を書き換えても、書き換えた値で開ける', () => {
    const button = document.createElement('button');
    button.setAttribute('data-video-url', 'https://example.com/1');
    document.body.appendChild(button);
    new ModalVideo([button]);
    button.setAttribute('data-video-url', 'https://example.com/2?a=1&b=2');
    button.click();
    assert.strictEqual(document.querySelector('iframe').getAttribute('src'), 'https://example.com/2?a=1&b=2');
  });

  it('コンソールへ何も出力しない', () => {
    const original = console.log;
    const logs = [];
    console.log = (...args) => logs.push(args);
    try {
      open({ 'data-video-id': 'abc' });
    } finally {
      console.log = original;
    }
    assert.deepStrictEqual(logs, []);
  });
});
