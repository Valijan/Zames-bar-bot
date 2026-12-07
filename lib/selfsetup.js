// Бот сам обновляет свои настройки в Telegram после выхода новой версии — ссылку /api/setup открывать не нужно.
import { tg, TOKEN } from './telegram.js';
import { redis } from './redis.js';
export const SETUP_VERSION = 'v-stealth-3';

export async function applyMenus(post) {
  const list = [
    ['problems', 'Что бот не понял'], ['fix', 'Исправить: /fix 3 = Молоко'], ['skip', 'Убрать из /problems'], ['log', 'Последние записи'],
    ['day', 'Отчёт за день'], ['month', 'Продажи за месяц'], ['order', 'Что заказать'], ['supplier', 'Фирмы и их продукты'], ['prices', 'Цены поставщиков'], ['calc', 'Цена новой позиции'], ['dept', 'Склады цехов'], ['shifts', 'Смены и недостачи'], ['shift', 'Кто на смене'], ['sheet', 'Google Таблица'], ['import', 'Загрузить старые сообщения'], ['del', 'Удалить записи по номерам из /log'], ['trash', 'Удалённые записи'], ['restore', 'Вернуть удалённую запись'], ['pack', 'Фасовка: /pack Молоко 1 л'], ['reset', 'Начать учёт с нуля'], ['stock', 'Остатки'], ['report', 'Отчёт: /report 16.11-20.11'], ['foodcost', 'Фудкост по позициям'],
    ['tk', 'Техкарта: /tk ассам'], ['done', 'Внести продажи из фото'], ['cancel', 'Сбросить черновик продаж'],
    ['price', 'Цена: /price Молоко 1 л 12000'], ['alias', 'Синоним продукта'], ['undo', 'Отменить мою последнюю операцию'],
    ['topic', 'Назначить тип теме'], ['id', 'id чата'], ['help', 'Как пользоваться'],
  ].map(([command, description]) => ({ command, description }));
  // Скрытый режим: в группах меню «/» пустое (участники не видят команд бота), в личке — полное,
  // а владельцу в рабочей группе — тоже полное (видит только он).
  await post('deleteMyCommands', {});
  await post('deleteMyCommands', { scope: { type: 'all_group_chats' } });
  const cmds = await post('setMyCommands', { commands: list, scope: { type: 'all_private_chats' } });
  const owner = await redis('GET', 'owner').catch(() => null);
  const groups = (process.env.ALLOWED_CHATS || '').split(',').map(x => x.trim()).filter(x => x.startsWith('-'));
  const ownerMenu = [];
  for (const g of groups) if (owner) ownerMenu.push((await post('setMyCommands', { commands: list, scope: { type: 'chat_member', chat_id: g, user_id: +owner } })).ok);
  return { cmds, ownerMenu };
}

// Вызывается на каждом входящем сообщении; реально работает один раз на версию
export async function selfSetup() {
  if (process.env.MEMORY_DB || !TOKEN()) return;
  if ((await redis('GET', 'setup_ver')) === SETUP_VERSION) return;
  await redis('SET', 'setup_ver', SETUP_VERSION);
  const info = (await tg('getWebhookInfo', {})).result || {};
  if (info.url && info.max_connections !== 1) {
    // тот же адрес и секрет, без сброса очереди — только по одному сообщению за раз
    await tg('setWebhook', { url: info.url, secret_token: process.env.WEBHOOK_SECRET || undefined, allowed_updates: ['message'], max_connections: 1 });
  }
  await applyMenus(tg);
}
