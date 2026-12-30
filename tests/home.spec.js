// The Home summary must use the date on the phone, not the server's UTC date.
import { expect, logIn, test } from './helpers.js';

// Pick a time zone whose date is different from the UTC date right now.
test.use({ timezoneId: new Date().getUTCHours() >= 12 ? 'Pacific/Kiritimati' : 'Etc/GMT+12' });

const card = (page, feature) => page.locator(`.home-card[data-feature="${feature}"]`);

test.describe('greeting', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('uses local time and updates at each boundary without changing other screens', async ({ page, user }) => {
    await page.clock.install({ time: new Date('2026-01-15T09:59:58Z') });
    await logIn(page, user);
    await page.clock.setSystemTime(new Date('2026-01-15T09:59:58Z'));
    const heading = page.getByRole('heading', { level: 1 });
    await page.clock.runFor(1000);
    await expect(heading).toHaveText(`Good Evening, ${user.name}!`);
    await expect(heading.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(heading.locator('svg')).toHaveAttribute('data-period', 'Evening');
    await expect(page.locator('header')).toHaveCSS('background-image', /Good_Evening\.webp/);

    for (const [before, previous, next] of [
      ['2026-01-15T09:59:59Z', 'Evening', 'Morning'],
      ['2026-01-15T16:59:59Z', 'Morning', 'Afternoon'],
      ['2026-01-15T21:59:59Z', 'Afternoon', 'Evening'],
      ['2026-01-16T04:59:59Z', 'Evening', 'Evening'],
    ]) {
      await page.clock.setSystemTime(new Date(before));
      await page.clock.runFor(1000);
      await expect(heading).toHaveText(`Good ${next}, ${user.name}!`);
      await expect(heading.locator('svg')).toHaveAttribute('data-period', next);
      await expect(page.locator('header')).toHaveCSS('background-image', new RegExp(`Good_${next}\\.webp`));
      // The preceding second also belongs to the expected period.
      await page.clock.setSystemTime(new Date(new Date(before).getTime() - 1000));
      await page.clock.runFor(1000);
      await expect(heading).toHaveText(`Good ${previous}, ${user.name}!`);
      await expect(heading.locator('svg')).toHaveAttribute('data-period', previous);
      await expect(page.locator('header')).toHaveCSS('background-image', new RegExp(`Good_${previous}\\.webp`));
    }

    await page.getByRole('navigation').getByRole('link', { name: 'Tasks' }).click();
    await page.clock.runFor(2000);
    await expect(heading).toHaveText('Tasks');
    await expect(heading.locator('svg')).toHaveCount(0);
    await expect(page.locator('header')).toHaveCSS('background-image', 'none');
  });

  test('omits the username when it is unavailable', async ({ page, user }) => {
    await logIn(page, user);
    await page.route('**/api/account', async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      delete body.user.username;
      await route.fulfill({ response, json: body });
    });
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Good (Morning|Afternoon|Evening)!$/);
  });

  test('greeting images load as mobile-sized landscape banners', async ({ page, user }) => {
    await logIn(page, user);
    for (const period of ['Morning', 'Afternoon', 'Evening']) {
      const { width, height } = await page.evaluate(async (name) => {
        const image = new Image();
        image.src = `/Good_${name}.webp`;
        await image.decode();
        return { width: image.naturalWidth, height: image.naturalHeight };
      }, period);
      expect(width).toBeLessThanOrEqual(860);
      expect(width).toBeGreaterThan(height);
      expect(height).toBeGreaterThan(0);
    }
  });

  test('right-side sun and moon remain visible on narrow and wide phones', async ({ page, user }) => {
    await page.clock.install({ time: new Date('2026-01-15T13:00:00Z') });
    await logIn(page, user);
    for (const width of [360, 430]) {
      await page.setViewportSize({ width, height: 740 });
      for (const [period, time, x, y, radius] of [
        ['Morning', '2026-01-15T13:00:00Z', 675 / 860, 166 / 208, 12 / 208],
        ['Afternoon', '2026-01-15T19:00:00Z', 690 / 860, 3 / 167, 0],
        ['Evening', '2026-01-16T01:00:00Z', 732 / 860, 58 / 233, 27 / 233],
      ]) {
        await page.clock.setSystemTime(new Date(time));
        await page.clock.runFor(1000);
        await expect(page.locator('#title')).toHaveAttribute('data-period', period);
        const subject = await page.evaluate(async ({ period, x, y }) => {
          const header = document.querySelector('header');
          const bounds = header.getBoundingClientRect();
          const account = document.querySelector('#account-link').getBoundingClientRect();
          const style = getComputedStyle(header);
          const image = new Image();
          image.src = `/Good_${period}.webp`;
          await image.decode();
          const scale = parseFloat(style.backgroundSize.split(', ')[1]) / 100;
          const vertical = parseFloat(style.backgroundPosition.split(', ')[1].split(' ')[1]) / 100;
          const imageWidth = bounds.width * scale;
          const imageHeight = imageWidth * image.naturalHeight / image.naturalWidth;
          return {
            x: bounds.width - imageWidth + x * imageWidth,
            y: (bounds.height - 1 - imageHeight) * vertical + y * imageHeight,
            height: bounds.height,
            imageHeight,
            accountLeft: account.left - bounds.left,
          };
        }, { period, x, y });
        expect(subject.x).toBeGreaterThan(0);
        expect(subject.x).toBeLessThan(subject.accountLeft);
        expect(subject.y - radius * subject.imageHeight).toBeGreaterThanOrEqual(0);
        expect(subject.y + radius * subject.imageHeight).toBeLessThan(subject.height);
      }
    }
  });

  test('keeps the account link visible with a long username on a narrow phone', async ({ page, user }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await logIn(page, user);
    await page.route('**/api/account', async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      body.user.username = 'W'.repeat(20);
      await route.fulfill({ response, json: body });
    });
    await page.reload();
    const heading = page.getByRole('heading', { level: 1 });
    const account = page.getByRole('link', { name: 'Account' });
    await expect(heading).toContainText('W'.repeat(20));
    const titleBox = await heading.boundingBox();
    const accountBox = await account.boundingBox();
    expect(titleBox.x + titleBox.width).toBeLessThanOrEqual(accountBox.x);
    expect(accountBox.x + accountBox.width).toBeLessThanOrEqual(360);
  });
});

