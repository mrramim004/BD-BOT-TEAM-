module.exports.config = {
  name: "textoff",
  version: "4.0.0",
  hasPermssion: 1,
  credits: "乛 M𝆠፝֟R ཐི༏ཋྀ JU𝆠፝֟W𝆠፝֟ELꜛཐི༏ཋྀ࿐",
  description: "গ্রুপ টেক্সট অফ সিস্টেম",
  commandCategory: "group",
  usages: "textoff | textoff 30m | textoff 2h | textoff on",
  cooldowns: 3
};

const CREDIT = module.exports.config.credits;

// ================== CREDIT PROTECTION ==================
// ক্রেডিট বদলালে বা মুছলে কমান্ড আর কাজ করবে না, শুধু সতর্কতা দেখাবে।
const CREDIT_HASH = "8f74924e81a157abaf089d90717e48a4949617a7379d20a2df567cb0ab0dad81";
const creditOK = () => {
  try {
    const c = module.exports.config && module.exports.config.credits;
    return require("crypto").createHash("sha256").update(String(c), "utf8").digest("hex") === CREDIT_HASH
      && CREDIT === c;
  } catch (e) { return false; }
};
const CREDIT_WARN = () => `⛔ সতর্কতা: ক্রেডিট পরিবর্তন করা হয়েছে!
━━━━━━━━━━━━━━━━━━
🔒 এই কমান্ডের ক্রেডিট বদলানো বা মুছে ফেলা নিষিদ্ধ।
❌ তাই কমান্ডটি এখন কাজ করবে না।
✅ ঠিক করতে আসল ক্রেডিট ফিরিয়ে দাও:
${CREDIT_ORIGINAL}`;
const CREDIT_ORIGINAL = "乛 M𝆠፝֟R ཐི༏ཋྀ JU𝆠፝֟W𝆠፝֟ELꜛཐི༏ཋྀ࿐";

// ================== STORAGE ==================
const textOff = {};
const pendingKick = {};

// ================== HELPERS ==================
const send = (api, body, threadID, replyTo) =>
  new Promise(resolve => {
    try {
      api.sendMessage(body, threadID, (err, info) => resolve(err ? null : info), replyTo);
    } catch (e) { resolve(null); }
  });

const bn = n => String(n).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[d]);

function msToHuman(ms) {
  if (ms <= 0) return "০ সেকেন্ড";
  const total = Math.ceil(ms / 1000);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const out = [];
  if (d) out.push(bn(d) + " দিন");
  if (h) out.push(bn(h) + " ঘণ্টা");
  if (m) out.push(bn(m) + " মিনিট");
  if (s && !d && !h) out.push(bn(s) + " সেকেন্ড");
  return out.join(" ");
}

