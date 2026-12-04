import { Injectable, signal } from '@angular/core';

export type TypeNotification = 'succes' | 'erreur' | 'info';

export interface Notification {
  id: number;
  type: TypeNotification;
  texte: string;
}

/** Messages affichés en haut de l'écran (toasts), disparaissent seuls après quelques secondes. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private prochainId = 1;
  readonly notifications = signal<Notification[]>([]);

  succes(texte: string): void { this.ajouter('succes', texte); }
  erreur(texte: string): void { this.ajouter('erreur', texte, 7000); }
  info(texte: string): void { this.ajouter('info', texte); }

  fermer(id: number): void {
    this.notifications.update(liste => liste.filter(n => n.id !== id));
  }

  private ajouter(type: TypeNotification, texte: string, duree = 4500): void {
    // Pas de doublon identique affiché en même temps
    if (this.notifications().some(n => n.texte === texte && n.type === type)) return;
    const id = this.prochainId++;
    this.notifications.update(liste => [...liste, { id, type, texte }]);
    setTimeout(() => this.fermer(id), duree);
  }
}
