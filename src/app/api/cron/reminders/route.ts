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
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || secret !== cronSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!vapidPublicKey || !vapidPrivateKey) {
    return NextResponse.json({ error: 'VAPID keys not configured' }, { status: 500 });
  }

  webpush.setVapidDetails('mailto:noreply@mycountdown.app', vapidPublicKey, vapidPrivateKey);

  // Get today's date (YYYY-MM-DD)
  const today = new Date().toISOString().split('T')[0];

  // Get incomplete tasks for today
  const { data: tasks, error: tasksError } = await supabaseAdmin
    .from('tasks')
    .select('title, time')
    .eq('date', today)
    .eq('completed', false)
    .eq('is_master', false);

  if (tasksError) {
    return NextResponse.json({ error: tasksError.message }, { status: 500 });
  }

  if (!tasks || tasks.length === 0) {
    return NextResponse.json({ sent: 0, message: 'No pending tasks today' });
  }

  // Get all push subscriptions (single user)
  const { data: subs } = await supabaseAdmin
    .from('push_subscriptions')
    .select('endpoint, keys');

  if (!subs || subs.length === 0) {
    return NextResponse.json({ sent: 0, message: 'No push subscriptions found' });
  }

  const taskList = tasks.map((t) => `• ${t.title}`).join('\n');
  const payload = JSON.stringify({
    title: `🔔 Bạn có ${tasks.length} việc chưa làm!`,
    body: taskList,
    url: '/',
    tag: 'daily-reminder',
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

  return NextResponse.json({ sent: succeeded, totalTasks: tasks.length });
}
