// Layout checks on every screen, plus a screenshot of each one in screenshots/<device>/.
import { expect, logIn, screenshot, test } from './helpers.js';

const day = (offset) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString('en-CA');

async function seed(account) {
  const rows = [
    ['grocery', { name: 'Full cream milk', quantity: '2 litres', needed_date: day(0) }],
    ['grocery', { name: 'Brown bread', quantity: '1 loaf', needed_date: day(-2) }],
    ['grocery', { name: 'Bananas', quantity: '6', needed_date: day(0), bought: true }],
    ['appointments', { title: 'Dentist check-up', date: day(0), time: '14:30', location: 'High Street Clinic', notes: 'Bring the insurance card' }],
    ['appointments', { title: 'School pick-up', date: day(0), time: '15:15' }],
    ['tasks', { title: 'Take the bins out', due_date: day(0) }],
    ['tasks', { title: 'Pay the water bill', due_date: day(-1) }],
    ['tasks', { title: 'Sort the garage' }],
    ['medicine', { name: 'Paracetamol', quantity: '12 tablets', expiry_date: day(-10) }],
    ['medicine', { name: 'Cough syrup', quantity: '1 bottle', expiry_date: day(14), notes: 'Shake before use' }],
    ['medicine', { name: 'Plasters', quantity: '1 box', expiry_date: day(400) }],
    ...Array.from({ length: 8 }, (_, i) => ['grocery', { name: `Pantry item ${i + 1}`, needed_date: day(3) }]),
  ];
  for (const [feature, data] of rows) {
    expect((await account.api.post(`/api/${feature}`, { data })).status()).toBe(201);
  }
}

/** No sideways scrolling, 44px touch targets, and nothing covered by the action bar or navigation. */
async function checkLayout(page, screen) {
  const problems = await page.evaluate(() => {
    const found = [];
    const main = document.querySelector('main');
    if (document.documentElement.scrollWidth > innerWidth || main.scrollWidth > main.clientWidth) found.push('sideways scrolling');

    for (const node of document.querySelectorAll('a[href], button, textarea, input, label.check')) {
      if (node.matches('input[type=checkbox]')) continue; // its label is the touch target
      const box = node.getBoundingClientRect();
      if (!box.width) continue;
      if (box.width < 43.5 || box.height < 43.5) {
        found.push(`small target: ${node.textContent || node.id} ${box.width.toFixed(0)}x${box.height.toFixed(0)}`);
      }
      if (box.left < 0 || box.right > innerWidth + 0.5) found.push(`off screen: ${node.textContent || node.id}`);
    }

    const actions = document.querySelector('#actions').getBoundingClientRect();
    const nav = document.querySelector('#nav');
    const floor = nav.hidden ? innerHeight : nav.getBoundingClientRect().top;
    if (actions.bottom > floor + 0.5) found.push('action bar is behind the navigation');
    if (main.getBoundingClientRect().bottom > actions.top + 0.5 && actions.height) found.push('content is behind the action bar');

    // The very last thing on the page can be scrolled fully into view.
    main.scrollTop = main.scrollHeight;
    const last = document.querySelector('#view .screen')?.lastElementChild?.getBoundingClientRect();
    if (last && last.bottom > main.getBoundingClientRect().bottom + 0.5) found.push('last item cannot be reached');
    main.scrollTop = 0;
    return found;
  });
  expect(problems, screen).toEqual([]);
}

