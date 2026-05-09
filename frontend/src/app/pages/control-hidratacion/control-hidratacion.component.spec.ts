import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ControlHidratacionComponent } from './control-hidratacion.component';

describe('ControlHidratacionComponent', () => {
  let component: ControlHidratacionComponent;
  let fixture: ComponentFixture<ControlHidratacionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ControlHidratacionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ControlHidratacionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
