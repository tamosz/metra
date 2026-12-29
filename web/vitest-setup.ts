// Grab jsdom localStorage instead of Node 22+ incomplete global stub.
const dom = (globalThis as any).jsdom;
if (dom) {
  Object.defineProperty(globalThis, 'localStorage', {
    value: dom.window.localStorage,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(globalThis, 'sessionStorage', {
    value: dom.window.sessionStorage,
    writable: true,
    configurable: true,
  });
}
