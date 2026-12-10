/**
 * Server-side source of truth for prices and channel access.
 * Never trust the price sent by the browser. Keep `amount` (in paise) in sync with
 * public/assets/js/data/config.js whenever you change a price.
 *
 * `channels` lists the environment variables that hold the private channel IDs.
 */
export const PLANS = {
  'cet-grad-10': {
    title: 'RSSB CET Graduation 10-Test Series',
    amount: 1000, // Rs 10
    channels: [{ env: 'CHANNEL_CET_ID', label: 'CET Test Series Channel' }],
  },
  'all-access-49': {
    title: 'RSSB 2027 All-Exams Pass',
    amount: 4900, // Rs 49
    channels: [
      { env: 'CHANNEL_CET_ID', label: 'CET Test Series Channel' },
      { env: 'CHANNEL_ALL_ID', label: 'All-Exams Channel' },
    ],
  },
};

/** Resolve a plan's channels to real chat IDs, skipping any that are not configured. */
export function channelsFor(env, plan) {
  return plan.channels
    .map((c) => ({ id: env[c.env], label: c.label }))
    .filter((c) => Boolean(c.id));
}