test('background video fits mobile and desktop with working sound and playback controls', async ({ page }, testInfo) => {
  await page.goto('/');
  const video = page.locator('#background-video');
  await expect(video).toBeVisible();
  await expect(video).toHaveCSS('opacity', '1');
  expect(await page.locator('#app').evaluate((node) => getComputedStyle(node, '::before').backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  await expect.poll(() => video.evaluate((node) => !node.paused && node.currentTime > 0)).toBe(true);
  expect(await video.evaluate((node) => node.muted && node.loop && node.playsInline)).toBe(true);
  for (const viewport of [{ width: 360, height: 740 }, { width: 430, height: 932 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(viewport);
    await checkLayout(page, 'video background');
    expect(await video.boundingBox()).toEqual(await page.locator('#app').boundingBox());
    await expect(video).toHaveCSS('object-fit', 'cover');
    await page.screenshot({ path: testInfo.outputPath(`background-${viewport.width}.png`) });
  }
  await page.getByRole('button', { name: 'Unmute background video', exact: true }).click();
  await expect.poll(() => video.evaluate((node) => node.muted)).toBe(false);
  await page.getByRole('button', { name: 'Mute background video', exact: true }).click();
  await expect.poll(() => video.evaluate((node) => node.muted)).toBe(true);
  await page.getByRole('button', { name: 'Pause background video', exact: true }).click();
  await expect.poll(() => video.evaluate((node) => node.paused)).toBe(true);
  await page.getByRole('button', { name: 'Play background video', exact: true }).click();
  await expect.poll(() => video.evaluate((node) => node.paused)).toBe(false);
});

test('background video respects reduced motion and falls back when unavailable', async ({ page, expectedStatuses }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#background-video')).toBeVisible();
  expect(await page.locator('#background-video').evaluate((node) => node.paused)).toBe(true);
  await expect(page.getByRole('button', { name: 'Play background video', exact: true })).toBeVisible();
  expectedStatuses.push(404);
  await page.route('**/Background_Video.mp4', (route) => route.fulfill({ status: 404 }));
  await page.reload();
  await expect(page.getByRole('button', { name: 'Log in', exact: true })).toBeVisible();
  await expect(page.locator('#background-video')).toBeHidden();
  await expect(page.locator('#background-controls')).toBeHidden();
  await expect(page.locator('#app')).toHaveCSS('background-image', /HomeSweetHome.webp/);
});

test('auth description sits outside the form near the bottom and stays reachable on short screens', async ({ page }) => {
  for (const height of [740, 400]) {
    await page.setViewportSize({ width: 360, height });
    await page.goto('/');
    for (const [heading, switchTo] of [['Log in', 'Create a new account'], ['Create account', null]]) {
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
      const about = page.locator('.auth-about');
      await expect(about).toContainText('groceries, appointments, tasks and medicines');
      await expect(page.locator('form .auth-about')).toHaveCount(0);
      await about.scrollIntoViewIfNeeded();
      const bounds = await page.evaluate(() => ({
        about: document.querySelector('.auth-about').getBoundingClientRect().toJSON(),
        form: document.querySelector('form').getBoundingClientRect().toJSON(),
        main: document.querySelector('main').getBoundingClientRect().toJSON(),
      }));
      expect(bounds.about.top).toBeGreaterThanOrEqual(bounds.form.bottom);
      expect(bounds.about.bottom).toBeLessThanOrEqual(bounds.main.bottom);
      if (height === 740) expect(bounds.main.bottom - bounds.about.bottom).toBeLessThanOrEqual(13);
      if (switchTo) await page.getByRole('link', { name: switchTo }).click();
    }
  }
});

test('top-level headers are transparent while form and card headings stay solid', async ({ page, user }) => {
  await page.goto('/');
  await expect(page.locator('header')).toHaveCSS('background-color', 'rgb(238, 238, 238)');
  const formHeading = page.locator('form.card > h2');
  await expect(formHeading).toHaveCSS('background-color', 'rgb(238, 238, 238)');
  const bounds = await formHeading.evaluate((heading) => ({
    heading: heading.getBoundingClientRect().toJSON(),
    card: heading.parentElement.getBoundingClientRect().toJSON(),
  }));
  expect(Math.abs(bounds.heading.left - bounds.card.left - 1)).toBeLessThan(1);
  expect(Math.abs(bounds.heading.right - bounds.card.right + 1)).toBeLessThan(1);
  await logIn(page, user);
  await expect(page.locator('#title')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('.home-card h2').first()).toHaveCSS('background-color', 'rgb(238, 238, 238)');
  await expect(page.locator('.today')).toHaveCSS('animation-name', 'none');
  for (const tab of ['Home', 'Grocery', 'Calendar', 'Tasks', 'Medicine']) {
    await page.getByRole('navigation').getByRole('link', { name: tab, exact: true }).click();
    await expect(page.locator('header')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(page.locator('header')).toHaveCSS('background-image', 'none');
    await expect(page.locator('#title')).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(page.locator('#title')).not.toHaveCSS('text-shadow', 'none');
    const controls = page.locator('#background-controls button, #account-link');
    for (const control of await controls.all()) {
      await expect(control).toBeVisible();
      await expect(control).toHaveCSS('color', 'rgb(255, 255, 255)');
      await expect(control).toHaveCSS('background-color', 'rgba(18, 32, 38, 0.68)');
      await expect(control).toHaveCSS('border-radius', '8px');
    }
  }
  await page.getByRole('navigation').getByRole('link', { name: 'Calendar' }).click();
  await expect(page.locator('header')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('.month')).toHaveCSS('background-color', 'rgb(238, 238, 238)');
  await expect(page.locator('.selected-date')).toHaveCSS('background-color', 'rgb(238, 238, 238)');
  await page.getByRole('button', { name: 'Add appointment' }).click();
  await expect(page.locator('form.card > h2')).toHaveCSS('background-color', 'rgb(238, 238, 238)');
});

for (const [size, viewport] of [
  ['phone', null], // the device profile's own size
  ['360px', { width: 360, height: 740 }],
  ['430px', { width: 430, height: 932 }],
  ['desktop', { width: 1280, height: 800 }],
]) {
  test(`every screen fits and every bottom button works (${size})`, async ({ page, user: account, consoleCheck }, testInfo) => {
    if (viewport) await page.setViewportSize(viewport);
    const nav = page.getByRole('navigation').getByRole('link');
    const shot = async (name) => {
      await checkLayout(page, name);
      await screenshot(page, consoleCheck, `screenshots/${testInfo.project.name}/${size}/${name}.png`);
    };

    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
    await shot('01-login');
    await page.getByRole('link', { name: 'Create a new account' }).click();
    await expect(page.getByLabel('PIN again')).toBeVisible();
    await shot('02-register');

    await page.goto('/#/');
    await logIn(page, account);
    await expect(page.getByText('Nothing to buy today')).toBeVisible();
    await shot('03-home-empty');
    await seed(account);
    await page.reload();
    await expect(page.locator('.home-card li').filter({ hasText: 'Paracetamol' })).toBeVisible();
    await shot('04-home');

    await expect(nav).toHaveText(['Home', 'Grocery', 'Calendar', 'Tasks', 'Medicine']);
    const screens = [
      ['Grocery', 'Grocery List', 'Add item', 'Full cream milk'],
      ['Calendar', 'Appointments', 'Add appointment', 'Dentist check-up'],
      ['Tasks', 'Tasks', 'Add task', 'Take the bins out'],
      ['Medicine', 'Medicine Cabinet', 'Add medicine', 'Cough syrup'],
    ];
    let number = 5;
    for (const [tab, title, addLabel, item] of screens) {
      await nav.filter({ hasText: tab }).click();
      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
      await expect(nav.filter({ hasText: tab })).toHaveAttribute('aria-current', '');
      await expect(page.getByRole('listitem').filter({ hasText: item })).toBeVisible();
      await shot(`${String(number++).padStart(2, '0')}-${tab.toLowerCase()}`);
      await page.getByRole('button', { name: addLabel }).click();
      await expect(page.getByRole('button', { name: 'Save' })).toBeVisible();
      await shot(`${String(number++).padStart(2, '0')}-${tab.toLowerCase()}-form`);
      // Tapping the current tab leaves the form.
      await nav.filter({ hasText: tab }).click();
      await expect(page.getByRole('button', { name: addLabel })).toBeVisible();
    }

    await nav.filter({ hasText: 'Home' }).click();
    await expect(page.getByRole('heading', { level: 1, name: new RegExp(`^Good (Morning|Afternoon|Evening), ${account.name}!$`) })).toBeVisible();
    await page.getByRole('link', { name: 'Account' }).click();
    await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
    await shot('13-account');
    await page.getByRole('button', { name: 'Change PIN' }).click();
    await shot('14-change-pin');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'Delete account' }).click();
    await shot('15-delete-account');
  });
}
