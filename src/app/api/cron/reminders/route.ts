import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import webpush from 'web-push';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
);

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;

export async function GET(request: NextRequest) {
  // Verify cron secret
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get('secret');
  const typeParam = searchParams.get('type');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || secret !== cronSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!vapidPublicKey || !vapidPrivateKey) {
    return NextResponse.json({ error: 'VAPID keys not configured' }, { status: 500 });
  }

  webpush.setVapidDetails('mailto:noreply@mycountdown.app', vapidPublicKey, vapidPrivateKey);

  // Compute Vietnam date & hour (UTC+7)
  const now = new Date();
  const vnTime = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const today = vnTime.toISOString().split('T')[0];
  const vnHour = vnTime.getUTCHours();

  const isMorning = typeParam === 'morning' || (!typeParam && vnHour < 12);

  // Get pending tasks for today
  const { data: tasks } = await supabaseAdmin
    .from('tasks')
    .select('title, time')
    .eq('date', today)
    .eq('completed', false)
    .eq('is_master', false);

  const pendingTasks = tasks || [];
  const pendingCount = pendingTasks.length;

  let title = '';
  let body = '';

  if (isMorning) {
    title = '🌅 Chào ngày mới! Bạn đã sẵn sàng bứt phá hôm nay chưa?';
    if (pendingCount > 0) {
      body = `Hôm nay bạn có ${pendingCount} mục tiêu cần thực hiện. Hãy mở MyCountdown và bắt đầu ngày mới tràn đầy năng lượng nhé! ✨`;
    } else {
      body = 'Hôm nay bạn đã lên kế hoạch chưa? Hãy mở MyCountdown để thiết lập mục tiêu và tốt hơn 1% mỗi ngày nhé! 🎯';
    }
  } else {
    title = '🌙 Nhắc nhở buổi tối: Bạn đã hoàn thành việc ngày hôm nay chưa?';
    if (pendingCount > 0) {
      body = `Bạn còn ${pendingCount} mục tiêu chưa hoàn thành hôm nay. Hãy dành 2 phút mở MyCountdown để tổng kết lại nhé! 💪`;
    } else {
      body = 'Một ngày tuyệt vời! Hãy mở MyCountdown để nhìn lại thành quả hôm nay và chuẩn bị cho ngày mai tốt hơn 1% nhé! 🌟';
    }
  }

  // Insert in-app notification
  try {
    await supabaseAdmin.from('notifications').insert({
      id: `notif_${Date.now()}`,
      title,
      message: body,
      type: isMorning ? 'reminder' : 'system',
      created_at: new Date().toISOString(),
      read: false,
    });
  } catch {}

  // Get all push subscriptions
  const { data: subs } = await supabaseAdmin
    .from('push_subscriptions')
    .select('id, endpoint, keys');

  if (!subs || subs.length === 0) {
    return NextResponse.json({
      sent: 0,
      message: 'In-app notification created. No active Web Push subscriptions found in DB.',
      title,
      body,
    });
  }

  const payload = JSON.stringify({
    title,
    body,
    url: '/',
    tag: isMorning ? 'morning-reminder' : 'evening-reminder',
  });

  const results = await Promise.allSettled(
    subs.map((sub: { id: string; endpoint: string; keys: { p256dh: string; auth: string } }) =>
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

  // Clean up invalid or expired subscriptions
  if (failedEndpoints.length > 0) {
    try {
      await supabaseAdmin
        .from('push_subscriptions')
        .delete()
        .in('endpoint', failedEndpoints);
    } catch {}
  }

  return NextResponse.json({
    sent: succeeded,
    failed: subs.length - succeeded,
    removedExpired: failedEndpoints.length,
    isMorning,
    pendingTasksCount: pendingCount,
    title,
    body,
  });
}
