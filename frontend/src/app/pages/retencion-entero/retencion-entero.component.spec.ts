import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RetencionEnteroComponent } from './retencion-entero.component';

describe('RetencionEnteroComponent', () => {
  let component: RetencionEnteroComponent;
  let fixture: ComponentFixture<RetencionEnteroComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RetencionEnteroComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RetencionEnteroComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
