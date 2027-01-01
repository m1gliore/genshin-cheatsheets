import { expect, test, type Page, type Response } from '@playwright/test';

const emptyStateText = 'Выберите персонажа для просмотра сборки';

// Задокументированный dev-шум: Vite HMR может ругаться при возврате из Back/Forward Cache.
const allowedConsoleErrors = [/WebSocket connection to .* failed: Page entered Back-Forward Cache/];

function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => {
    errors.push(`pageerror: ${error.message}`);
  });
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(`console: ${message.text()}`);
    }
  });
  return errors;
}

function expectNoUnexpectedErrors(errors: string[]): void {
  const unexpectedErrors = errors.filter(
    (error) => !allowedConsoleErrors.some((pattern) => pattern.test(error)),
  );
  expect(unexpectedErrors).toEqual([]);
}

function matchesOkApi(pathname: string) {
  return (response: Response): boolean => {
    const url = new URL(response.url());
    return url.pathname === pathname && response.ok();
  };
}

async function gotoApp(page: Page, path = '/', characterId?: string): Promise<void> {
  const waits = [
    page.waitForResponse(matchesOkApi('/api/characters')),
    page.waitForResponse(matchesOkApi('/api/artifacts')),
    page.waitForResponse(matchesOkApi('/api/weapons')),
  ];
  if (characterId) {
    waits.push(page.waitForResponse(matchesOkApi(`/api/characters/${characterId}`)));
  }

  await page.goto(path);
  await Promise.all(waits);
}

async function selectCharacter(page: Page, name: string, id: string): Promise<void> {
  const detailResponse = page.waitForResponse(matchesOkApi(`/api/characters/${id}`));
  await page.getByRole('button', { name, exact: true }).click();
  await detailResponse;
  await expect(page.getByRole('heading', { name })).toBeVisible();
}

async function waitForImagesLoaded(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const images = Array.from(document.images);
    await Promise.all(
      images.map((image) => {
        image.loading = 'eager';
        if (image.complete) return Promise.resolve();
        return new Promise<void>((resolve) => {
          image.addEventListener('load', () => resolve(), { once: true });
          image.addEventListener('error', () => resolve(), { once: true });
        });
      }),
    );
  });
}

async function openMobileMenu(page: Page) {
  const menuButton = page.getByRole('button', { name: 'Открыть список персонажей' });
  await page.mouse.move(389, 10);
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  await menuButton.click();
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('complementary', { name: 'Список персонажей' })).toBeVisible();
  return menuButton;
}

test.use({ viewport: { width: 1280, height: 800 } });

test.describe('S1 — загрузка и карточка', () => {
  test('список загружается, выбор Водяницы показывает все блоки карточки', async ({ page }) => {
    await gotoApp(page);
    await expect(page.getByRole('button', { name: 'Валерий', exact: true })).toBeVisible();

    await selectCharacter(page, 'Водяница', 'vodyanitsa');

    await expect(page.getByText('Лучшее оружие')).toBeVisible();
    await expect(page.getByText('Сеты артефактов')).toBeVisible();
    await expect(page.getByText('Геймплей и синергия')).toBeVisible();
  });
});

