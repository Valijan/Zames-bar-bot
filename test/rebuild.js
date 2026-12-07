// История пересылается темами вразнобой: инвентаризация пересчитывается в свой момент
import { handleUpdate } from '../lib/bot.js';
import { sent } from '../lib/telegram.js';
import { products } from '../lib/store.js';
const ok = (c, m) => { if (!c) { console.error('❌', m); process.exitCode = 1; } else console.log('✔', m); };
let id = 1;
const P = { id: 7, type: 'private' };
const send = async (text, fwd) => { const b = sent.length; await handleUpdate({ message: { message_id: id++, chat: P, from: { id: 7, first_name: 'ZXC' }, text, ...(fwd ? { forward_origin: { type: 'user', date: fwd } } : {}) } }); return sent.slice(b).map(x => x.text || '').join('\n'); };
const day = (d, h = 12) => Math.floor(new Date(`2026-12-0${d}T${String(h).padStart(2, '0')}:00:00+05:00`).getTime() / 1000);
await send('/start');
await send('/reset да');
await send('/import списание');
await send('Молоко 2 л', day(3));        // 03.12 списали 2 л
await send('/import приход');
await send('Молоко 12 л', day(1));       // 01.12 пришло 12 л
await send('/import инвентаризация');
await send('Молоко 10 л', day(2));       // 02.12 факт 10 л (недостача 2 л)
const o = await send('/import готово');
const p = await products();
ok(p['Молоко'].stock === 8000, `после пересчёта остаток 8 л (было бы 10 без пересчёта) — ${p['Молоко'].stock}`);
ok(/Пересчитал остатки/.test(o) && /инвентаризаций поправлено: 1/.test(o), 'инвентаризация пересчитана от момента 02.12');
