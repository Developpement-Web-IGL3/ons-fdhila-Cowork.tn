import { Directive, ElementRef, Input, OnDestroy, OnInit, inject } from '@angular/core';

/**
 * Directive d'attribut : fait apparaître l'élément en douceur quand il entre dans l'écran.
 * Utilisation : <div appReveal> ou <div [appReveal]="2"> (le nombre décale l'animation de n × 70 ms).
 */
@Directive({ selector: '[appReveal]', host: { class: 'reveal' } })
export class RevealDirective implements OnInit, OnDestroy {
  private el = inject<ElementRef<HTMLElement>>(ElementRef);
  private observer?: IntersectionObserver;

  @Input() appReveal: number | '' = 0;

  ngOnInit(): void {
    const element = this.el.nativeElement;
    element.style.setProperty('--d', `${(Number(this.appReveal) || 0) * 70}ms`);
    // Navigateur sans IntersectionObserver (ou tests) : on affiche directement
    if (typeof IntersectionObserver === 'undefined') {
      element.classList.add('in');
      return;
    }
    this.observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        element.classList.add('in');
        this.observer?.disconnect();
      }
    }, { threshold: 0.08 });
    this.observer.observe(element);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
