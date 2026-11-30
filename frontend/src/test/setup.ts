import '@testing-library/jest-dom/vitest';

// O jsdom diz que o navegador e en-US; os testes de tela foram escritos em portugues.
// Os testes de ingles trocam o idioma com setLang('en').
localStorage.setItem('lumi.lang', 'pt');

// jsdom nao implementa ResizeObserver (usado pelo recharts) nem matchMedia (tema)
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as unknown as { ResizeObserver: typeof ResizeObserverStub }).ResizeObserver = ResizeObserverStub;

if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({ matches: false, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false }) as MediaQueryList;
}
