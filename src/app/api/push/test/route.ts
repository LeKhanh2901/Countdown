import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import webpush from 'web-push';

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
);

export async function POST() {
  if (!vapidPublicKey || !vapidPrivateKey) {
    return NextResponse.json({ error: 'VAPID keys not configured' }, { status: 500 });
  }

  webpush.setVapidDetails('mailto:noreply@mycountdown.app', vapidPublicKey, vapidPrivateKey);

  const { data: subs, error } = await supabaseAdmin
    .from('push_subscriptions')
    .select('endpoint, keys');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!subs || subs.length === 0) {
    return NextResponse.json({ sent: 0, message: 'Chưa có thiết bị nào đăng ký nhận thông báo. Hãy bấm "Bật" trước.' });
  }

  const payload = JSON.stringify({
    title: '🔔 Test thông báo từ MyCountdown',
    body: 'Nếu bạn thấy thông báo này, push notifications đang hoạt động! 🎉',
    url: '/',
    tag: 'test-notification',
  });

  const results = await Promise.allSettled(
    subs.map((sub: { endpoint: string; keys: { p256dh: string; auth: string } }) =>
      webpush.sendNotification(
        { endpoint: sub.endpoint, keys: sub.keys },
        payload
      )
    )
  );

  const succeeded = results.filter((r) => r.status === 'fulfilled').length;
  const failedEndpoints: string[] = [];

  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      const sub = subs[index];
      const err = result.reason as { statusCode?: number };
      if (err?.statusCode === 410 || err?.statusCode === 404 || err?.statusCode === 400 || err?.statusCode === 403) {
        failedEndpoints.push(sub.endpoint);
      }
    }
  });

  if (failedEndpoints.length > 0) {
    try {
      await supabaseAdmin
        .from('push_subscriptions')
        .delete()
        .in('endpoint', failedEndpoints);
    } catch {}
  }

  return NextResponse.json({ sent: succeeded, total: subs.length, cleaned: failedEndpoints.length });
}
