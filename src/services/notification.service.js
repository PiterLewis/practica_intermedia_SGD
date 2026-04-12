import { EventEmitter } from 'node:events';

class NotificationService extends EventEmitter {
  constructor() {
    super();
    // Evitar que errores en listeners no manejados rompan el proceso
    this.on('error', (err) => console.error('[notification] error:', err));
  }
}

export const notificationService = new NotificationService();

// Listeners — en la práctica final enviarán mensajes a Slack
notificationService.on('user:registered', ({ email }) => {
  console.log(`[notification] user:registered → ${email}`);
});

notificationService.on('user:verified', ({ email }) => {
  console.log(`[notification] user:verified → ${email}`);
});

notificationService.on('user:invited', ({ email, invitedBy }) => {
  console.log(`[notification] user:invited → ${email} (por ${invitedBy})`);
});

notificationService.on('user:deleted', ({ email, type }) => {
  console.log(`[notification] user:deleted (${type}) → ${email}`);
});
