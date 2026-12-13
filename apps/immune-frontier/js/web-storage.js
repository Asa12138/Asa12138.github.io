// The MiniTool build substitutes its own storage adapter for this file.
window.FrontierStorage = {
  start: function (key, run) { run(); },
  getItem: function (key) { return window.localStorage.getItem(key); },
  setItem: function (key, data) { window.localStorage.setItem(key, data); }
};
