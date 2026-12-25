import ModalVideo from '../index.js';

const applyJQuery = (jQuery) => {
  jQuery.fn.modalVideo = function (settings) {
    new ModalVideo(this, settings);
    return this;
  };
};

if (typeof define === 'function' && define.amd) {
  define(['jquery'], applyJQuery);
} else {
  const jq = window.jQuery ? window.jQuery : window.$;
  if (typeof jq !== 'undefined') {
    applyJQuery(jq);
  }
}

export default applyJQuery;
