import { TestBed } from '@angular/core/testing';

import { RetencionDespresadoService } from './retencion-despresado.service';

describe('RetencionDespresadoService', () => {
  let service: RetencionDespresadoService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RetencionDespresadoService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