test('empty cards show a friendly message and open their feature', async ({ page, user }) => {
  await logIn(page, user);
  await expect(card(page, 'grocery')).toContainText('Nothing to buy today');
  await expect(card(page, 'appointments')).toContainText('No appointments today');
  await expect(card(page, 'tasks')).toContainText('No tasks due');
  await expect(card(page, 'medicine')).toContainText('No medicines expired or expiring soon');

  for (const [feature, title] of [
    ['grocery', 'Grocery List'],
    ['appointments', 'Appointments'],
    ['tasks', 'Tasks'],
    ['medicine', 'Medicine Cabinet'],
  ]) {
    await card(page, feature).click();
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await page.getByRole('navigation').getByRole('link', { name: 'Home' }).click();
    await expect(card(page, 'medicine')).toContainText('No medicines expired');
  }
});

test('summary matches the data, including overdue and expiring items', async ({ page, user: account }) => {
  await logIn(page, account);

  const [now, utcDate] = await page.evaluate(() => [
    new Date().toLocaleDateString('en-CA'),
    new Date().toISOString().slice(0, 10),
  ]);
  expect(now).not.toBe(utcDate);
  const day = (offset) => {
    const date = new Date(`${now}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  };

  const add = async (feature, data) => {
    const response = await account.api.post(`/api/${feature}`, { data });
    expect(response.status(), await response.text()).toBe(201);
  };
  await add('grocery', { name: 'Bread today', needed_date: day(0) });
  await add('grocery', { name: 'Butter overdue', needed_date: day(-1) });
  await add('grocery', { name: 'Jam tomorrow', needed_date: day(1) });
  await add('grocery', { name: 'Tea already bought', needed_date: day(0), bought: true });
  await add('appointments', { title: 'Afternoon call', date: day(0), time: '15:00' });
  await add('appointments', { title: 'Morning walk', date: day(0), time: '07:15', location: 'Park' });
  await add('appointments', { title: 'Tomorrow thing', date: day(1), time: '09:00' });
  await add('tasks', { title: 'Due today', due_date: day(0) });
  await add('tasks', { title: 'Late one', due_date: day(-3) });
  await add('tasks', { title: 'Future one', due_date: day(1) });
  await add('tasks', { title: 'Someday' });
  await add('tasks', { title: 'Finished', due_date: day(-1), done: true });
  await add('medicine', { name: 'Old syrup', expiry_date: day(-1) });
  await add('medicine', { name: 'Soon tablets', expiry_date: day(30) });
  await add('medicine', { name: 'Fresh plasters', expiry_date: day(31) });

  await page.reload();
  const lines = (feature) => card(page, feature).getByRole('listitem');
  await expect(lines('grocery')).toHaveText([/^Butter overdue.*Overdue$/, /^Bread today$/]);
  await expect(lines('appointments')).toHaveText([/^07:15 Morning walk.*Park$/, /^15:00 Afternoon call$/]);
  await expect(lines('tasks')).toHaveText([/^Late one.*Overdue$/, /^Due today$/]);
  await expect(lines('medicine')).toHaveText([/^Old syrup.*Expired$/, /^Soon tablets.*Expires within 30 days$/]);
});
