import './styles/index.css';
import { initRouter } from './router.js';

function triggerKatex() {
  if (typeof renderMathInElement === 'function') {
    renderMathInElement(document.body, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '\\(', right: '\\)', display: false }
      ],
      throwOnError: false
    });
  }
}

// Expose globally so router can call it after page renders
window._renderMath = triggerKatex;

document.addEventListener('DOMContentLoaded', () => {
  initRouter();
});
