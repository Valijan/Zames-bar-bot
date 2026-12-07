// «Мята ..» текстом + фото накладной от того же человека — проблема снимается
import { handleUpdate } from '../lib/bot.js';
import { sent } from '../lib/telegram.js';
import { products } from '../lib/store.js';
process.env.GEMINI_API_KEY = 'x';
delete process.env.QUIET;
const ok = (c, m) => { if (!c) { console.error('❌', m); process.exitCode = 1; } else console.log('✔', m); };
globalThis.fetch = async (u) => {
  const url = String(u);
  if (url.includes('/models?')) return { json: async () => ({ models: [{ name: 'models/gemini-3.5-flash', supportedGenerationMethods: ['generateContent'] }] }) };
  if (url.includes('generativelanguage')) return { json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ items: [{ name: 'Мята', qty: 300, unit: 'г', sum: 45000 }] }) }] } }] }) };
  return { arrayBuffer: async () => Uint8Array.from(Buffer.from('p1')).buffer };
};
const G = { id: -1009, type: 'supergroup' };
const topic = { is_topic_message: true, message_thread_id: 3, reply_to_message: { forum_topic_created: { name: 'Приход' } } };
await handleUpdate({ message: { message_id: 1, chat: { id: 7, type: 'private' }, from: { id: 7 }, text: '/start' } });
let b = sent.length;
await handleUpdate({ message: { message_id: 2, chat: G, from: { id: 8, first_name: 'Камрон' }, text: 'Лимон 1 кг\nМята ..', ...topic } });
ok(sent.slice(b).some(x => x.chat_id === 7 && /Мята/.test(x.text)), 'текст без количества — владельцу пришла проблема');
b = sent.length;
await handleUpdate({ message: { message_id: 3, chat: G, from: { id: 8, first_name: 'Камрон' }, photo: [{ file_id: 'f1', file_unique_id: 'f1', width: 800, height: 800 }], ...topic } });
const p = await products();
ok(p['Мята'].stock === 300, 'с фото записано 300 г мяты');
ok(sent.slice(b).some(x => x.chat_id === 7 && /Снял проблему/.test(x.text)), 'проблема снята — количество взято с фото');
b = sent.length;
await handleUpdate({ message: { message_id: 4, chat: { id: 7, type: 'private' }, from: { id: 7 }, text: '/problems' } });
ok(sent.slice(b).some(x => /Проблем нет/.test(x.text)), '/problems пуст');
// обратный порядок: сначала фото, потом «Мята ..»
b = sent.length;
await handleUpdate({ message: { message_id: 5, chat: G, from: { id: 8, first_name: 'Камрон' }, photo: [{ file_id: 'f2', file_unique_id: 'f2', width: 800, height: 800 }], ...topic } });
await handleUpdate({ message: { message_id: 6, chat: G, from: { id: 8, first_name: 'Камрон' }, text: 'Лимон 1 кг\nМята ..', ...topic } });
ok(!sent.slice(b).some(x => x.chat_id === 7 && /🤔/.test(x.text || '')), 'фото раньше текста — проблема не заводится');