function clockStr(ts) {
  return new Date(ts).toLocaleString("en-US", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
}

// ================== PARSE ==================
// 30s, 10m, 2h, 1d  |  কিছু না দিলে পার্মানেন্ট
function parseTime(args) {
  if (!args[0]) return { perma: true, ms: null, txt: "পার্মানেন্ট" };
  const x = args.join("").toLowerCase();
  const r = x.match(/^(\d+)(s|m|h|d)$/);
  if (!r) return { invalid: true };
  const n = parseInt(r[1], 10);
  const mult = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[r[2]];
  const unit = { s: "সেকেন্ড", m: "মিনিট", h: "ঘণ্টা", d: "দিন" }[r[2]];
  if (n <= 0) return { invalid: true };
  return { perma: false, ms: n * mult, txt: `${bn(n)} ${unit}` };
}

// ================== UI BUILDER ==================
function buildTextOffNotice(data) {
  const line = "━━━━━━━━━━━━━━━━━━";
  const durationLine = data.perma ? "♾️ সময়: পার্মানেন্ট" : `⏱️ সময়: ${data.time}`;
  const openLine = data.perma
    ? "🔓 কখন খুলবে: অ্যাডমিন নিজে \"textoff on\" দিলে তবেই খুলবে"
    : `🔓 কখন খুলবে: ${msToHuman(data.end - Date.now())} পর (আনুমানিক ${clockStr(data.end)} এ) নিজে নিজেই খুলে যাবে`;
  return `🔇 টেক্সট অফ চালু হয়েছে
${line}
🚫 এখন থেকে অ্যাডমিন ছাড়া কেউ এই গ্রুপে মেসেজ দিতে পারবে না।
${durationLine}
${openLine}
${line}
⚠️ নিয়ম ভাঙলে ১০ সেকেন্ডের মধ্যে গ্রুপ থেকে কিক করা হবে।
👑 ক্রেডিট: ${CREDIT}`;
}

function buildWarnNotice(name, data) {
  const remain = data.perma ? "পার্মানেন্ট (অ্যাডমিন না খোলা পর্যন্ত)" : `${msToHuman(data.end - Date.now())} বাকি`;
  return `⚠️ সতর্কতা
━━━━━━━━━━━━━━━━━━
👤 @${name}
🔇 এখন টেক্সট অফ চলছে, মেসেজ দেওয়া নিষেধ!
⏳ খুলতে: ${remain}
🥾 ১০ সেকেন্ডের মধ্যে কিক করা হবে।
👑 ${CREDIT}`;
}

function buildKickNotice(name) {
  return `🥾 কিক
━━━━━━━━━━━━━━━━━━
👤 @${name}
📌 কারণ: টেক্সট অফ ভঙ্গ করেছে
👑 ${CREDIT}`;
}

const ADMIN_ONLY = `⛔ শুধু গ্রুপ অ্যাডমিনরা এই কমান্ড ব্যবহার করতে পারবে।
👑 ${CREDIT}`;

// ================== CORE ==================
const BOT_NOT_ADMIN = () => `⛔ বট এখানে অ্যাডমিন না!
━━━━━━━━━━━━━━━━━━
🤖 টেক্সট অফ চালাতে বটকে আগে এই গ্রুপের অ্যাডমিন বানাও।
🥾 অ্যাডমিন ছাড়া বট নিয়ম ভঙ্গকারীকে কিক করতে পারে না।
✅ বটকে অ্যাডমিন বানিয়ে তারপর আবার কমান্ড দাও।
👑 ${CREDIT}`;

async function botIsAdmin(api, threadID) {
  try {
    const info = await api.getThreadInfo(threadID);
    const botID = String(api.getCurrentUserID());
    return (info.adminIDs || []).map(i => String(i.id)).includes(botID);
  } catch (e) { return false; }
}

async function turnOff(api, threadID, senderID, args) {
  if (!(await botIsAdmin(api, threadID))) return send(api, BOT_NOT_ADMIN(), threadID);
  const t = parseTime(args);
  if (t.invalid) {
    return send(api,
      `❌ সময় ঠিকভাবে দাওনি।
উদাহরণ:
• textoff → পার্মানেন্ট
• textoff 30m → ৩০ মিনিট
• textoff 2h → ২ ঘণ্টা
• textoff 1d → ১ দিন
• textoff on → চালু করতে`, threadID);
  }

  // আগের টাইমার/নোটিশ থাকলে পরিষ্কার করো
  if (textOff[threadID]) {
    if (textOff[threadID].timer) clearTimeout(textOff[threadID].timer);
    if (textOff[threadID].noticeMsgID) { try { await api.unsendMessage(textOff[threadID].noticeMsgID); } catch (e) {} }
  }

  const data = {
    active: true,
    owner: senderID,
    perma: t.perma,
    end: t.perma ? null : Date.now() + t.ms,
    time: t.txt,
    noticeMsgID: null,
    timer: null
  };
  textOff[threadID] = data;

  const info = await send(api, buildTextOffNotice(data), threadID);
  if (info) data.noticeMsgID = info.messageID;

  if (!t.perma) {
    data.timer = setTimeout(() => turnOn(api, threadID, true), t.ms);
  }
}

async function turnOn(api, threadID, auto) {
  const data = textOff[threadID];
  if (!data) {
    return send(api, "ℹ️ এই গ্রুপে টেক্সট অফ আগে থেকেই বন্ধ আছে (মেসেজ দেওয়া যাবে)।", threadID);
  }
  if (data.timer) clearTimeout(data.timer);
  delete textOff[threadID];
  delete pendingKick[threadID];
  if (data.noticeMsgID) { try { await api.unsendMessage(data.noticeMsgID); } catch (e) {} }

  const info = await send(api,
    `✅ টেক্সট অফ শেষ${auto ? " (সময় শেষ হয়েছে)" : ""}!
এখন সবাই মেসেজ দিতে পারবে।
👑 ${CREDIT}`, threadID);
  if (info) setTimeout(() => { try { api.unsendMessage(info.messageID); } catch (e) {} }, 120000);
}

// বট অ্যাডমিন (config.json এর ADMINBOT / OPERATOR) বা গ্রুপ অ্যাডমিন হলেই true
function isBotAdmin(uid) {
  try {
    const cfg = (global.config) || {};
    const list = [].concat(cfg.ADMINBOT || [], cfg.OPERATOR || [], cfg.NDH || []).map(String);
    return list.includes(String(uid));
  } catch (e) { return false; }
}

async function isAdmin(api, threadID, uid) {
  if (isBotAdmin(uid)) return true;
  try {
    const info = await api.getThreadInfo(threadID);
    return (info.adminIDs || []).map(i => String(i.id)).includes(String(uid));
  } catch (e) { return false; }
}

// ================== RUN ==================
module.exports.run = async function ({ api, event, args }) {
  const { threadID, senderID } = event;
  if (!creditOK()) return send(api, CREDIT_WARN(), threadID);
  // অনুমতি ফ্রেমওয়ার্ক (hasPermssion: 1) আগেই যাচাই করেছে, তাই এখানে দ্বিতীয়বার আটকানো হয়নি।

  const first = (args[0] || "").toLowerCase();
  if (first === "on") return turnOn(api, threadID, false);
  if (first === "off") args = args.slice(1); // "textoff off 30m" ও কাজ করবে
  return turnOff(api, threadID, senderID, args);
};

// ================== EVENT ==================
module.exports.handleEvent = async function ({ api, event }) {
  const { threadID, senderID, messageID, body } = event;
  if (!creditOK()) {
    // টেক্সট অফ চালু থাকলেও সেটা শেষ করে দেওয়া হবে, কিক-ও হবে না
    if (textOff[threadID]) {
      if (textOff[threadID].timer) clearTimeout(textOff[threadID].timer);
      delete textOff[threadID];
      delete pendingKick[threadID];
    }
    return;
  }
  if (!body && !textOff[threadID]) return;

  const botID = api.getCurrentUserID();
  if (String(senderID) === String(botID)) return;

  // "text off 1m" / "text on" (মাঝখানে স্পেস দিয়ে লিখলেও কাজ করবে, অ্যাডমিনদের জন্য)
  if (body) {
    const m = body.trim().match(/^[^\w\s]?\s*text\s+(off|on)\b\s*(.*)$/i);
    if (m) {
      if (!(await isAdmin(api, threadID, senderID))) return;
      if (m[1].toLowerCase() === "on") return turnOn(api, threadID, false);
      const rest = m[2].trim() ? m[2].trim().split(/\s+/) : [];
      return turnOff(api, threadID, senderID, rest);
    }
  }

  const data = textOff[threadID];
  if (!data || !data.active) return;

  // সময় শেষ হয়ে গেলে (যদি টাইমার মিস হয়)
  if (!data.perma && Date.now() >= data.end) return turnOn(api, threadID, true);

  if (String(senderID) === String(data.owner)) return;
  if (await isAdmin(api, threadID, senderID)) return;

  // একই ইউজারের জন্য একবারই সতর্কতা + কিক টাইমার
  if (!pendingKick[threadID]) pendingKick[threadID] = {};
  if (pendingKick[threadID][senderID]) return;

  let name = "User";
  try { name = (await api.getUserInfo(senderID))[senderID]?.name || "User"; } catch (e) {}

  const warn = await send(api, buildWarnNotice(name, data), threadID, messageID);

  pendingKick[threadID][senderID] = {
    timer: setTimeout(async () => {
      delete pendingKick[threadID]?.[senderID];
      if (!textOff[threadID]) return; // এর মধ্যে টেক্সট অন হয়ে গেলে কিক হবে না
      const kickText = buildKickNotice(name);
      let edited = false;
      if (warn && api.editMessage) {
        try { await api.editMessage(kickText, warn.messageID); edited = true; } catch (e) {}
      }
      if (!edited) await send(api, kickText, threadID);
      setTimeout(() => {
        try { api.removeUserFromGroup(senderID, threadID); } catch (e) {}
      }, 2000);
    }, 10000)
  };
};

// ================== UNSEND CLEANUP ==================
module.exports.onMessageUnsend = async function ({ api, event }) {
  const { threadID, senderID } = event;
  const p = pendingKick[threadID]?.[senderID];
  if (!p) return;
  clearTimeout(p.timer);
  delete pendingKick[threadID][senderID];
};
