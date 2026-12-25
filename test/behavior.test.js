import jquery from 'jquery';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ModalVideo from '../src/index.js';

const setup = (html, options) => {
  document.body.innerHTML = html;
  new ModalVideo('.btn', options);
  return document.querySelector('.btn');
};

const modal = () => document.querySelector('[role="dialog"]');
const source = () => document.querySelector('iframe').getAttribute('src');

const press = (which) => {
  const event = new Event('keydown', { cancelable: true });
  Object.defineProperty(event, 'which', { value: which });
  modal().dispatchEvent(event);
  return event;
};

describe('モーダルの開閉', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    // window の resize を監視したまま次のテストへ進まないように、閉じてから消す
    modal()?.click();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('a 要素から開くときは、ページを移動しない', () => {
    const link = setup('<a class="btn" href="#x" data-video-id="abc"></a>');
    const event = new MouseEvent('click', { cancelable: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(modal());
  });

  it('開けない URL のときは、リンクの動作を止めない', () => {
    const link = setup('<a class="btn" data-video-url="data:text/html,test"></a>');
    const event = new MouseEvent('click', { cancelable: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(modal()).toBeNull();
  });

  it('閉じるボタンを押すと、アニメーションのあとに消えて元のボタンへ戻る', () => {
    const button = setup('<button class="btn" data-video-id="abc"></button>', { animationSpeed: 100 });
    button.click();
    document.querySelector('.js-modal-video-dismiss-btn').click();
    expect(modal().classList.contains('modal-video-close')).toBe(true);
    vi.advanceTimersByTime(100);
    expect(modal()).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('Tab キーで、モーダルと閉じるボタンの間だけを移動する', () => {
    setup('<button class="btn" data-video-id="abc"></button>').click();
    expect(press(9).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(document.querySelector('.js-modal-video-dismiss-btn'));
    press(9);
    expect(document.activeElement).toBe(modal());
    expect(press(65).defaultPrevented).toBe(false);
  });

  it('画面より動画が高いときは、比率を保って幅を縮める', () => {
    setup('<button class="btn" data-video-id="abc"></button>').click();
    const inner = document.querySelector('.modal-video-inner');
    window.innerWidth = 1600;
    window.innerHeight = 450;
    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(10);
    expect(inner.style.maxWidth).toBe('800px');
    // 大きさが変わらなければ、要素を書き換えない
    const observer = new MutationObserver(() => {});
    observer.observe(inner, { attributes: true });
    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(10);
    expect(observer.takeRecords()).toHaveLength(0);
    window.innerWidth = 400;
    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(10);
    expect(inner.style.maxWidth).toBe('100%');
  });
});

describe('動画の URL', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('nocookie を指定すると、Cookie を使わない YouTube のドメインにする', () => {
    setup('<button class="btn" data-video-id="abc"></button>', { youtube: { nocookie: true } }).click();
    expect(source()).toBe('//www.youtube-nocookie.com/embed/abc?nocookie=true');
  });

  it('Facebook の動画を開く', () => {
    setup('<button class="btn" data-channel="facebook" data-video-id="1"></button>', { facebook: { a: 1 } }).click();
    expect(source()).toBe('//www.facebook.com/v2.10/plugins/video.php?href=https://www.facebook.com/facebook/videos/1&a=1');
  });
});

describe('対象とオプション', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('セレクターに一致するすべての要素から、それぞれの動画を開ける', () => {
    setup('<button class="btn" data-video-id="a"></button><button class="btn" data-video-id="b"></button>');
    document.querySelectorAll('.btn')[1].click();
    expect(document.querySelectorAll('iframe')).toHaveLength(1);
    expect(source()).toMatch(/embed\/b\?/);
  });

  it('data-channel を、オプションの channel より優先する', () => {
    setup('<button class="btn" data-channel="vimeo" data-video-id="1"></button>', { channel: 'youtube' }).click();
    expect(source()).toMatch(/^\/\/player\.vimeo\.com\/video\/1\?/);
  });

  it('対応していない channel なら、動画の URL を空にする', () => {
    setup('<button class="btn" data-video-id="1"></button>', { channel: 'unknown' }).click();
    expect(source()).toBe('');
  });

  it('クラス名・読み上げの文言・比率を変えられる', () => {
    const classNames = {
      modalVideo: 'm',
      modalVideoClose: 'm-close',
      modalVideoBody: 'm-body',
      modalVideoInner: 'm-inner',
      modalVideoIframeWrap: 'm-wrap',
      modalVideoCloseBtn: 'm-btn'
    };
    const aria = { openMessage: '動画を開きました', dismissBtnMessage: '閉じる' };
    setup('<button class="btn" data-video-id="1"></button>', { classNames, aria, ratio: '4:3' }).click();
    const button = document.querySelector('.m > .m-body > .m-inner > .m-wrap > .m-btn');
    expect(button.getAttribute('aria-label')).toBe('閉じる');
    expect(modal().getAttribute('aria-label')).toBe('動画を開きました');
    expect(document.querySelector('.m-wrap').style.paddingBottom).toBe('75%');
    modal().click();
    expect(modal().className).toBe('m m-close');
  });

  it.each([
    [undefined, 'true', true],
    [{ allowFullScreen: false, allowAutoplay: false }, 'false', false]
  ])('全画面と自動再生の許可: %j', (options, fullScreen, autoplay) => {
    setup('<button class="btn" data-video-id="1"></button>', options).click();
    const iframe = document.querySelector('iframe');
    expect(iframe.getAttribute('allowfullscreen')).toBe(fullScreen);
    expect(iframe.getAttribute('allow').includes('autoplay')).toBe(autoplay);
  });
});

describe('jQuery プラグイン', () => {
  afterEach(() => {
    delete window.jQuery;
    delete window.$;
    delete window.define;
    vi.resetModules();
    document.body.innerHTML = '';
  });

  it('modalVideo で動画を開けるようにし、jQuery オブジェクトを返す', async () => {
    window.jQuery = jquery;
    await import('../src/adaptor/jquery.js');
    document.body.innerHTML = '<button class="btn" data-video-id="abc"></button>';
    const button = jquery('.btn');
    expect(button.modalVideo({ allowAutoplay: false })).toBe(button);
    button[0].click();
    expect(modal()).not.toBeNull();
  });

  it('$ だけがあるページでも登録する', async () => {
    window.$ = Object.assign(() => {}, { fn: {} });
    await import('../src/adaptor/jquery.js');
    expect(window.$.fn.modalVideo).toBeTypeOf('function');
  });

  it('jQuery が無いページで読み込んでも、例外を投げない', async () => {
    const { default: applyJQuery } = await import('../src/adaptor/jquery.js');
    const jQuery = { fn: {} };
    applyJQuery(jQuery);
    expect(jQuery.fn.modalVideo).toBeTypeOf('function');
  });

  it('AMD では jquery への依存を宣言する', async () => {
    window.define = Object.assign(vi.fn(), { amd: true });
    await import('../src/adaptor/jquery.js');
    expect(window.define).toHaveBeenCalledWith(['jquery'], expect.any(Function));
  });
});
