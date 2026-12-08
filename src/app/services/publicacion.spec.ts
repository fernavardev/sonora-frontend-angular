import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { PublicacionService } from './publicacion';
import { Publicacion } from '../models/publicacion';

describe('PublicacionService', () => {
  let service: PublicacionService;
  let httpMock: HttpTestingController;

  const apiUrl = '/api/publicaciones';
  const publicacion = { id: 1, titulo: 'Guitarras' } as Publicacion;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(PublicacionService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('debe listar las publicaciones', () => {
    service.listar().subscribe(resultado => {
      expect(resultado).toEqual([publicacion]);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');
    req.flush([publicacion]);
  });

  it('debe buscar una publicacion por id', () => {
    service.buscarPorId(1).subscribe(resultado => {
      expect(resultado).toEqual(publicacion);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.method).toBe('GET');
    req.flush(publicacion);
  });

  it('debe listar publicaciones por categoria', () => {
    service.listarPorCategoria(2).subscribe(resultado => {
      expect(resultado).toEqual([publicacion]);
    });

    const req = httpMock.expectOne(`${apiUrl}/categoria/2`);
    expect(req.request.method).toBe('GET');
    req.flush([publicacion]);
  });

  it('debe crear una publicacion', () => {
    const { id, ...datos } = publicacion;

    service.crear(datos).subscribe(resultado => {
      expect(resultado).toEqual(publicacion);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);
    req.flush(publicacion);
  });

  it('debe actualizar una publicacion', () => {
    const datos = { titulo: 'Guitarras electricas' };
    const actualizado = { ...publicacion, ...datos };

    service.actualizar(1, datos).subscribe(resultado => {
      expect(resultado).toEqual(actualizado);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(datos);
    req.flush(actualizado);
  });

  it('debe eliminar una publicacion', () => {
    const respuesta = jasmine.createSpy('respuesta');

    service.eliminar(1).subscribe(respuesta);

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });

    expect(respuesta).toHaveBeenCalledTimes(1);
  });

  it('debe propagar un error HTTP', () => {
    const error = jasmine.createSpy('error');

    service.buscarPorId(99).subscribe({
      next: () => fail('Se esperaba un error HTTP'),
      error
    });

    httpMock.expectOne(`${apiUrl}/99`).flush(null, {
      status: 404,
      statusText: 'Not Found'
    });

    expect(error.calls.mostRecent().args[0].status).toBe(404);
  });
});