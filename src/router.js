import { renderHome } from './pages/home.js';
import { renderCases } from './pages/cases.js';
import { renderSandbox } from './pages/sandbox.js';
import { renderAvogadro } from './pages/avogadro.js';

const routes = {
  '/': renderHome,
  '/cases': renderCases,
  '/sandbox': renderSandbox,
  '/avogadro': renderAvogadro,
};

export function initRouter() {
  const appElement = document.getElementById('app');

  const navigate = () => {
    let path = window.location.hash.slice(1);
    if (!path || path === '') path = '/';

    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === '#' + path) {
        link.classList.add('active');
      }
    });

    appElement.innerHTML = '';
    const pageWrapper = document.createElement('div');
    pageWrapper.className = 'page active container';
    appElement.appendChild(pageWrapper);

    const renderFunc = routes[path] || routes['/'];
    renderFunc(pageWrapper);

    // Render math after DOM is populated
    requestAnimationFrame(() => {
      if (window._renderMath) window._renderMath();
    });

    // Scroll to top
    window.scrollTo(0, 0);
  };

  window.addEventListener('hashchange', navigate);
  navigate();
}
