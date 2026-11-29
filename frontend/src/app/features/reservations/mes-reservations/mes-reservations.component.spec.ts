import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MesReservationsComponent } from './mes-reservations.component';

describe('MesReservationsComponent', () => {
  let component: MesReservationsComponent;
  let fixture: ComponentFixture<MesReservationsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MesReservationsComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(MesReservationsComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
