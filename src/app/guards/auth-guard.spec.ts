import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
  provideRouter
} from '@angular/router';
import { authGuard } from './auth-guard';
import { AuthService } from '../services/auth';
import { Usuario } from '../models/usuario';

describe('AuthGuard', () => {
  let auth: jasmine.SpyObj<AuthService>;

  const usuario: Usuario = {
    id: 1,
    nombre: 'Fernando',
    nickname: 'guitarrista',
    correo: 'usuario@sonora.cl',
    rol: 'USUARIO'
  };

  beforeEach(() => {
    auth = jasmine.createSpyObj<AuthService>(
      'AuthService', ['obtenerUsuarioActual']
    );

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: PLATFORM_ID, useValue: 'browser' }
      ]
    });
  });

  function ejecutarGuard(rol?: Usuario['rol']) {
    const route = new ActivatedRouteSnapshot();
    route.data = rol ? { rol } : {};

    const state = { url: '/publicaciones' } as RouterStateSnapshot;

    return TestBed.runInInjectionContext(() => authGuard(route, state));
  }

  it('debe redirigir al login si no existe sesion', () => {
    auth.obtenerUsuarioActual.and.returnValue(null);

    const router = TestBed.inject(Router);

    expect(ejecutarGuard()).toEqual(router.createUrlTree(['/login']));
  });

  it('debe permitir el acceso con una sesion valida', () => {
    auth.obtenerUsuarioActual.and.returnValue(usuario);

    expect(ejecutarGuard()).toBeTrue();
  });

  it('debe permitir el acceso cuando coincide el rol', () => {
    auth.obtenerUsuarioActual.and.returnValue({
      ...usuario,
      rol: 'ADMIN'
    });

    expect(ejecutarGuard('ADMIN')).toBeTrue();
  });

  it('debe redirigir cuando el rol no esta autorizado', () => {
    auth.obtenerUsuarioActual.and.returnValue(usuario);

    const router = TestBed.inject(Router);

    expect(ejecutarGuard('ADMIN'))
      .toEqual(router.createUrlTree(['/publicaciones']));
  });

  it('debe permitir el renderizado SSR sin consultar la sesion', () => {
    TestBed.overrideProvider(PLATFORM_ID, { useValue: 'server' });

    expect(ejecutarGuard('ADMIN')).toBeTrue();
    expect(auth.obtenerUsuarioActual).not.toHaveBeenCalled();
  });
});