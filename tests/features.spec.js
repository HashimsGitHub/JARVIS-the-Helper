// Create, read, update and delete in each feature, with a reload to prove the data was saved.
import { expect, logIn, test } from './helpers.js';

const openTab = (page, name) => page.getByRole('navigation').getByRole('link', { name }).click();
const button = (page, name) => page.getByRole('button', { name, exact: true });
const row = (page, title) => page.getByRole('listitem').filter({ hasText: title });

test.beforeEach(async ({ page, accounts }) => {
  await logIn(page, await accounts.create());
  page.on('dialog', (dialog) => dialog.accept());
});

test('grocery list', async ({ page, expectedStatuses }) => {
  expectedStatuses.push(400); // saving an empty item on purpose
  await openTab(page, 'Grocery');
  await expect(page.getByText('Your grocery list is empty.')).toBeVisible();

  await button(page, 'Add item').click();
  await expect(page.getByLabel('Date needed')).toHaveValue(await page.evaluate(() => new Date().toLocaleDateString('en-CA')));
  await button(page, 'Save').click();
  await expect(page.getByRole('alert')).toHaveText('Item is required.');
  await page.getByLabel('Item').fill('Milk <b>not bold</b>');
  await page.getByLabel('Quantity').fill('2 litres');
  await button(page, 'Save').click();
  await expect(row(page, 'Milk <b>not bold</b>')).toContainText('Quantity: 2 litres');

  await row(page, 'Milk').getByRole('button').click();
  await page.getByLabel('Item').fill('Oat milk');
  await button(page, 'Save').click();
  await page.reload();
  await expect(row(page, 'Oat milk')).toBeVisible();

  await button(page, 'Add item').click();
  await page.getByLabel('Item').fill('Eggs');
  await button(page, 'Save').click();
  await page.getByLabel('Bought: Eggs').check();
  await expect(row(page, 'Eggs')).toHaveClass(/done/);
  await page.reload();
  await expect(page.getByLabel('Bought: Eggs')).toBeChecked();
  await button(page, 'Clear bought').click();
  await expect(row(page, 'Eggs')).toHaveCount(0);
  await expect(row(page, 'Oat milk')).toBeVisible();

  await row(page, 'Oat milk').getByRole('button').click();
  await button(page, 'Delete').click();
  await expect(page.getByText('Your grocery list is empty.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Your grocery list is empty.')).toBeVisible();
});
