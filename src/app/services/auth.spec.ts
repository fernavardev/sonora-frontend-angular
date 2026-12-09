import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { of } from 'rxjs';
import { AuthService } from './auth';
import { UsuarioService } from './usuario';
import { Usuario } from '../models/usuario';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let usuarios: jasmine.SpyObj<UsuarioService>;

  const claveSesion = 'sonora_sesion';

  const usuario: Usuario = {
    id: 1,
    nombre: 'Fernando',
    nickname: 'guitarrista',
    correo: 'usuario@sonora.cl',
    rol: 'USUARIO'
  };

  beforeEach(() => {
    sessionStorage.removeItem(claveSesion);

    usuarios = jasmine.createSpyObj<UsuarioService>(
      'UsuarioService',
      ['listar', 'registrar', 'cambiarPassword']
    );

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: UsuarioService, useValue: usuarios }
      ]
    });

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.removeItem(claveSesion);
  });

  it('debe iniciar sin una sesion guardada', () => {
    service = TestBed.inject(AuthService);

    expect(service.obtenerUsuarioActual()).toBeNull();
  });

  it('debe recuperar una sesion guardada', () => {
    sessionStorage.setItem(claveSesion, JSON.stringify(usuario));

    service = TestBed.inject(AuthService);

    expect(service.obtenerUsuarioActual()).toEqual(usuario);
  });

  it('debe iniciar sesion y normalizar el correo', () => {
    usuarios.listar.and.returnValue(of([usuario]));
    service = TestBed.inject(AuthService);

    service.login({
      correo: ' USUARIO@SONORA.CL ',
      password: 'Clave123!'
    }).subscribe(resultado => {
      expect(resultado).toEqual(usuario);
    });

    const req = httpMock.expectOne('/api/usuarios/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.responseType).toBe('text');
    expect(req.request.body).toEqual({
      correo: usuario.correo,
      password: 'Clave123!'
    });

    req.flush('Login correcto');

    expect(usuarios.listar).toHaveBeenCalledTimes(1);
    expect(service.obtenerUsuarioActual()).toEqual(usuario);
    expect(sessionStorage.getItem(claveSesion))
      .toBe(JSON.stringify(usuario));
  });

  it('debe informar si no recupera los datos del usuario', () => {
    usuarios.listar.and.returnValue(of([]));
    service = TestBed.inject(AuthService);

    const error = jasmine.createSpy('error');

    service.login({
      correo: usuario.correo,
      password: 'Clave123!'
    }).subscribe({
      next: () => fail('Se esperaba un error'),
      error
    });

    httpMock.expectOne('/api/usuarios/login').flush('Login correcto');

    expect(error.calls.mostRecent().args[0].message)
      .toBe('No fue posible recuperar los datos del usuario.');

    expect(service.obtenerUsuarioActual()).toBeNull();
  });

  it('debe propagar un error de autenticacion', () => {
    service = TestBed.inject(AuthService);

    const error = jasmine.createSpy('error');

    service.login({
      correo: usuario.correo,
      password: 'incorrecta'
    }).subscribe({
      next: () => fail('Se esperaba un error'),
      error
    });

    httpMock.expectOne('/api/usuarios/login').flush('No autorizado', {
      status: 401,
      statusText: 'Unauthorized'
    });

    expect(error.calls.mostRecent().args[0].status).toBe(401);
    expect(usuarios.listar).not.toHaveBeenCalled();
  });

  it('debe delegar el registro al servicio de usuarios', () => {
    usuarios.registrar.and.returnValue(of(usuario));
    service = TestBed.inject(AuthService);

    const datos = {
      nombre: usuario.nombre,
      nickname: usuario.nickname,
      correo: usuario.correo,
      password: 'Clave123!',
      rol: 'USUARIO' as const
    };

    service.registrar(datos).subscribe(resultado => {
      expect(resultado).toEqual(usuario);
    });

    expect(usuarios.registrar).toHaveBeenCalledOnceWith(datos);
  });

  it('debe actualizar y guardar la sesion', () => {
    service = TestBed.inject(AuthService);

    service.actualizarSesion(usuario);

    expect(service.obtenerUsuarioActual()).toEqual(usuario);
    expect(sessionStorage.getItem(claveSesion))
      .toBe(JSON.stringify(usuario));
  });

  it('debe cerrar y eliminar la sesion', () => {
    service = TestBed.inject(AuthService);
    service.actualizarSesion(usuario);

    service.logout();

    expect(service.obtenerUsuarioActual()).toBeNull();
    expect(sessionStorage.getItem(claveSesion)).toBeNull();
  });

  it('debe rechazar el cambio de password sin sesion', () => {
    service = TestBed.inject(AuthService);

    const error = jasmine.createSpy('error');

    service.cambiarPassword('Clave123!', 'Nueva123!').subscribe({
      next: () => fail('Se esperaba un error'),
      error
    });

    expect(error).toHaveBeenCalledTimes(1);
    httpMock.expectNone('/api/usuarios/login');
  });

  it('debe rechazar una password igual a la actual', () => {
    service = TestBed.inject(AuthService);
    service.actualizarSesion(usuario);

    const error = jasmine.createSpy('error');

    service.cambiarPassword('Clave123!', 'Clave123!').subscribe({
      next: () => fail('Se esperaba un error'),
      error
    });

    expect(error).toHaveBeenCalledTimes(1);
    httpMock.expectNone('/api/usuarios/login');
  });

  const passwordsInvalidas = [
    'A1!',
    'ClaveDemasiadoLarga123!',
    'clave123!',
    'Claveabc!',
    'Clave123'
  ];

  for (const password of passwordsInvalidas) {
    it(`debe rechazar una password insegura: ${password}`, () => {
      service = TestBed.inject(AuthService);
      service.actualizarSesion(usuario);

      const error = jasmine.createSpy('error');

      service.cambiarPassword('Clave123!', password).subscribe({
        next: () => fail('Se esperaba un error'),
        error
      });

      expect(error).toHaveBeenCalledTimes(1);
      expect(usuarios.cambiarPassword).not.toHaveBeenCalled();
      httpMock.expectNone('/api/usuarios/login');
    });
  }

  it('debe verificar la password actual antes de cambiarla', () => {
    service = TestBed.inject(AuthService);
    service.actualizarSesion(usuario);
    usuarios.cambiarPassword.and.returnValue(of(usuario));

    service.cambiarPassword('Clave123!', 'Nueva123!')
      .subscribe(resultado => {
        expect(resultado).toBeTrue();
      });

    const req = httpMock.expectOne('/api/usuarios/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      correo: usuario.correo,
      password: 'Clave123!'
    });

    expect(usuarios.cambiarPassword).not.toHaveBeenCalled();

    req.flush('Login correcto');

    expect(usuarios.cambiarPassword)
      .toHaveBeenCalledOnceWith(1, 'Nueva123!');
  });

  it('debe impedir el cambio si la password actual es incorrecta', () => {
    service = TestBed.inject(AuthService);
    service.actualizarSesion(usuario);

    const error = jasmine.createSpy('error');

    service.cambiarPassword('incorrecta', 'Nueva123!').subscribe({
      next: () => fail('Se esperaba un error'),
      error
    });

    httpMock.expectOne('/api/usuarios/login').flush('No autorizado', {
      status: 401,
      statusText: 'Unauthorized'
    });

    expect(error.calls.mostRecent().args[0].status).toBe(401);
    expect(usuarios.cambiarPassword).not.toHaveBeenCalled();
  });
});