test.describe('S2 — deeplink и история', () => {
  test('?char=valeriy сохраняется после reload', async ({ page }) => {
    await gotoApp(page, '/?char=valeriy', 'valeriy');
    await expect(page.getByRole('heading', { name: 'Валерий' })).toBeVisible();

    const detailAfterReload = page.waitForResponse(matchesOkApi('/api/characters/valeriy'));
    await page.reload();
    await detailAfterReload;

    await expect(page.getByRole('heading', { name: 'Валерий' })).toBeVisible();
    expect(new URL(page.url()).searchParams.get('char')).toBe('valeriy');
  });

  test('невалидный ?char=xxx очищается, выбора нет', async ({ page }) => {
    await gotoApp(page, '/?char=xxx');

    await expect
      .poll(() => {
        const url = new URL(page.url());
        return `${url.pathname}${url.search}${url.hash}`;
      })
      .toBe('/');
    await expect(page.getByText(emptyStateText)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Валерий', exact: true })).not.toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  test('Back/Forward возвращают карточки, повторный выбор не добавляет запись', async ({
    page,
  }) => {
    await gotoApp(page);
    await selectCharacter(page, 'Валерий', 'valeriy');
    await selectCharacter(page, 'Митя', 'mitya');

    const historyLength = await page.evaluate(() => window.history.length);
    await page.getByRole('button', { name: 'Митя', exact: true }).click();
    expect(await page.evaluate(() => window.history.length)).toBe(historyLength);
    expect(new URL(page.url()).searchParams.get('char')).toBe('mitya');

    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Валерий' })).toBeVisible();
    expect(new URL(page.url()).searchParams.get('char')).toBe('valeriy');

    await page.goForward();
    await expect(page.getByRole('heading', { name: 'Митя' })).toBeVisible();
    expect(new URL(page.url()).searchParams.get('char')).toBe('mitya');
  });

  test('прочие query и hash сохраняются при выборе', async ({ page }) => {
    await gotoApp(page, '/?tab=weapons&char=valeriy#top', 'valeriy');
    await expect(page.getByRole('heading', { name: 'Валерий' })).toBeVisible();

    await selectCharacter(page, 'Митя', 'mitya');

    const url = new URL(page.url());
    expect(url.searchParams.get('tab')).toBe('weapons');
    expect(url.searchParams.get('char')).toBe('mitya');
    expect(url.hash).toBe('#top');
  });
});

