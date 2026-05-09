import { TestBed } from '@angular/core/testing';

import { InyectorasService } from './inyectoras.service';

describe('InyectorasService', () => {
  let service: InyectorasService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(InyectorasService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
