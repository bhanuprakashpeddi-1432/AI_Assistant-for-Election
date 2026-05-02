/**
 * @fileoverview Global test setup for vitest + jsdom.
 *
 * Provides polyfills and stubs for browser APIs that jsdom doesn't implement
 * (e.g., scrollIntoView, matchMedia) and imports jest-dom matchers.
 */
import '@testing-library/jest-dom';

// Polyfill scrollIntoView for jsdom
Element.prototype.scrollIntoView = Element.prototype.scrollIntoView || function () {};

// Polyfill matchMedia for jsdom
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}
