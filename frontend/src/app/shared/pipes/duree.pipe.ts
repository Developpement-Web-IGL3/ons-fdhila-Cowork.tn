import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'duree', standalone: true })
export class DureePipe implements PipeTransform {
  transform(minutes: number | null | undefined): string {
    if (minutes == null || minutes < 0) return '';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}h${m.toString().padStart(2, '0')}`;
  }
}