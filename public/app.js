// App shell: loads the enabled features, builds the navigation and shows one screen at a time.
import { api, OFFLINE_MESSAGE, onSignedOut } from './api.js';
import { FEATURES } from './features/config.js';
import { accountScreen } from './screens/account.js';
import { authScreen } from './screens/auth.js';
import { homeScreen } from './screens/home.js';
import { button, h, icon } from './ui.js';

const HOME_ICON = '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>';

const byId = (id) => document.getElementById(id);
const main = byId('main');
let features = [];
let user = null;
let notice = '';
let shownRoute = null;
let renderCount = 0;

const currentRoute = () => location.hash.replace(/^#\/?/, '');

function setUser(next, message = '') {
  user = next;
  notice = message;
  features.forEach((feature) => feature.screen.reset?.());
  history.replaceState(null, '', '#/');
  shownRoute = null;
  render();
}

function pickScreen(route) {
  if (!user) return authScreen(route === 'register', notice);
  if (route === 'account') return accountScreen;
  return features.find((feature) => feature.id === route)?.screen ?? homeScreen(features);
}

async function render() {
  const route = currentRoute();
  const screen = pickScreen(route);
  const view = h('div', { class: 'screen' });
  const actions = h('div', { class: 'action-bar' });
  const count = ++renderCount;
  // When refreshing the same screen, keep the old one visible until the new one is ready.
  const refresh = route === shownRoute;
  const show = () => {
    byId('view').replaceChildren(view);
    byId('actions').replaceChildren(actions);
    shownRoute = route;
  };

  byId('title').textContent = screen.title;
  byId('nav').hidden = !user;
  byId('account-link').hidden = !user || route === 'account';
  for (const link of byId('nav').children) {
    const active = route === link.dataset.route || (link.dataset.route === '' && !features.some((f) => f.id === route));
    link.toggleAttribute('aria-current', active && route !== 'account');
  }
  if (!refresh) {
    show();
    main.scrollTop = 0;
  }

  try {
    await screen.render({ view, actions, user, setUser, rerender: render });
  } catch (error) {
    view.replaceChildren(h('p', { class: 'card error', role: 'alert', text: error.message }));
    actions.replaceChildren(button('Try again', render, 'primary'));
  }
  if (refresh && count === renderCount) {
    const { scrollTop } = main;
    show();
    main.scrollTop = scrollTop;
  }
}

function buildNavigation() {
  const item = (route, label, shapes) =>
    h(
      'a',
      // Tapping the tab you are already on goes back to its list.
      { href: `#/${route}`, 'data-route': route, onclick: () => currentRoute() === route && render() },
      icon(shapes),
      h('span', { text: label }),
    );
  byId('nav').replaceChildren(
    item('', 'Home', HOME_ICON),
    ...features.map((feature) => item(feature.id, feature.screen.label, feature.screen.icon)),
  );
}

// Re-read data (and today's date) without throwing away anything the user is typing.
const refreshIfIdle = () => user && !document.querySelector('form') && render();

function showConnection() {
  byId('offline').textContent = OFFLINE_MESSAGE;
  byId('offline').hidden = navigator.onLine;
}

async function start() {
  showConnection();
  try {
    features = await Promise.all(
      FEATURES.map(async (id) => ({
        id,
        screen: (await import(`./features/${id}/screen.js`)).default,
        card: (await import(`./features/${id}/card.js`)).default,
      })),
    );
    user = (await api('account')).user;
  } catch {
    byId('view').replaceChildren(h('p', { class: 'card error', role: 'alert', text: OFFLINE_MESSAGE }));
    byId('actions').replaceChildren(h('div', { class: 'action-bar' }, button('Try again', () => location.reload(), 'primary')));
    return;
  }
  buildNavigation();
  onSignedOut((message) => user && setUser(null, message));
  addEventListener('hashchange', render);
  addEventListener('online', refreshIfIdle);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && refreshIfIdle());
  render();
}

addEventListener('online', showConnection);
addEventListener('offline', showConnection);
start();
