import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { UsuarioService } from './usuario';
import { Usuario } from '../models/usuario';

describe('UsuarioService', () => {
  let service: UsuarioService;
  let httpMock: HttpTestingController;

  const apiUrl = '/api/usuarios';

  const usuario: Usuario = {
    id: 1,
    nombre: 'Fernando',
    nickname: 'guitarrista',
    correo: 'usuario@sonora.cl',
    rol: 'USUARIO'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(UsuarioService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('debe listar los usuarios', () => {
    service.listar().subscribe(resultado => {
      expect(resultado).toEqual([usuario]);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');
    req.flush([usuario]);
  });

  it('debe buscar un usuario por id', () => {
    service.buscarPorId(1).subscribe(resultado => {
      expect(resultado).toEqual(usuario);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.method).toBe('GET');
    req.flush(usuario);
  });

  it('debe registrar y normalizar los datos', () => {
    const datos = {
      nombre: ' Fernando ',
      nickname: ' guitarrista ',
      correo: ' USUARIO@SONORA.CL ',
      password: 'Clave123!',
      rol: 'USUARIO' as const
    };

    service.registrar(datos).subscribe(resultado => {
      expect(resultado).toEqual(usuario);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      nombre: 'Fernando',
      nickname: 'guitarrista',
      correo: 'usuario@sonora.cl',
      password: 'Clave123!',
      rol: 'USUARIO'
    });

    req.flush(usuario);
  });

  it('debe actualizar los datos conservando el rol', () => {
    const actualizado = {
      ...usuario,
      nombre: 'Nuevo nombre',
      nickname: 'nuevo',
      correo: 'nuevo@sonora.cl'
    };

    service.actualizar(1, {
      nombre: ' Nuevo nombre ',
      nickname: ' nuevo ',
      correo: ' NUEVO@SONORA.CL ',
      rol: 'ADMIN'
    }).subscribe(resultado => {
      expect(resultado).toEqual(actualizado);
    });

    const consulta = httpMock.expectOne(`${apiUrl}/1`);
    expect(consulta.request.method).toBe('GET');
    consulta.flush(usuario);

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      nombre: actualizado.nombre,
      nickname: actualizado.nickname,
      correo: actualizado.correo,
      rol: 'USUARIO'
    });

    req.flush(actualizado);
  });

  it('debe conservar los campos no modificados', () => {
    service.actualizar(1, {}).subscribe(resultado => {
      expect(resultado).toEqual(usuario);
    });

    httpMock.expectOne(`${apiUrl}/1`).flush(usuario);

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.body).toEqual({
      nombre: usuario.nombre,
      nickname: usuario.nickname,
      correo: usuario.correo,
      rol: usuario.rol
    });

    req.flush(usuario);
  });

  it('debe cambiar la password conservando los datos', () => {
    service.cambiarPassword(1, 'Nueva123!').subscribe(resultado => {
      expect(resultado).toEqual(usuario);
    });

    httpMock.expectOne(`${apiUrl}/1`).flush(usuario);

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      nombre: usuario.nombre,
      nickname: usuario.nickname,
      correo: usuario.correo,
      rol: usuario.rol,
      password: 'Nueva123!'
    });

    req.flush(usuario);
  });

  it('debe informar si el usuario no existe', () => {
    const error = jasmine.createSpy('error');

    service.cambiarPassword(99, 'Nueva123!').subscribe({
      next: () => fail('Se esperaba un error'),
      error
    });

    httpMock.expectOne(`${apiUrl}/99`).flush(null);

    expect(error.calls.mostRecent().args[0].message)
      .toBe('Usuario no encontrado.');

    httpMock.expectNone(req => req.method === 'PUT');
  });

  it('debe reconocer un nickname disponible', () => {
    service.nicknameDisponible('nuevo').subscribe(resultado => {
      expect(resultado).toBeTrue();
    });

    httpMock.expectOne(apiUrl).flush([usuario]);
  });

  it('debe reconocer un nickname ocupado normalizado', () => {
    service.nicknameDisponible(' GUITARRISTA ').subscribe(resultado => {
      expect(resultado).toBeFalse();
    });

    httpMock.expectOne(apiUrl).flush([usuario]);
  });

  it('debe permitir conservar el nickname propio', () => {
    service.nicknameDisponible('guitarrista', 1).subscribe(resultado => {
      expect(resultado).toBeTrue();
    });

    httpMock.expectOne(apiUrl).flush([usuario]);
  });
});