'use strict';

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

// ── Singleton Client ─────────────────────────────────────────────────────────

const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--single-process',
    ],
  },
});

// ── QR Code Event ────────────────────────────────────────────────────────────

client.on('qr', (qr) => {
  console.log('\n[WA] ════════════════════════════════════════════════════════');
  console.log('[WA]  Scan QR code di bawah ini dengan WhatsApp kamu:');
  console.log('[WA] ════════════════════════════════════════════════════════\n');
  qrcode.generate(qr, { small: true });
  console.log('\n[WA]  Buka WhatsApp → Linked Devices → Link a Device');
  console.log('[WA] ════════════════════════════════════════════════════════\n');
});

client.on('authenticated', () => {
  console.log('[WA] ✓ Authenticated — session saved locally.');
});

client.on('auth_failure', (msg) => {
  console.error('[WA] ✗ Authentication failed:', msg);
});

client.on('disconnected', (reason) => {
  console.warn('[WA] ⚠ Disconnected:', reason);
});

// ── Initialize ───────────────────────────────────────────────────────────────

/**
 * Initializes the WhatsApp client and returns a promise that resolves
 * when the client is fully ready.
 * @returns {Promise<void>}
 */
function initializeClient() {
  return new Promise((resolve, reject) => {
    client.on('ready', () => {
      console.log('[WA] ✓ WhatsApp client is ready!');
      resolve();
    });

    client.on('auth_failure', (msg) => {
      reject(new Error(`WhatsApp auth failed: ${msg}`));
    });

    console.log('[WA] Initializing WhatsApp client…');
    client.initialize();
  });
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Returns a promise that resolves after `ms` milliseconds.
 * @param {number} ms
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── Dispatch ─────────────────────────────────────────────────────────────────

/**
 * Sends WhatsApp messages to each group via whatsapp-web.js.
 *
 * @param {Array<{ groupId: string, message: string }>} dispatches
 * @returns {Promise<void>}
 */
async function dispatchMessages(dispatches) {
  const delayMs = parseInt(process.env.DELAY_BETWEEN_MESSAGES_MS, 10) || 2000;

  for (let i = 0; i < dispatches.length; i++) {
    const { groupId, message } = dispatches[i];

    console.log(`[WA] Sending message to group: ${groupId}`);

    try {
      await client.sendMessage(groupId, message);
      console.log(`[WA] ✓ Delivered to ${groupId}`);
    } catch (err) {
      console.error(
        `[WA] ✗ Failed to deliver to ${groupId}:`,
        err.message
      );
      // Continue to next message — do NOT throw
    }

    // Delay between messages, but skip after the last one
    if (i < dispatches.length - 1) {
      await sleep(delayMs);
    }
  }
}

module.exports = { initializeClient, dispatchMessages };
