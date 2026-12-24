export const append = (element, string) => {
  const div = document.createElement('div');
  div.innerHTML = string;
  while (div.children.length > 0) {
    element.appendChild(div.children[0]);
  }
};

export const getUniqId = () => {
  return (Date.now().toString(36) + Math.random().toString(36).substr(2, 5)).toUpperCase();
};

export const remove = (element) => {
  if (element && element.parentNode) {
    element.parentNode.removeChild(element);
  }
};

export const addClass = (element, className) => {
  element.classList.add(className);
};

export const triggerEvent = (el, eventName) => {
  el.dispatchEvent(new CustomEvent(eventName, { cancelable: true }));
};

export const escapeHtml = (value) => {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};

// A relative URL has the protocol of the current page, which is also allowed (e.g. file: during development).
export const isHttpUrl = (url) => {
  const anchor = document.createElement('a');
  anchor.href = url;
  return ['http:', 'https:', window.location.protocol].indexOf(anchor.protocol) !== -1;
};
