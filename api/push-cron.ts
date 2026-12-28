// 毎晩21時ごろ（Vercel Cron・UTC 12時）、今日の来園がまだ記録されていない人に知らせる。
// 記録 = 来園（users/{uid}/visits）と見つけたもの（users/{uid}/finds）。どちらも date は端末の日付の YYYY-MM-DD。
// 直近30日に1回も記録がない人には送らない（使っていない人を追いかけない）。
import { runCron, daysBetween } from './_push';
import type { PushMessage, Req, Res } from './_push';

const ACTIVE_DAYS = 30;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** today（JST の YYYY-MM-DD）から n 日前 */
export function daysBefore(today: string, n: number): string {
  return new Date(Date.parse(`${today}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
}

/** 今日の記録がまだ・かつ直近30日（昨日まで）に記録がある → 知らせる */
export function shouldRemind(dates: string[], today: string): boolean {
  const valid = dates.filter((d) => DATE_RE.test(d));
  if (valid.includes(today)) return false;
  return valid.some((d) => {
    const n = daysBetween(d, today);
    return n >= 1 && n <= ACTIVE_DAYS;
  });
}

export function buildMessage(dates: string[], today: string): PushMessage | null {
  if (!shouldRemind(dates, today)) return null;
  return {
    title: 'こうえん通い帳',
    body: '今日の来園はまだ記録されていません。行った日は公園の名前をタップするだけで記録できます。',
    tag: 'daily-reminder',
  };
}

export default function handler(req: Req, res: Res): Promise<void> {
  return runCron(req, res, async (db, uid, today) => {
    const since = daysBefore(today, ACTIVE_DAYS);
    const user = db.collection('users').doc(uid);
    const [visits, finds] = await Promise.all([
      user.collection('visits').where('date', '>=', since).select('date').get(),
      user.collection('finds').where('date', '>=', since).select('date').get(),
    ]);
    const dates = [...visits.docs, ...finds.docs].map((d) => d.get('date')).filter((v): v is string => typeof v === 'string');
    return buildMessage(dates, today);
  });
}
