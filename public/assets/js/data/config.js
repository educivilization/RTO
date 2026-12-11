/**
 * Central site configuration.
 * Update the Telegram username, UPI details, pricing or offer date here.
 * Larger datasets live next to this file in /data (syllabus, schedule, FAQs...).
 */
const APP_CONFIG = {
  // Online payment (Razorpay + automatic Telegram invite). Set to false to show only manual UPI.
  onlinePayment: false,
  botUsername: "rssbtestonline_bot",
  siteName: "rssbtest.online",
  adminTelegramUsername: "rssbtestonline",
  publicChannelUrl: "https://t.me/rssbtestonline",
  upiId: "educivil@ptyes",
  bankingName: "Pankaj Meena",
  offerEndDate: "31 Jan 2027",
  supportHours: "8:00 AM – 10:00 PM IST",
  plans: {
    "cet-grad-10": {
      id: "cet-grad-10",
      title: "RSSB CET Graduation 10-Test Series",
      price: 10,
      mrp: 99,
      preFilledText: "Hi Admin, I paid Rs 10 for RSSB CET Graduation 10-Test Series. Attaching screenshot."
    },
    "all-access-49": {
      id: "all-access-49",
      title: "RSSB 2027 All-Exams Pass (All Test Series)",
      price: 49,
      mrp: 299,
      preFilledText: "Hi Admin, I paid Rs 49 for RSSB 2027 All-Access Pass. Attaching screenshot."
    }
  },
};
