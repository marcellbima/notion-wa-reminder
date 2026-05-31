'use strict';

/**
 * Builds the WhatsApp reminder message string.
 *
 * @param {object} params
 * @param {string} params.taskName      - Name of the task from Notion
 * @param {string} params.deadlineTime  - Formatted time string e.g. "14:30"
 * @param {string} params.pic           - Person-in-charge name (may be empty)
 * @returns {string}
 */
function buildReminderMessage({ taskName, deadlineTime, pic }) {
  const picDisplay = pic && pic.trim() !== '' ? pic.trim() : 'Belum ditentukan';

  return (
    `🚨 *AUTOMATED TASK REMINDER* 🚨\n` +
    `\n` +
    `Halo Tim! Jangan lupa ada tugas yang harus diselesaikan hari ini:\n` +
    `\n` +
    `📌 *Task:* ${taskName}\n` +
    `📅 *Deadline:* Hari ini, jam ${deadlineTime} WIB\n` +
    `👤 *PIC:* ${picDisplay}\n` +
    `\n` +
    `Mohon segera diupdate di Notion jika sudah selesai. Terima kasih!\n` +
    `__________________________________`
  );
}

module.exports = { buildReminderMessage };
