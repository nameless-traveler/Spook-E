import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';

if (typeof HTMLCanvasElement !== 'undefined') {
  // jsdom has no canvas; scares must still run (and end) without one.
  HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
}
if (typeof HTMLMediaElement !== 'undefined') {
  HTMLMediaElement.prototype.play = function play() {
    return Promise.resolve();
  };
  HTMLMediaElement.prototype.pause = function pause() {};
}
