const { Telegraf, Markup } = require('telegraf');
const fs = require('fs');

const bot = new Telegraf('8554903734:AAHgpCwEjgE8sHX5-EQ4jVkSyj9YoP2dr6U');
const PAYMENT_TOKEN = '371317599:TEST:1767272654041';

const ADMIN_ID = 7132508891; 
const FEEDBACK_CHANNEL = '@geminitest'; 
const USERS_FILE = 'users.json';
const PAYMENTS_FILE = 'payments.json';

let broadcastMode = false; // Admin xabar yuborish rejimi
let userStates = new Map(); // Foydalanuvchi holatlari uchun

// Foydalanuvchilarni fayldan yuklash (Doimiy statistika uchun)
let userList = [];
if (fs.existsSync(USERS_FILE)) {
    try {
        userList = JSON.parse(fs.readFileSync(USERS_FILE));
    } catch (e) {
        userList = [];
    }
}

// To'lovlarni fayldan yuklash
let totalPayments = 0;
if (fs.existsSync(PAYMENTS_FILE)) {
    try {
        totalPayments = JSON.parse(fs.readFileSync(PAYMENTS_FILE));
    } catch (e) {
        totalPayments = 0;
    }
}

// Foydalanuvchini saqlash funksiyasi
const saveUser = (userId) => {
    if (!userList.includes(userId)) {
        userList.push(userId);
        fs.writeFileSync(USERS_FILE, JSON.stringify(userList));
    }
};

// To'lovni saqlash funksiyasi
const savePayment = () => {
    totalPayments++;
    fs.writeFileSync(PAYMENTS_FILE, JSON.stringify(totalPayments));
};

// --- START ---
bot.start(async (ctx) => {
    saveUser(ctx.from.id);
    try {
        return await ctx.replyWithAnimation(
            { source: 'start.mp4' },
            {
                caption: `Assalomu alaykum! *Croz Seller Botiga* xush kelibsiz.`,
                parse_mode: 'Markdown',
                ...Markup.inlineKeyboard([
                    [Markup.button.callback('⭐️ Stars sotib olish', 'buy_stars')],
                    [Markup.button.callback('💎 Premium sotib olish', 'buy_prem')],
                    [
                        Markup.button.url('🧑‍💻 Admin', 'https://t.me/Abduravufov'),
                        Markup.button.url('📑 Otzivlar', 'https://t.me/geminitest')
                    ],
                    [Markup.button.callback('⁉️ Bu qanday ishlaydi', 'bqi'), Markup.button.callback('📖 Qo\'llanma', 'qol')],
                    [Markup.button.callback('💎 Adminga savol', 'sms')],
                ])
            }
        );
    } catch (e) { console.error("Start xatosi:", e.message); }
});

// --- ADMIN PANEL ---
bot.command('admin', (ctx) => {
    if (ctx.from.id !== ADMIN_ID) return ctx.reply("Siz admin emassiz ❌");

    return ctx.reply("👨‍💻 **Admin Panelga xush kelibsiz**", {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
            [Markup.button.callback('📊 Statistika', 'admin_stats')],
            [Markup.button.callback('📢 Xabar yuborish', 'admin_broadcast')],
            [Markup.button.callback('❌ Yopish', 'admin_close')]
        ])
    });
});

bot.action('admin_stats', (ctx) => {
    ctx.answerCbQuery();
    ctx.reply(`📊 **Bot statistikasi:**\n\n👤 Jami foydalanuvchilar: ${userList.length} ta\n💰 Jami to'lovlar: ${totalPayments} ta`);
});

bot.action('admin_broadcast', (ctx) => {
    ctx.answerCbQuery();
    broadcastMode = true;
    ctx.reply("📢 Xabarni yozing (barcha foydalanuvchilarga yuboriladi):");
});

bot.action('admin_close', (ctx) => ctx.deleteMessage());

// Admin xabar yuborish
bot.on('text', (ctx) => {
    if (ctx.from.id === ADMIN_ID && broadcastMode) {
        broadcastMode = false;
        const message = ctx.message.text;
        let sentCount = 0;
        userList.forEach(userId => {
            bot.telegram.sendMessage(userId, `📢 **Admin xabari:**\n\n${message}`, { parse_mode: 'Markdown' }).then(() => sentCount++).catch(e => console.error(`Xabar yuborishda xato ${userId}:`, e.message));
        });
        ctx.reply(`✅ Xabar ${userList.length} foydalanuvchiga yuborildi!`);
    } else if (userStates.get(ctx.from.id) === 'asking') {
        userStates.delete(ctx.from.id);
        const question = ctx.message.text;
        const user = ctx.from;
        const adminMessage = `❓ **Yangi savol!**\n\n👤 Foydalanuvchi: ${user.first_name} (@${user.username || 'username yo\'q'})\n🆔 ID: ${user.id}\n\n💬 Savol: ${question}`;
        bot.telegram.sendMessage(ADMIN_ID, adminMessage);
        ctx.reply("✅ Savolingiz adminga yuborildi! Tez orada javob beriladi.");
    }
});

// Foydalanuvchi savol berish
bot.action('sms', (ctx) => {
    ctx.answerCbQuery();
    userStates.set(ctx.from.id, 'asking');
    ctx.reply("❓ Savolingizni yozing:");
});

// --- TO'LOV TIZIMI ---
const sendInvoice = (ctx, amount, label) => {
    return ctx.replyWithInvoice({
        title: label,
        description: `Telegram hisobingiz uchun ${label}`,
        payload: `stars_payload_${label}`,
        provider_token: PAYMENT_TOKEN,
        currency: 'UZS',
        prices: [{ label: label, amount: amount * 100 }], 
        start_parameter: 'get-stars'
    }).catch(e => console.error("Invoice xatosi:", e.message));
};

