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
let updateReady = false;
let titleTimer;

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
  return features.find((feature) => feature.id === route)?.screen ?? homeScreen(features, user);
}

async function render() {
  // A new version was installed: load it now that the user is moving between screens.
  if (updateReady) return location.reload();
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

  clearInterval(titleTimer);
  const titleNode = byId('title');
  titleNode.classList.toggle('home-title', typeof screen.title === 'function');
  const updateTitle = () => {
    const title = typeof screen.title === 'function' ? screen.title() : screen.title;
    if (typeof title === 'string') {
      delete titleNode.dataset.period;
      if (titleNode.textContent !== title || titleNode.querySelector('svg')) titleNode.textContent = title;
    } else if (titleNode.textContent !== title.text || titleNode.querySelector('svg')?.dataset.period !== title.period) {
      const greetingIcon = icon(title.icon);
      greetingIcon.dataset.period = title.period;
      titleNode.dataset.period = title.period;
      titleNode.replaceChildren(greetingIcon,
        h('span', { class: 'greeting-text', 'data-text': title.text },
          h('span', { class: 'greeting-lines' },
            h('span', { class: 'greeting-line', text: title.greeting }),
            title.username ? ' ' : null,
            title.username ? h('span', { class: 'greeting-username', text: `${title.username}!` }) : null,
          ),
        ),
      );
    }
  };
  updateTitle();
  if (typeof screen.title === 'function') titleTimer = setInterval(updateTitle, 1000);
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

function setupBackground() {
  const video = byId('background-video');
  const controls = byId('background-controls');
  const sound = byId('background-sound');
  const playback = byId('background-play');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const speaker = '<path d="m11 5-6 4H2v6h3l6 4z"/>';
  let manuallyPaused = motion.matches;
  video.muted = true;
  video.autoplay = !motion.matches;
  if (motion.matches) video.pause();

  const updateControls = () => {
    const soundLabel = video.muted ? 'Unmute background video' : 'Mute background video';
    const playLabel = video.paused ? 'Play background video' : 'Pause background video';
    sound.setAttribute('aria-label', soundLabel);
    sound.title = soundLabel;
    sound.setAttribute('aria-pressed', String(!video.muted));
    sound.replaceChildren(icon(speaker + (video.muted
      ? '<path d="m17 9 5 6m0-6-5 6"/>'
      : '<path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>')));
    playback.setAttribute('aria-label', playLabel);
    playback.title = playLabel;
    playback.replaceChildren(icon(video.paused
      ? '<path d="m8 5 11 7-11 7z"/>'
      : '<path d="M8 5v14M16 5v14"/>'));
  };
  const play = () => video.play().catch(() => {
    video.muted = true;
    updateControls();
  });
  sound.addEventListener('click', () => {
    video.muted = !video.muted;
    if (!video.muted) {
      manuallyPaused = false;
      play();
    }
  });
  playback.addEventListener('click', () => {
    manuallyPaused = !video.paused;
    if (manuallyPaused) video.pause();
    else play();
  });
  const showVideo = () => {
    video.hidden = false;
    controls.hidden = false;
    updateControls();
  };
  video.addEventListener('loadeddata', showVideo);
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) showVideo();
  const fallback = () => {
    video.pause();
    video.hidden = true;
    controls.hidden = true;
  };
  video.addEventListener('error', fallback);
  video.querySelector('source').addEventListener('error', fallback);
  for (const event of ['play', 'pause', 'volumechange']) video.addEventListener(event, updateControls);
  motion.addEventListener('change', () => {
    manuallyPaused = motion.matches;
    if (motion.matches) video.pause();
    else if (!document.hidden) play();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
    else if (!manuallyPaused && !video.hidden) play();
  });
  updateControls();
}

/** Offers to install the app. Never shown in the installed app, or again once closed. */
function setupInstall() {
  const DISMISSED = 'install-dismissed';
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (installed || localStorage.getItem(DISMISSED)) return;

  const popup = byId('install');
  const text = byId('install-text');
  const install = byId('install-button');
  let prompt = null;
  const hide = () => (popup.hidden = true);

  // Android: the browser sends this only while the app can be installed and is not installed yet.
  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    prompt = event;
    text.textContent = 'Install JARVIS on your phone.';
    install.hidden = false;
    popup.hidden = false;
  });
  install.addEventListener('click', () => {
    hide();
    prompt.prompt();
  });
  addEventListener('appinstalled', hide);
  byId('install-close').addEventListener('click', () => {
    localStorage.setItem(DISMISSED, 'yes');
    hide();
  });

  // iPhone has no install prompt, so explain the steps instead.
  if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
    // Safari cannot tell whether the app is already on the Home Screen.
    text.textContent = 'Install: tap Share, then “Add to Home Screen”. Already installed? Tap ×.';
    popup.hidden = false;
  }
}

/** The service worker changes with every deployment; reload to pick the new version up. */
function watchForUpdates() {
  if (!('serviceWorker' in navigator)) return;
  const { serviceWorker } = navigator;
  let controlled = Boolean(serviceWorker.controller);
  serviceWorker.addEventListener('controllerchange', () => {
    if (controlled) {
      updateReady = true;
      // Do not interrupt someone filling in a form.
      if (!document.querySelector('form')) location.reload();
    }
    controlled = true;
  });
  serviceWorker
    .register('/sw.js', { updateViaCache: 'none' })
    .then((registration) => {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      });
    })
    .catch((error) => console.warn('Offline support is unavailable:', error));
}

async function start() {
  showConnection();
  watchForUpdates();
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
    const message = 'Cannot reach JARVIS. Check your internet connection, then try again.';
    byId('view').replaceChildren(h('p', { class: 'card error', role: 'alert', text: message }));
    byId('actions').replaceChildren(h('div', { class: 'action-bar' }, button('Try again', () => location.reload(), 'primary')));
    addEventListener('online', () => location.reload(), { once: true });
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
setupBackground();
setupInstall();
start();
