import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PanelOperarioComponent } from './panel-operario.component';

describe('PanelOperarioComponent', () => {
  let component: PanelOperarioComponent;
  let fixture: ComponentFixture<PanelOperarioComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PanelOperarioComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PanelOperarioComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
