import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RetencionDespresadoComponent } from './retencion-despresado.component';

describe('RetencionDespresadoComponent', () => {
  let component: RetencionDespresadoComponent;
  let fixture: ComponentFixture<RetencionDespresadoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RetencionDespresadoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RetencionDespresadoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
