import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { ComentarioService } from './comentario';
import { Comentario } from '../models/comentario';

describe('ComentarioService', () => {
  let service: ComentarioService;
  let httpMock: HttpTestingController;

  const apiUrl = '/api/comentarios';
  const comentario = { id: 1 } as Comentario;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(ComentarioService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('debe listar comentarios por publicacion', () => {
    service.listarPorPublicacion(1).subscribe(resultado => {
      expect(resultado).toEqual([comentario]);
    });

    const req = httpMock.expectOne(`${apiUrl}/publicacion/1`);
    expect(req.request.method).toBe('GET');
    req.flush([comentario]);
  });

  it('debe crear un comentario', () => {
    const { id, ...datos } = comentario;

    service.crear(datos).subscribe(resultado => {
      expect(resultado).toEqual(comentario);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);
    req.flush(comentario);
  });

  it('debe actualizar un comentario', () => {
    const datos: Partial<Comentario> = { id: 1 };

    service.actualizar(1, datos).subscribe(resultado => {
      expect(resultado).toEqual(comentario);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(datos);
    req.flush(comentario);
  });

  it('debe eliminar un comentario', () => {
    const respuesta = jasmine.createSpy('respuesta');
    service.eliminar(1).subscribe(respuesta);

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });

    expect(respuesta).toHaveBeenCalledTimes(1);
  });

  it('debe finalizar si no existen comentarios asociados', () => {
    const respuesta = jasmine.createSpy('respuesta');

    service.eliminarPorPublicacion(1).subscribe(respuesta);

    httpMock.expectOne(`${apiUrl}/publicacion/1`).flush([]);

    expect(respuesta).toHaveBeenCalledOnceWith(undefined);
    httpMock.expectNone(req => req.method === 'DELETE');
  });

  it('debe eliminar todos los comentarios asociados', () => {
    const respuesta = jasmine.createSpy('respuesta');

    service.eliminarPorPublicacion(1).subscribe(respuesta);

    httpMock.expectOne(`${apiUrl}/publicacion/1`).flush([
      comentario,
      { ...comentario, id: 2 }
    ]);

    const primero = httpMock.expectOne(`${apiUrl}/1`);
    const segundo = httpMock.expectOne(`${apiUrl}/2`);

    expect(primero.request.method).toBe('DELETE');
    expect(segundo.request.method).toBe('DELETE');

    primero.flush(null);
    expect(respuesta).not.toHaveBeenCalled();

    segundo.flush(null);
    expect(respuesta).toHaveBeenCalledOnceWith(undefined);
  });
});