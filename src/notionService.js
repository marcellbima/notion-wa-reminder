'use strict';

const { Client } = require('@notionhq/client');

const notion = new Client({ auth: process.env.NOTION_API_KEY });

/**
 * Returns today's date string in YYYY-MM-DD format using Asia/Jakarta timezone.
 * @returns {string}
 */
function getTodayJakarta() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  // 'en-CA' locale produces the ISO 8601 YYYY-MM-DD format natively
}

/**
 * Formats an ISO date-time string to "HH:MM" in Asia/Jakarta timezone.
 * @param {string} isoString
 * @returns {string}
 */
function formatToJakartaTime(isoString) {
  return new Date(isoString).toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/**
 * Safely extracts plain text from a Notion rich_text array.
 * @param {Array} richTextArr
 * @returns {string}
 */
function extractRichText(richTextArr) {
  if (!Array.isArray(richTextArr) || richTextArr.length === 0) return '';
  return richTextArr.map((t) => t.plain_text).join('');
}

/**
 * Fetches tasks from Notion that are due TODAY and not yet "Done".
 * @returns {Promise<Array<{ taskName: string, deadlineTime: string, waGroupId: string, pic: string }>>}
 */
async function fetchTodayTasks() {
  const today = getTodayJakarta();
  console.log(`[Notion] Querying tasks for date: ${today}`);

  let response;
  try {
    response = await notion.databases.query({
      database_id: process.env.NOTION_DATABASE_ID,
      filter: {
        and: [
          {
            property: 'Status',
            status: {
              does_not_equal: 'Done',
            },
          },
          {
            property: 'Deadline',
            date: {
              equals: today,
            },
          },
        ],
      },
    });
  } catch (err) {
    console.error('[Notion] Failed to query database:', err.message);
    throw err; // propagate — caller will handle graceful stop
  }

  const tasks = [];

  for (const page of response.results) {
    const props = page.properties;

    // ── Task Name ──────────────────────────────────────────────────────────
    const titleArr = props['Task Name']?.title ?? [];
    const taskName = titleArr.map((t) => t.plain_text).join('') || '(Tanpa Nama)';

    // ── Deadline ───────────────────────────────────────────────────────────
    const deadlineRaw = props['Deadline']?.date?.start ?? null;
    const deadlineTime = deadlineRaw ? formatToJakartaTime(deadlineRaw) : '??:??';

    // ── WA Group ID ────────────────────────────────────────────────────────
    const waGroupId = extractRichText(props['WA Group ID']?.rich_text ?? []);
    if (!waGroupId) {
      console.warn(`[Notion] Skipping task "${taskName}" — WA Group ID is empty.`);
      continue;
    }

    // ── PIC ────────────────────────────────────────────────────────────────
    const pic = extractRichText(props['PIC']?.rich_text ?? []);

    tasks.push({ taskName, deadlineTime, waGroupId, pic });
  }

  console.log(`[Notion] Found ${tasks.length} task(s) to remind.`);
  return tasks;
}

module.exports = { fetchTodayTasks };