// Stars Actionlar
bot.action('buy_stars', (ctx) => {
    ctx.answerCbQuery();
    return ctx.reply('Kerakli paketni tanlang:', 
        Markup.inlineKeyboard([
            [Markup.button.callback('⭐ 50 - 15.000', 'buy_50'), Markup.button.callback('⭐ 100 - 28.000', 'buy_100')],
            [Markup.button.callback('⭐ 150 - 47.000', 'buy_150'), Markup.button.callback('⭐ 200 - 56.000', 'buy_200')],
            [Markup.button.callback('⭐ 250 - 69.000', 'buy_250'), Markup.button.callback('⭐ 300 - 88.000', 'buy_300')],
            [Markup.button.callback('⭐ 1000 - 267.000', 'buy_1000')],
            [Markup.button.callback('⬅️ Orqaga', 'back_to_start')]
        ])
    );
});

// Premium Actionlar
bot.action('buy_prem', (ctx) => {
    ctx.answerCbQuery();
    return ctx.reply('Premium muddatini tanlang:', 
        Markup.inlineKeyboard([
            [Markup.button.callback('💎 3 oylik - 180.000', 'buy_3'), Markup.button.callback('💎 6 oylik - 235.000', 'buy_6')],
            [Markup.button.callback('💎 12 oylik - 415.000', 'buy_12')],
            [Markup.button.callback('⬅️ Orqaga', 'back_to_start')]
        ])
    );
});

// Bu qanday ishlaydi
bot.action('bqi', (ctx) => {
    ctx.answerCbQuery();
    const helpText = 
        "⭐ *Qanday ishlaydi Stars xaridi?*\n" +
        "> Bot avtomatik ravishda yulduzlarni foydali kursda xarid qiladi va ularni sizning hisobingizga o'tkazib beradi\\. Yulduzlar 5 daqiqa ichida hisobingizga tushadi\\.\n\n" +
        "❗ *Yulduzlar to'liq hajmda keladi (komissiyasiz)*\n\n" +
        "💎 *Qanday ishlaydi Premium xaridi?*\n" +
        "> Xuddi Stars kabi, Premium obunasi ham hisobingizga sovg'a \\(gift\\) ko'rinishida yuboriladi\\. Faqat muddatni tanlasangiz kifoya\\.";

    return ctx.reply(helpText, {
        parse_mode: 'MarkdownV2',
        ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'back_to_start')]])
    });
});

// Qo'llanma
bot.action('qol', async (ctx) => {
    ctx.answerCbQuery();
    try {
        return await ctx.replyWithAnimation(
            { source: 'manual.mp4' },
            {
                caption: `Bu botdan qanday foydalanish bo'yicha qo'llanma.`,
                parse_mode: 'Markdown',
                ...Markup.inlineKeyboard([[Markup.button.callback('⬅️ Orqaga', 'back_to_start')]])
            }
        );
    } catch (e) { console.error("Qo'llanma xatosi:", e.message); }
});

// Orqaga qaytish
bot.action('back_to_start', (ctx) => {
    ctx.answerCbQuery();
    return ctx.deleteMessage(); 
});

// Paket Actionlari
bot.action('buy_50', (ctx) => sendInvoice(ctx, 15000, '50 Stars'));
bot.action('buy_100', (ctx) => sendInvoice(ctx, 28000, '100 Stars'));
bot.action('buy_150', (ctx) => sendInvoice(ctx, 47000, '150 Stars'));
bot.action('buy_200', (ctx) => sendInvoice(ctx, 56000, '200 Stars'));
bot.action('buy_250', (ctx) => sendInvoice(ctx, 69000, '250 Stars'));
bot.action('buy_300', (ctx) => sendInvoice(ctx, 88000, '300 Stars'));
bot.action('buy_1000', (ctx) => sendInvoice(ctx, 267000, '1000 Stars'));
bot.action('buy_3', (ctx) => sendInvoice(ctx, 180000, '3 oylik premium'));
bot.action('buy_6', (ctx) => sendInvoice(ctx, 235000, '6 oylik premium'));
bot.action('buy_12', (ctx) => sendInvoice(ctx, 415000, '12 oylik premium'));

bot.on('pre_checkout_query', (ctx) => ctx.answerPreCheckoutQuery(true));

// Muvaffaqiyatli to'lov xabarlari
bot.on('successful_payment', async (ctx) => {
    const user = ctx.from;
    saveUser(user.id); // To'lov qilgan foydalanuvchini qo'shish
    savePayment(); // To'lovni sanash
    const payment = ctx.message.successful_payment;
    const productName = payment.invoice_payload.replace('stars_payload_', '');

    // 1. Foydalanuvchiga
    await ctx.reply('To\'lov muvaffaqiyatli yakunlandi! Rahmat. ✅');

    // 2. Adminga xabar (Shaxsiyga)
    const adminLog = `💰 **YANGI SOTUV!**\n\n👤 Xaridor: ${user.first_name}\n🆔 ID: ${user.id}\n📦 Mahsulot: ${productName}\n💵 Summa: ${payment.total_amount / 100} UZS`;
    await bot.telegram.sendMessage(ADMIN_ID, adminLog);

    // 3. Kanalga (Otziv)
    try {
        await ctx.telegram.sendMessage(FEEDBACK_CHANNEL, `🛍 **Yangi xarid!**\n\n👤 **Xaridor:** ${user.first_name}\n📦 **Mahsulot:** ${productName}\n✅ **Holat:** To'landi`, { parse_mode: 'Markdown' });
    } catch (err) { console.error("Kanalga yuborishda xato:", err.message); }
});

bot.launch({ dropPendingUpdates: true }).then(() => console.log("✅ Bot ishga tushdi!"));

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));