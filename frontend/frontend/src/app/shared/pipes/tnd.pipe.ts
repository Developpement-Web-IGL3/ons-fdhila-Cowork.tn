import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'tnd', standalone: true })
export class TndPipe implements PipeTransform {
  transform(valeur: number | null | undefined): string {
    if (valeur == null) return '';
    return valeur.toFixed(2).replace('.', ',') + ' TND';
  }
}