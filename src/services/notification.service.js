import { EventEmitter } from 'node:events';

class NotificationService extends EventEmitter {}

export const notificationService = new NotificationService();

// Listeners — in the final project these will send Slack messages
notificationService.on('user:registered', ({ email }) => {
  console.log(`[notification] user:registered — ${email}`);
});

notificationService.on('user:verified', ({ email }) => {
  console.log(`[notification] user:verified — ${email}`);
});

notificationService.on('user:invited', ({ email, invitedBy }) => {
  console.log(`[notification] user:invited — ${email} (invited by ${invitedBy})`);
});

notificationService.on('user:deleted', ({ email, type }) => {
  console.log(`[notification] user:deleted (${type}) — ${email}`);
});
