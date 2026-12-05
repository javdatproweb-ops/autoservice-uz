import { expect, test } from '@playwright/test';

test.describe('USTA AUTO Ташкент — сквозное E2E-тестирование всех модулей', () => {
  test('1. Визуальная часть, цены в узбекских сумах (UZS) и интерактивный калькулятор ТО', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByTestId('brand-name')).toContainText('USTA AUTO');
    await expect(page.getByTestId('header-phone')).toContainText('+998');

    const initialTotal = await page
      .getByTestId('calculator-total-uzs')
      .textContent();
    expect(initialTotal).toContain('сум');

    // Переключаем модель авто в калькуляторе на BYD Song Plus DM-i
    await page.getByTestId('car-preset-byd-song').click();
    const updatedTotal = await page
      .getByTestId('calculator-total-uzs')
      .textContent();
    expect(updatedTotal).toContain('сум');
    expect(updatedTotal).not.toBe(initialTotal);

    // Проверяем, что все цены в карточках услуг отформатированы в сумах
    const firstServicePrice = await page
      .getByTestId('service-price-1')
      .textContent();
    expect(firstServicePrice).toContain('150 000 сум');
  });

  test('2. Формат и валидация узбекского номера +998 и отправка обратной связи в админ-панель', async ({
    page,
  }) => {
    await page.goto('/');

    const nameInput = page.getByTestId('feedback-name-input');
    const phoneInput = page.getByTestId('feedback-phone-input');

    await nameInput.fill('Жавдат Тест');
    // Проверяем отказ при неполном номере
    await phoneInput.fill('90123');
    await page.getByTestId('feedback-submit-btn').click();
    await expect(page.getByTestId('feedback-error-text')).toContainText('+998');

    // Вводим валидный узбекский номер — маска автоматически форматирует +998 (90) 987-65-43
    await phoneInput.fill('909876543');
    await expect(phoneInput).toHaveValue('+998 (90) 987-65-43');

    await page
      .getByTestId('feedback-comment-input')
      .fill('Проверка стука передней стойки на Кобальте');
    await page.getByTestId('feedback-submit-btn').click();

    await expect(page.getByTestId('feedback-success-alert')).toBeVisible();

    // Переходим в админ-панель и проверяем, что заявка поступила
    await page.goto('/admin');
    await page.getByTestId('admin-tab-feedback').click();
    await expect(page.getByTestId('admin-feedback-list')).toContainText(
      'Жавдат Тест',
    );
    await expect(page.getByTestId('admin-feedback-list')).toContainText(
      '+998 (90) 987-65-43',
    );
  });

  test('3. Фиксированный ИИ-ассистент: ответ из БД админки, ответ ИИ с записью в БД, редактирование и удаление сообщений', async ({
    page,
  }) => {
    await page.goto('/');

    const toggleBtn = page.getByTestId('ai-widget-toggle-btn');
    await expect(toggleBtn).toBeVisible();
    await toggleBtn.click();

    await expect(page.getByTestId('ai-chat-panel')).toBeVisible();

    // 3.1. Задаем вопрос, который есть в базе знаний админки
    const chatInput = page.getByTestId('ai-chat-input');
    await chatInput.fill('Сколько стоит замена масла в АКПП на Кобальт?');
    await page.getByTestId('ai-chat-send-btn').click();

    await expect(page.getByTestId('ai-messages-list')).toContainText(
      '480 000 сум',
    );
    await expect(
      page.getByTestId('msg-source-kb').last(),
    ).toContainText('Проверенный ответ из БД СТО');

    // 3.2. Задаем уникальный новый вопрос, которого нет в БД — отвечает агент и записывает вопрос+ответ в БД
    const uniqueQuestion = `Сколько стоит проверка кондиционера на трассе ${Date.now()}?`;
    await chatInput.fill(uniqueQuestion);
    await page.getByTestId('ai-chat-send-btn').click();

    await expect(page.getByTestId('ai-messages-list')).toContainText('390 000 сум');
    await expect(page.getByTestId('msg-source-ai').last()).toContainText(
      'записано в БД',
    );

    // 3.3. Редактируем сообщение прямо в окне бота
    const editButtons = page.locator('[data-testid^="edit-msg-btn-"]');
    const editCountBefore = await editButtons.count();
    expect(editCountBefore).toBeGreaterThanOrEqual(3);

    await editButtons.nth(1).click();
    const editArea = page.getByTestId('chat-edit-textarea');
    await editArea.fill('Уточненный вопрос по АКПП Кобальт (отредактировано)');
    await page.getByTestId('chat-edit-save-btn').click();

    await expect(page.getByTestId('ai-messages-list')).toContainText(
      'Уточненный вопрос по АКПП Кобальт (отредактировано)',
    );
    await expect(page.getByTestId('ai-messages-list')).toContainText(
      'сообщение отредактировано',
    );

    // 3.4. Удаляем последнее сообщение и проверяем уменьшение счетчика
    const deleteButtons = page.locator('[data-testid^="delete-msg-btn-"]');
    const countBeforeDelete = await deleteButtons.count();
    await deleteButtons.last().click();
    await expect(deleteButtons).toHaveCount(countBeforeDelete - 1);

    // 3.5. Убеждаемся, что новый вопрос и ответ автоматически сохранились в БД вопросов админки
    await page.goto('/admin');
    await page.getByTestId('admin-tab-kb').click();
    await expect(page.getByTestId('admin-kb-list')).toContainText(
      uniqueQuestion,
    );
  });

  test('4. Админ-панель: изменение контента сайта (CMS) и добавление нового ответа в БД вопросов', async ({
    page,
  }) => {
    await page.goto('/admin');

    // Меняем главный заголовок сайта через CMS
    const newHeroTitle = 'Профессиональный автосервис и диагностика в Чиланзаре';
    await page.getByTestId('cms-hero-title-input').fill(newHeroTitle);
    await page.getByTestId('cms-save-btn').click();
    await expect(page.getByTestId('admin-toast')).toContainText('сохранены');

    // Добавляем новый вопрос-ответ в БД знаний
    await page.getByTestId('admin-tab-kb').click();
    const customQuestion = 'Сколько стоит замена антифриза на Tracker?';
    const customAnswer =
      'Аппаратная замена охлаждающей жидкости G12+ на Chevrolet Tracker стоит 210 000 сум за работу.';

    await page.getByTestId('admin-kb-question-input').fill(customQuestion);
    await page.getByTestId('admin-kb-answer-input').fill(customAnswer);
    await page.getByTestId('admin-kb-save-btn').click();
    await expect(page.getByTestId('admin-kb-list')).toContainText(
      customQuestion,
    );

    // Возвращаемся на главную страницу: заголовок изменился, а ассистент выдает наш ответ из админки
    await page.goto('/');
    await expect(page.getByTestId('hero-title')).toHaveText(newHeroTitle);

    await page.getByTestId('ai-widget-toggle-btn').click();
    await page.getByTestId('ai-chat-input').fill(customQuestion);
    await page.getByTestId('ai-chat-send-btn').click();
    await expect(page.getByTestId('ai-messages-list')).toContainText(
      '210 000 сум',
    );
  });

  test('5. Telegram Mini App (/tma): витрина постов, прайс в UZS и отправка записи из Mini App', async ({
    page,
  }) => {
    await page.goto('/tma');

    await expect(page.getByTestId('tma-root')).toContainText('MINI APP');
    await expect(page.getByTestId('tma-service-1')).toContainText('150 000 сум');

    await page.getByTestId('tma-tab-booking').click();
    await page.getByTestId('tma-name-input').fill('Клиент из Mini App');
    await page.getByTestId('tma-phone-input').fill('935554433');
    await expect(page.getByTestId('tma-phone-input')).toHaveValue(
      '+998 (93) 555-44-33',
    );
    await page.getByTestId('tma-submit-btn').click();

    await expect(page.getByTestId('tma-booking-success')).toBeVisible();

    // Проверяем в админке, что заявка помечена как Telegram Mini App
    await page.goto('/admin');
    await page.getByTestId('admin-tab-feedback').click();
    await expect(page.getByTestId('admin-feedback-list')).toContainText(
      'Клиент из Mini App',
    );
    await expect(page.getByTestId('admin-feedback-list')).toContainText(
      'Telegram Mini App',
    );
  });

  test('6. Фиксированный подарок с мини-игрой: усложненная трасса и шкала 1 000 (5%) ... 100 000 (100%)', async ({
    page,
  }) => {
    await page.goto('/');

    const giftBtn = page.getByTestId('gift-game-trigger');
    await expect(giftBtn).toBeVisible();
    await giftBtn.click();

    const modal = page.getByTestId('minigame-modal');
    await expect(modal).toBeVisible();
    await expect(page.getByTestId('minigame-speed-tier')).toContainText(
      '80 км/ч (x1)',
    );
    await expect(modal).toContainText('1 000');
    await expect(modal).toContainText('100 000');
    await expect(modal).toContainText('100%');

    await page.getByTestId('minigame-start-btn').click();

    await expect(page.getByTestId('minigame-gameover')).toBeVisible({
      timeout: 20000,
    });

    const discountText = await page
      .getByTestId('minigame-discount-badge')
      .textContent();
    expect(discountText).toMatch(
      /(Ваша скидка: (5|10|15|20|30|45|60|75|90|100)%|Скидка: 0%)/,
    );
    await expect(page.getByTestId('minigame-retry-btn')).toBeVisible();
  });
});
