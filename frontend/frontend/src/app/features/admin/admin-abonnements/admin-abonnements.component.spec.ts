import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminAbonnementsComponent } from './admin-abonnements.component';

describe('AdminAbonnementsComponent', () => {
  let component: AdminAbonnementsComponent;
  let fixture: ComponentFixture<AdminAbonnementsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminAbonnementsComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminAbonnementsComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
