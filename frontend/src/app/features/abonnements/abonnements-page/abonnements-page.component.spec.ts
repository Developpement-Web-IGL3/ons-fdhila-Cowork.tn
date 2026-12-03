import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AbonnementsPageComponent } from './abonnements-page.component';

describe('AbonnementsPageComponent', () => {
  let component: AbonnementsPageComponent;
  let fixture: ComponentFixture<AbonnementsPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AbonnementsPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AbonnementsPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
