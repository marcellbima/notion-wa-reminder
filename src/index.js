'use strict';

require('dotenv').config();

const cron = require('node-cron');
const { fetchTodayTasks } = require('./notionService');
const { initializeClient, dispatchMessages } = require('./waService');
const { buildReminderMessage } = require('./messageTemplate');

// ── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Returns a human-readable timestamp in Asia/Jakarta locale.
 * @returns {string}
 */
function nowJakarta() {
  return new Date().toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'full',
    timeStyle: 'medium',
  });
}

// ── Core Job ─────────────────────────────────────────────────────────────────

/**
 * Main reminder job: fetch tasks → build messages → dispatch to WA groups.
 */
async function runReminderJob() {
  console.log(`\n[Job] ▶ Started at ${nowJakarta()}`);

  // 1. Fetch tasks from Notion
  let tasks;
  try {
    tasks = await fetchTodayTasks();
  } catch (err) {
    console.error('[Job] ✗ Notion query failed — aborting job run.');
    return;
  }

  // 2. Guard: nothing to do
  if (!tasks || tasks.length === 0) {
    console.log('[Job] ℹ Tidak ada tugas hari ini. Tidak ada pesan yang dikirim.');
    return;
  }

  // 3. Build dispatch list
  const dispatches = tasks.map((task) => ({
    groupId: task.waGroupId,
    message: buildReminderMessage({
      taskName: task.taskName,
      deadlineTime: task.deadlineTime,
      pic: task.pic,
    }),
  }));

  // 4. Send messages
  await dispatchMessages(dispatches);

  console.log(`[Job] ✓ Finished at ${nowJakarta()}\n`);
}

// ── Bootstrap ────────────────────────────────────────────────────────────────

async function main() {
  // 1. Initialize WhatsApp client (shows QR if first run)
  try {
    await initializeClient();
  } catch (err) {
    console.error('[Boot] ✗ WhatsApp client failed to initialize:', err.message);
    process.exit(1);
  }

  // 2. Schedule cron job
  const cronSchedule = process.env.CRON_SCHEDULE || '0 8 * * *';
  const timezone = process.env.TIMEZONE || 'Asia/Jakarta';

  if (!cron.validate(cronSchedule)) {
    console.error(`[Cron] ✗ Invalid CRON_SCHEDULE: "${cronSchedule}". Process will exit.`);
    process.exit(1);
  }

  cron.schedule(cronSchedule, runReminderJob, {
    scheduled: true,
    timezone,
  });

  console.log(`[Cron] ✓ Scheduler active — "${cronSchedule}" (${timezone})`);

  // 3. Run immediately on startup if configured
  if (process.env.RUN_ON_STARTUP === 'true') {
    console.log('[Startup] RUN_ON_STARTUP=true — running job immediately…');
    await runReminderJob();
  }
}

main().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});
