import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalleCardComponent } from './salle-card.component';

describe('SalleCardComponent', () => {
  let component: SalleCardComponent;
  let fixture: ComponentFixture<SalleCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalleCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SalleCardComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
