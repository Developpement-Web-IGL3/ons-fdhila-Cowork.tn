import { Component, inject } from '@angular/core';
import { NotificationService } from '../services/notification.service';

@Component({
  selector: 'app-toast',
  template: `
    <div class="toast-zone" aria-live="polite">
      @for (n of notifications.notifications(); track n.id) {
        <div class="toast" [class]="'toast toast-' + n.type" role="status">
          <span>{{ n.texte }}</span>
          <button type="button" aria-label="Fermer" (click)="notifications.fermer(n.id)">×</button>
        </div>
      }
    </div>
  `,
})
export class ToastComponent {
  notifications = inject(NotificationService);
}
