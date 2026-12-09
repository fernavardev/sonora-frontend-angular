import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { AdminService } from './admin';
import { AuthService } from './auth';
import { Usuario } from '../models/usuario';

describe('AdminService', () => {
  let service: AdminService;
  let httpMock: HttpTestingController;
  let auth: jasmine.SpyObj<AuthService>;

  const apiUrl = '/api/admin';

  beforeEach(() => {
    auth = jasmine.createSpyObj<AuthService>(
      'AuthService', ['obtenerUsuarioActual']
    );

    auth.obtenerUsuarioActual.and.returnValue(
      {
        id: 1,
        nombre: 'Administrador',
        nickname: 'admin',
        correo: 'admin@sonora.cl',
        rol: 'ADMIN'
      } as Usuario
    );

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth }
      ]
    });

    service = TestBed.inject(AdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('debe banear una publicacion', () => {
    const respuesta = jasmine.createSpy('respuesta');
    service.banearPublicacion(1).subscribe(respuesta);

    const req = httpMock.expectOne(`${apiUrl}/publicaciones/1/banear`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toBeNull();
    expect(req.request.headers.get('X-Rol')).toBe('ADMIN');
    req.flush(null);

    expect(respuesta).toHaveBeenCalledTimes(1);
  });

  it('debe desbanear una publicacion', () => {
    service.desbanearPublicacion(1).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/publicaciones/1/desbanear`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.headers.get('X-Rol')).toBe('ADMIN');
    req.flush(null);
  });

  it('debe eliminar un comentario', () => {
    service.eliminarComentario(1).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/comentarios/1`);
    expect(req.request.method).toBe('DELETE');
    expect(req.request.headers.get('X-Rol')).toBe('ADMIN');
    req.flush(null);
  });

  it('debe convertir un usuario en moderador', () => {
    service.convertirModerador(1).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/usuarios/1/moderador`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.headers.get('X-Rol')).toBe('ADMIN');
    req.flush(null);
  });

  it('debe eliminar un usuario', () => {
    service.eliminarUsuario(1).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/usuarios/1`);
    expect(req.request.method).toBe('DELETE');
    expect(req.request.headers.get('X-Rol')).toBe('ADMIN');
    req.flush(null);
  });

  it('debe enviar un rol vacio si no existe sesion', () => {
    auth.obtenerUsuarioActual.and.returnValue(null);

    service.eliminarUsuario(1).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/usuarios/1`);
    expect(req.request.headers.get('X-Rol')).toBe('');
    req.flush(null);
  });
});