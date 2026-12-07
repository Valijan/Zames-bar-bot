// Скрытый режим: в группе бот невидим, проблемы — владельцу, /fix, команды из меню «/»
import { handleUpdate } from '../lib/bot.js';
import { sent } from '../lib/telegram.js';
import { products } from '../lib/store.js';
delete process.env.QUIET;
let id = 1;
const OWNER = 7, MATE = 8;
const P = { id: OWNER, type: 'private' }, G = { id: -1001234, type: 'supergroup' };
const send = async (text, chat = G, topic, from = OWNER, name = 'Валижон') => { const b = sent.length; await handleUpdate({ message: { message_id: id++, chat, from: { id: from, first_name: name }, text, ...(topic ? { is_topic_message: true, message_thread_id: 5, reply_to_message: { forum_topic_created: { name: topic } } } : {}) } }); return sent.slice(b); };
const txt = l => l.map(x => x.text || '').join('\n');
const ok = (c, m) => { if (!c) { console.error('❌', m); process.exitCode = 1; } else console.log('✔', m); };
const inGroup = l => l.filter(x => x.chat_id === G.id && x.method !== 'deleteMessage');

await send('/start', P);
let l = await send('Молоко 2 л', G, 'Списание', MATE, 'Камрон');
ok(inGroup(l).length === 0, 'записал — в группе ни ответа, ни реакции');
let p = await products();
ok(p['Молоко'].stock === -2000, 'списание записано');
l = await send('Малако 1 л\nЛимон 300 г', G, 'Списание', MATE, 'Камрон');
ok(inGroup(l).length === 0, 'не понял — в группе тишина');
ok(l.some(x => x.chat_id === OWNER && /Камрон/.test(x.text) && /Малако/.test(x.text)), 'владельцу сразу пришло, что не понято и от кого');
l = await send('/stock', G, null, MATE, 'Камрон');
ok(l.length === 0, 'команда напарника в группе игнорируется');
l = await send('/stock', G);
ok(l.some(x => x.method === 'deleteMessage' && x.chat_id === G.id) && inGroup(l).length === 0 && l.some(x => x.chat_id === OWNER && /Остатки/.test(x.text)), 'команда владельца: удалена из группы, ответ в личке');
l = await send('/problems', P);
ok(/Малако/.test(txt(l)) && /\/fix 1/.test(txt(l)) && /Молоко/.test(txt(l)) && /t\.me\/c\/1234\/5\//.test(txt(l)), '/problems: номер, подсказка «Молоко», ссылка на сообщение');
p = await products();
const lemon = p['Лимон'].stock;
l = await send('/fix 1 = Молоко', P);
p = await products();
ok(/Запомнил/.test(txt(l)) && p['Молоко'].stock === -3000 && p['Лимон'].stock === lemon, '/fix: запомнил слово, провёл только непонятую строку (лимон не задвоен)');
l = await send('/problems', P);
ok(/Проблем нет/.test(txt(l)), 'после /fix список пуст');
// команда из меню без текста → бот спрашивает, следующее сообщение — продолжение
l = await send('/price', P);
ok(l[0].reply_markup?.force_reply && /Молоко 1 л 12000/.test(l[0].text), '/price без текста: бот спрашивает');
l = await send('Сливки 10% 1 л 32000', P);
ok(/Сливки 10%: 32 000 сум за 1 л/.test(txt(l)), 'ответ принят как продолжение /price');
l = await send('/price', G);
ok(inGroup(l).length === 0 && l.some(x => x.chat_id === OWNER && x.reply_markup?.force_reply), '/price из группы: вопрос пришёл в личку');
l = await send('Ассам 1 кг 680000', P);
ok(/Ассам: 680 000 сум за 1 кг/.test(txt(l)), 'ответ в личке после команды из группы');
// латиница и опечатка
l = await send('Moloko 1 l\nLimon 500 gr', G, 'Списание', MATE, 'Камрон');
p = await products();
ok(p['Молоко'].stock === -4000 && p['Лимон'].stock === lemon - 500, 'латиница: «Moloko 1 l», «Limon 500 gr»');
l = await send('/skip все', P);
ok(/очищен/.test(txt(l)), '/skip все');

// ---- старые ошибки (формат до обновления) → /fix все ----
const { redis } = await import('../lib/redis.js');
p = await products();
const milk0 = p['Молоко'].stock, lem0 = p['Лимон'].stock;
// частично записанное сообщение: лимон записался, «Малакоо» — нет (старый бот сохранил только текст)
await send('Лимон 200 г\nМлко 2 л', G, 'Списание', MATE, 'Камрон');
await send('/skip все', P); // убрать новую запись, оставить имитацию старой
await redis('RPUSH', `problems:${G.id}`, JSON.stringify({ t: Date.now(), who: 'Камрон', text: 'Списание: не нашёл Млко ' }));
// целиком не записанное старое
await redis('RPUSH', `problems:${G.id}`, JSON.stringify({ t: Date.now() - 86400000 * 3, who: 'Камрон', text: 'Списание: не нашёл продукты Шокалад' }));
l = await send('/problems', P);
ok(/Млко/.test(txt(l)) && /количества нет/.test(txt(l)), 'старые записи видны в /problems');
await send('/alias млко = Молоко', P);
l = await send('/fix все', P); 
p = await products();
ok(p['Молоко'].stock === milk0 - 2000 && p['Лимон'].stock === lem0 - 200, '/fix все: старая запись проведена: 2 л, лимон не задвоен');
ok(/Осталось 1/.test(txt(l)), 'без количества — осталось в списке');
// вставка истории: уже записанное не задваивается, новое вносится
l = await send('Камрон, [07 дек. 2026 в 10:00]\nЛимон 200 г\nМлко 2 л\n\nКамрон, [07 дек. 2026 в 11:00]\nСписание\nМолоко 1 л', P);
p = await products();
ok(p['Молоко'].stock === milk0 - 3000 && p['Лимон'].stock === lem0 - 200, 'вставка истории: записанное пропущено, новое внесено');