test.describe('S3 — поиск', () => {
  test('находит по имени, стихии, оружию, обрабатывает пробелы и пустой результат', async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await gotoApp(page);
    const search = page.getByLabel('Поиск персонажа');

    await search.fill('алеша');
    await expect(page.getByRole('button', { name: 'Алёша', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Валерий', exact: true })).toBeHidden();

    await search.fill('АЛЁША');
    await expect(page.getByRole('button', { name: 'Алёша', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Валерий', exact: true })).toBeHidden();

    await search.fill('пиро');
    await expect(page.getByRole('button', { name: 'Николь', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Валерий', exact: true })).toBeHidden();

    await search.fill('одноручное');
    await expect(page.getByRole('button', { name: 'Валерий', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Водяница', exact: true })).toBeHidden();

    await search.fill('  алеша  ');
    await expect(page.getByRole('button', { name: 'Алёша', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Валерий', exact: true })).toBeHidden();

    await search.fill('   ');
    await expect(page.getByRole('button', { name: 'Валерий', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Водяница', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Иллуга', exact: true })).toBeVisible();

    await search.fill('zzz');
    await expect(page.getByText('Никого не найдено')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Алёша', exact: true })).toBeHidden();

    expectNoUnexpectedErrors(errors);
  });
});

test.describe('S4 — фильтры', () => {
  test('клик по стихии и оружию меняет aria-pressed и список, сброс возвращает всех', async ({
    page,
  }) => {
    await gotoApp(page);
    const electro = page.getByRole('button', { name: 'Фильтр по стихии: Электро' });
    const polearm = page.getByRole('button', { name: 'Фильтр по типу оружия: Древковое' });

    await expect(electro).toHaveAttribute('aria-pressed', 'false');
    await expect(polearm).toHaveAttribute('aria-pressed', 'false');

    await electro.click();
    await expect(electro).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Валерий', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Алёша', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Водяница', exact: true })).toBeHidden();

    await polearm.click();
    await expect(polearm).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Алёша', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Валерий', exact: true })).toBeHidden();

    await electro.click();
    await polearm.click();
    await expect(electro).toHaveAttribute('aria-pressed', 'false');
    await expect(polearm).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('button', { name: 'Водяница', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Валерий', exact: true })).toBeVisible();
  });
});

test.describe('S5 — mobile drawer', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('кнопка меню, выбор закрывает drawer, Escape закрывает и возвращает фокус', async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await gotoApp(page);
    const menuButton = await openMobileMenu(page);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');

    await selectCharacter(page, 'Водяница', 'vodyanitsa');
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');

    const menuAfterSelect = await openMobileMenu(page);
    await page.keyboard.press('Escape');
    await expect(menuAfterSelect).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('complementary', { name: 'Список персонажей' })).toBeHidden();
    await expect(menuAfterSelect).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');

    expectNoUnexpectedErrors(errors);
  });
});

test.describe('S6 — tooltip', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('открывается по hover и клавиатурному фокусу, Escape закрывает, не выходит за viewport', async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await gotoApp(page, '/?char=valeriy', 'valeriy');
    const trigger = page.getByRole('button', {
      name: 'Подробнее: Кромсатель пиков',
      exact: true,
    });
    await expect(trigger).toBeVisible();
    await waitForImagesLoaded(page);

    await trigger.hover();
    const tooltip = page.getByRole('tooltip');
    await expect(tooltip).toBeVisible();
    const box = await tooltip.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
      expect(box.y + box.height).toBeLessThanOrEqual(844);
    }

    await page.keyboard.press('Escape');
    await expect(tooltip).toBeHidden();

    let triggerFocused = false;
    for (let index = 0; index < 20 && !triggerFocused; index += 1) {
      await page.keyboard.press('Tab');
      triggerFocused = await trigger.evaluate((element) => element === document.activeElement);
    }
    expect(triggerFocused).toBe(true);

    await expect(tooltip).toBeVisible();
    const focusedBox = await tooltip.boundingBox();
    expect(focusedBox).not.toBeNull();
    if (focusedBox) {
      expect(focusedBox.x).toBeGreaterThanOrEqual(0);
      expect(focusedBox.x + focusedBox.width).toBeLessThanOrEqual(390);
    }
    await page.keyboard.press('Escape');
    await expect(tooltip).toBeHidden();

    expectNoUnexpectedErrors(errors);
  });
});

test.describe('S7 — частичная ошибка и retry', () => {
  test('ошибка /api/weapons показывает баннер, retry восстанавливает оружие', async ({ page }) => {
    let failNextWeapons = true;
    await page.route('**/api/weapons*', async (route) => {
      if (failNextWeapons) {
        failNextWeapons = false;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Тестовая ошибка оружия' }),
        });
        return;
      }
      await route.continue();
    });

    const weaponsResponse = page.waitForResponse((response) => {
      return new URL(response.url()).pathname === '/api/weapons';
    });
    const initialWaits = [
      page.waitForResponse(matchesOkApi('/api/characters')),
      page.waitForResponse(matchesOkApi('/api/artifacts')),
      page.goto('/'),
    ];
    await Promise.all(initialWaits);
    expect((await weaponsResponse).status()).toBe(500);

    const alert = page.getByRole('alert');
    await expect(alert).toContainText('Не удалось загрузить часть данных');
    await expect(alert).toContainText('HTTP 500');
    await expect(page.getByRole('button', { name: 'Валерий', exact: true })).toBeVisible();

    const retryWeaponsResponse = page.waitForResponse(matchesOkApi('/api/weapons'));
    await page.getByRole('button', { name: 'Повторить загрузку' }).click();
    await retryWeaponsResponse;
    await expect(alert).toBeHidden();

    await selectCharacter(page, 'Водяница', 'vodyanitsa');
    await expect(page.getByText('Лучшее оружие')).toBeVisible();
  });
});

test.describe('S8 — консоль', () => {
  test('во время основных действий нет неизвестных ошибок страницы и консоли', async ({ page }) => {
    const errors = collectPageErrors(page);

    await gotoApp(page);
    await selectCharacter(page, 'Валерий', 'valeriy');
    await selectCharacter(page, 'Митя', 'mitya');
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Валерий' })).toBeVisible();

    expectNoUnexpectedErrors(errors);
  });
});
