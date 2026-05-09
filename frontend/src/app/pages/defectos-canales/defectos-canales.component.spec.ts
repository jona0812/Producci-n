import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DefectosCanalesComponent } from './defectos-canales.component';

describe('DefectosCanalesComponent', () => {
  let component: DefectosCanalesComponent;
  let fixture: ComponentFixture<DefectosCanalesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DefectosCanalesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DefectosCanalesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
