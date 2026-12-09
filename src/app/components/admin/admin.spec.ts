import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError, Subject } from 'rxjs';
import { Admin } from './admin';
import { UsuarioService } from '../../services/usuario';
import { PublicacionService } from '../../services/publicacion';
import { AdminService } from '../../services/admin';
import { AuthService } from '../../services/auth';
import { Usuario } from '../../models/usuario';
import { Publicacion } from '../../models/publicacion';

describe('Admin', () => {
  let component: Admin;
  let fixture: ComponentFixture<Admin>;
  let usuarios: jasmine.SpyObj<UsuarioService>;
  let publicaciones: jasmine.SpyObj<PublicacionService>;
  let admin: jasmine.SpyObj<AdminService>;
  let auth: jasmine.SpyObj<AuthService>;
  let confirmar: jasmine.Spy;

  const administrador: Usuario = {
    id: 1,
    nombre: 'Administrador',
    nickname: 'admin',
    correo: 'admin@sonora.cl',
    rol: 'ADMIN'
  };

  const usuario: Usuario = {
    id: 2,
    nombre: 'Usuario de prueba',
    nickname: 'guitarrista',
    correo: 'usuario@sonora.cl',
    rol: 'USUARIO'
  };

  const publicacion: Publicacion = {
    id: 10,
    usuarioId: usuario.id,
    categoria: {
      id: 1,
      nombre: 'Guitarras',
      descripcion: 'Instrumentos de cuerda'
    },
    titulo: 'Guitarras electricas',
    contenido: 'Contenido musical de prueba',
    baneado: false
  };

  beforeEach(async () => {
    usuarios = jasmine.createSpyObj<UsuarioService>(
      'UsuarioService', ['listar']
    );

    publicaciones = jasmine.createSpyObj<PublicacionService>(
      'PublicacionService', ['listar']
    );

    admin = jasmine.createSpyObj<AdminService>(
      'AdminService', ['convertirModerador', 'eliminarUsuario']
    );

    auth = jasmine.createSpyObj<AuthService>(
      'AuthService', ['obtenerUsuarioActual']
    );

    usuarios.listar.and.returnValue(
      of([administrador, usuario])
    );

    publicaciones.listar.and.returnValue(
      of([
        publicacion,
        { ...publicacion, id: 20, baneado: true }
      ])
    );

    admin.convertirModerador.and.returnValue(of(undefined));
    admin.eliminarUsuario.and.returnValue(of(undefined));
    auth.obtenerUsuarioActual.and.returnValue(administrador);

    confirmar = spyOn(window, 'confirm').and.returnValue(true);

    await TestBed.configureTestingModule({
      imports: [Admin],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: UsuarioService, useValue: usuarios },
        { provide: PublicacionService, useValue: publicaciones },
        { provide: AdminService, useValue: admin },
        { provide: AuthService, useValue: auth }
      ]
    }).compileComponents();
  });

  function iniciar(): void {
    fixture = TestBed.createComponent(Admin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('debe cargar los datos administrativos', () => {
    iniciar();

    expect(component).toBeTruthy();
    expect(component.usuarios).toEqual([administrador, usuario]);
    expect(component.totalPublicaciones).toBe(2);
    expect(component.totalBaneadas).toBe(1);
    expect(component.cargando).toBeFalse();
    expect(component.mensajeError).toBe('');

    expect(usuarios.listar).toHaveBeenCalledTimes(1);
    expect(publicaciones.listar).toHaveBeenCalledTimes(1);
  });

  it('debe manejar listados vacios', () => {
    usuarios.listar.and.returnValue(of([]));
    publicaciones.listar.and.returnValue(of([]));

    iniciar();

    expect(component.usuarios).toEqual([]);
    expect(component.totalPublicaciones).toBe(0);
    expect(component.totalBaneadas).toBe(0);
    expect(component.cargando).toBeFalse();
  });

  it('debe mantener el estado de carga hasta completar las consultas', () => {
    const consulta = new Subject<Usuario[]>();
    usuarios.listar.and.returnValue(consulta);

    iniciar();

    expect(component.cargando).toBeTrue();

    consulta.next([administrador, usuario]);
    consulta.complete();

    expect(component.cargando).toBeFalse();
    expect(component.usuarios.length).toBe(2);
  });

  it('debe informar un error al cargar usuarios', () => {
    usuarios.listar.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    iniciar();

    expect(component.mensajeError)
      .toBe('No fue posible cargar los datos administrativos.');

    expect(component.cargando).toBeFalse();
  });

  it('debe informar un error al cargar publicaciones', () => {
    publicaciones.listar.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    iniciar();

    expect(component.mensajeError)
      .toBe('No fue posible cargar los datos administrativos.');

    expect(component.cargando).toBeFalse();
  });

  it('debe identificar al usuario actual', () => {
    iniciar();

    expect(component.esUsuarioActual(administrador)).toBeTrue();
    expect(component.esUsuarioActual(usuario)).toBeFalse();
  });

  it('debe manejar la ausencia de sesion', () => {
    auth.obtenerUsuarioActual.and.returnValue(null);

    iniciar();

    expect(component.esUsuarioActual(administrador)).toBeFalse();
  });

  it('debe impedir convertir un usuario que ya es administrador', () => {
    iniciar();

    component.convertirModerador(administrador);

    expect(confirmar).not.toHaveBeenCalled();
    expect(admin.convertirModerador).not.toHaveBeenCalled();
  });

  it('debe impedir conversiones simultaneas', () => {
    iniciar();

    component.procesando = true;
    component.convertirModerador(usuario);

    expect(confirmar).not.toHaveBeenCalled();
    expect(admin.convertirModerador).not.toHaveBeenCalled();
  });

  it('debe cancelar la conversion sin confirmacion', () => {
    iniciar();

    confirmar.and.returnValue(false);
    component.convertirModerador(usuario);

    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(admin.convertirModerador).not.toHaveBeenCalled();
    expect(component.procesando).toBeFalse();
  });

  it('debe convertir al usuario y recargar los datos', () => {
    iniciar();

    component.mensajeError = 'Error anterior';
    component.mensajeExito = 'Mensaje anterior';

    usuarios.listar.and.returnValue(
      of([administrador, { ...usuario, rol: 'ADMIN' }])
    );

    component.convertirModerador(usuario);

    expect(admin.convertirModerador)
      .toHaveBeenCalledOnceWith(usuario.id);

    expect(component.mensajeExito)
      .toBe('Usuario convertido a moderador correctamente.');

    expect(component.mensajeError).toBe('');
    expect(component.procesando).toBeFalse();
    expect(component.usuarios[1].rol).toBe('ADMIN');
    expect(usuarios.listar).toHaveBeenCalledTimes(2);
    expect(publicaciones.listar).toHaveBeenCalledTimes(2);
  });

  it('debe informar un error de conversion', () => {
    iniciar();

    admin.convertirModerador.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    component.convertirModerador(usuario);

    expect(component.mensajeError)
      .toBe('No fue posible convertir al usuario.');

    expect(component.mensajeExito).toBe('');
    expect(component.procesando).toBeFalse();
    expect(usuarios.listar).toHaveBeenCalledTimes(1);
  });

  it('debe mantener el estado durante una conversion pendiente', () => {
    iniciar();

    const operacion = new Subject<void>();

    admin.convertirModerador.and.returnValue(operacion);

    component.convertirModerador(usuario);

    expect(component.procesando).toBeTrue();

    component.convertirModerador(usuario);

    expect(admin.convertirModerador).toHaveBeenCalledTimes(1);

    operacion.next(undefined);
    operacion.complete();

    expect(component.procesando).toBeFalse();
  });

  it('debe impedir eliminar al usuario actual', () => {
    iniciar();

    component.eliminarUsuario(administrador);

    expect(confirmar).not.toHaveBeenCalled();
    expect(admin.eliminarUsuario).not.toHaveBeenCalled();
  });

  it('debe impedir eliminaciones simultaneas', () => {
    iniciar();

    component.procesando = true;
    component.eliminarUsuario(usuario);

    expect(confirmar).not.toHaveBeenCalled();
    expect(admin.eliminarUsuario).not.toHaveBeenCalled();
  });

  it('debe cancelar la eliminacion sin confirmacion', () => {
    iniciar();

    confirmar.and.returnValue(false);
    component.eliminarUsuario(usuario);

    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(admin.eliminarUsuario).not.toHaveBeenCalled();
  });

  it('debe eliminar al usuario y recargar los datos', () => {
    iniciar();

    component.mensajeError = 'Error anterior';
    component.mensajeExito = 'Mensaje anterior';

    usuarios.listar.and.returnValue(of([administrador]));

    component.eliminarUsuario(usuario);

    expect(admin.eliminarUsuario)
      .toHaveBeenCalledOnceWith(usuario.id);

    expect(component.mensajeExito)
      .toBe('Usuario eliminado correctamente.');

    expect(component.mensajeError).toBe('');
    expect(component.procesando).toBeFalse();
    expect(component.usuarios).toEqual([administrador]);
    expect(usuarios.listar).toHaveBeenCalledTimes(2);
    expect(publicaciones.listar).toHaveBeenCalledTimes(2);
  });

  it('debe informar un error de eliminacion', () => {
    iniciar();

    admin.eliminarUsuario.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    component.eliminarUsuario(usuario);

    expect(component.mensajeError)
      .toBe('No fue posible eliminar al usuario.');

    expect(component.mensajeExito).toBe('');
    expect(component.procesando).toBeFalse();
    expect(usuarios.listar).toHaveBeenCalledTimes(1);
  });

  it('debe mantener el estado durante una eliminacion pendiente', () => {
    iniciar();

    const operacion = new Subject<void>();

    admin.eliminarUsuario.and.returnValue(operacion);

    component.eliminarUsuario(usuario);

    expect(component.procesando).toBeTrue();

    component.eliminarUsuario(usuario);

    expect(admin.eliminarUsuario).toHaveBeenCalledTimes(1);

    operacion.next(undefined);
    operacion.complete();

    expect(component.procesando).toBeFalse();
  });

  afterEach(() => {
    if (fixture) {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
    }
  });

  // Interaccion DOM TIC 17

  it('debe conectar el boton convertir moderador con el usuario', () => {
    iniciar();

    const usuario = component.usuarios.find(
      item => item.rol === 'USUARIO'
    )!;

    const convertir = spyOn(component, 'convertirModerador');
    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector<HTMLButtonElement>(
      'tbody button.btn-outline-primary'
    )!.click();

    expect(convertir).toHaveBeenCalledOnceWith(usuario);
  });

  it('debe conectar el boton eliminar con el usuario correspondiente', () => {
    iniciar();

    const usuario = component.usuarios.find(
      item => !component.esUsuarioActual(item)
    )!;

    const eliminar = spyOn(component, 'eliminarUsuario');
    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector<HTMLButtonElement>(
      'tbody button.btn-outline-danger'
    )!.click();

    expect(eliminar).toHaveBeenCalledOnceWith(usuario);
  });

});