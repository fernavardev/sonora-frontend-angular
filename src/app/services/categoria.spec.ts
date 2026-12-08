import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { CategoriaService } from './categoria';
import { Categoria } from '../models/categoria';

describe('CategoriaService', () => {
  let service: CategoriaService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(CategoriaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('debe listar las categorias', () => {
    const categorias = [
      { id: 1, nombre: 'Guitarras' }
    ] as Categoria[];

    service.listar().subscribe(resultado => {
      expect(resultado).toEqual(categorias);
    });

    const req = httpMock.expectOne('/api/categorias');
    expect(req.request.method).toBe('GET');
    req.flush(categorias);
  });

  it('debe propagar errores HTTP', () => {
    const error = jasmine.createSpy('error');

    service.listar().subscribe({
      next: () => fail('Se esperaba un error HTTP'),
      error
    });

    httpMock.expectOne('/api/categorias').flush(null, {
      status: 500,
      statusText: 'Server Error'
    });

    expect(error.calls.mostRecent().args[0].status).toBe(500);
  });
});