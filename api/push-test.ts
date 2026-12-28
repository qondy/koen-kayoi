import { runTest } from './_push';
import type { Req, Res } from './_push';

// テスト通知（ログイン中の本人の端末へ）
export default function handler(req: Req, res: Res): Promise<void> {
  return runTest(req, res, { title: 'こうえん通い帳', body: 'テスト通知です。この端末に通知が届いています。', tag: 'push-test' });
}
