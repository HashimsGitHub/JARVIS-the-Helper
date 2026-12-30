// Today's summary: one card per enabled feature.
import { formatDate, h, tag, today } from '../ui.js';

const GREETING_ICONS = {
  Morning: '<path d="M4 19h16M6 16a6 6 0 0 1 12 0M12 3v3M5 8l2 2M19 8l-2 2"/>',
  Afternoon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/>',
  Evening: '<path d="M20 15.5A8 8 0 0 1 8.5 4 8 8 0 1 0 20 15.5Z"/>',
};

export const homeScreen = (features, user) => ({
  title: () => {
    const hour = new Date().getHours();
    const period = hour >= 5 && hour < 12 ? 'Morning' : hour >= 12 && hour < 17 ? 'Afternoon' : 'Evening';
    return { text: `Good ${period}`, period, icon: GREETING_ICONS[period] };
  },
  async render({ view }) {
    const now = today();
    const date = formatDate(now, { weekday: 'long', day: 'numeric', month: 'long' });
    const username = typeof user?.username === 'string' ? user.username.trim() : '';
    const introduction = `Hi !${username ? ` ${username} ,` : ''} here is outlook for today `;
    const cards = features.map(({ id, card }) => {
      const body = h('div', {}, h('p', { class: 'empty', text: 'Loading…' }));
      const link = h('a', { class: 'card home-card', href: `#/${id}`, 'data-feature': id }, h('h2', { text: card.title }), body);
      return { card, body, link };
    });
    view.append(
      h('p', { class: 'today', tabindex: '0' },
        h('span', { class: 'today-track' },
          h('span', { class: 'today-message' },
            h('span', { text: introduction }),
            h('time', { datetime: now, text: date }),
          ),
          h('span', { class: 'today-repeat', 'aria-hidden': 'true', text: introduction + date }),
        ),
      ),
      ...cards.map((each) => each.link),
    );

    await Promise.all(
      cards.map(async ({ card, body }) => {
        try {
          const items = await card.items(now);
          body.replaceChildren(
            items.length
              ? h(
                  'ul',
                  {},
                  items.map((item) =>
                    h(
                      'li',
                      {},
                      h('span', { class: 'row-title', text: item.text }),
                      item.detail && h('span', { class: 'row-detail', text: item.detail }),
                      item.tag && tag(item.tag.label, item.tag.tone),
                    ),
                  ),
                )
              : h('p', { class: 'empty', text: card.empty }),
          );
        } catch (error) {
          body.replaceChildren(h('p', { class: 'error', text: error.message }));
        }
      }),
    );
  },
});
