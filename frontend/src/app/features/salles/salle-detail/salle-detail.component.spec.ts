import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalleDetailComponent } from './salle-detail.component';

describe('SalleDetailComponent', () => {
  let component: SalleDetailComponent;
  let fixture: ComponentFixture<SalleDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalleDetailComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SalleDetailComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
