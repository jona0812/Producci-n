import { TestBed } from '@angular/core/testing';

import { DefectosCanalesService } from './defectos-canales.service';

describe('DefectosCanalesService', () => {
  let service: DefectosCanalesService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DefectosCanalesService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
