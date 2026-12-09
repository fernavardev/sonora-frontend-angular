import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  Router,
  convertToParamMap,
  provideRouter
} from '@angular/router';
import { of, throwError, Subject } from 'rxjs';
import { DetallePublicacion } from './detalle-publicacion';
import { PublicacionService } from '../../services/publicacion';
import { UsuarioService } from '../../services/usuario';
import { ComentarioService } from '../../services/comentario';
import { AuthService } from '../../services/auth';
import { AdminService } from '../../services/admin';
import { Publicacion } from '../../models/publicacion';
import { Comentario } from '../../models/comentario';
import { Usuario } from '../../models/usuario';

describe('DetallePublicacion', () => {
  let component: DetallePublicacion;
  let fixture: ComponentFixture<DetallePublicacion>;
  let publicaciones: jasmine.SpyObj<PublicacionService>;
  let usuarios: jasmine.SpyObj<UsuarioService>;
  let comentarios: jasmine.SpyObj<ComentarioService>;
  let auth: jasmine.SpyObj<AuthService>;
  let admin: jasmine.SpyObj<AdminService>;
  let router: Router;
  let confirmar: jasmine.Spy;
  let parametroId: string;

  const usuario: Usuario = {
    id: 1,
    nombre: 'Usuario de prueba',
    nickname: 'guitarrista',
    correo: 'usuario@sonora.cl',
    rol: 'USUARIO'
  };

  const administrador: Usuario = {
    ...usuario,
    id: 2,
    nickname: 'administrador',
    rol: 'ADMIN'
  };

  const publicacion: Publicacion = {
    id: 10,
    usuarioId: 1,
    categoria: {
      id: 1,
      nombre: 'Guitarras',
      descripcion: 'Instrumentos de cuerda'
    },
    titulo: 'Guitarras electricas',
    contenido: 'Contenido musical de prueba',
    baneado: false
  };

  const propio: Comentario = {
    id: 100,
    publicacion,
    nicknameAutor: usuario.nickname,
    contenido: 'Excelente publicacion',
    baneado: false
  };

  const ajeno: Comentario = {
    ...propio,
    id: 200,
    nicknameAutor: 'otro-musico'
  };

  const baneado: Comentario = {
    ...propio,
    id: 300,
    baneado: true
  };

  beforeEach(async () => {
    parametroId = '10';

    publicaciones = jasmine.createSpyObj<PublicacionService>(
      'PublicacionService', ['buscarPorId']
    );

    usuarios = jasmine.createSpyObj<UsuarioService>(
      'UsuarioService', ['buscarPorId']
    );

    comentarios = jasmine.createSpyObj<ComentarioService>(
      'ComentarioService',
      ['listarPorPublicacion', 'crear', 'actualizar', 'eliminar']
    );

    auth = jasmine.createSpyObj<AuthService>(
      'AuthService', ['obtenerUsuarioActual']
    );

    admin = jasmine.createSpyObj<AdminService>(
      'AdminService',
      ['banearPublicacion', 'desbanearPublicacion', 'eliminarComentario']
    );

    publicaciones.buscarPorId.and.returnValue(of(publicacion));
    usuarios.buscarPorId.and.returnValue(of(usuario));

    comentarios.listarPorPublicacion.and.returnValue(
      of([propio, ajeno, baneado])
    );

    comentarios.crear.and.returnValue(of(propio));
    comentarios.actualizar.and.returnValue(of(propio));
    comentarios.eliminar.and.returnValue(of(undefined));

    auth.obtenerUsuarioActual.and.returnValue(usuario);

    admin.banearPublicacion.and.returnValue(of(undefined));
    admin.desbanearPublicacion.and.returnValue(of(undefined));
    admin.eliminarComentario.and.returnValue(of(undefined));

    confirmar = spyOn(window, 'confirm').and.returnValue(true);

    await TestBed.configureTestingModule({
      imports: [DetallePublicacion],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: PublicacionService, useValue: publicaciones },
        { provide: UsuarioService, useValue: usuarios },
        { provide: ComentarioService, useValue: comentarios },
        { provide: AuthService, useValue: auth },
        { provide: AdminService, useValue: admin },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              get paramMap() {
                return convertToParamMap({ id: parametroId });
              }
            }
          }
        }
      ]
    }).compileComponents();
  });

  function iniciar(): void {
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));

    fixture = TestBed.createComponent(DetallePublicacion);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function prepararEdicion(): void {
    component.iniciarEdicionComentario(propio);
    component.edicionComentarioForm.controls.contenido
      .setValue(' Comentario actualizado ');
  }

  it('debe cargar la publicacion, autor y comentarios visibles', () => {
    iniciar();

    expect(component.publicacion).toEqual(publicacion);
    expect(component.usuarioActual).toEqual(usuario);
    expect(component.nicknameAutor).toBe(usuario.nickname);
    expect(component.comentarios).toEqual([propio, ajeno]);
    expect(publicaciones.buscarPorId).toHaveBeenCalledOnceWith(10);
    expect(usuarios.buscarPorId).toHaveBeenCalledOnceWith(1);
    expect(comentarios.listarPorPublicacion)
      .toHaveBeenCalledOnceWith(10);
  });

  for (const id of ['abc', '0', '-1', '1.5']) {
    it(`debe rechazar el identificador ${id}`, () => {
      parametroId = id;
      iniciar();

      expect(component.mensajeError)
        .toBe('Identificador de publicaci\u00f3n inv\u00e1lido.');

      expect(publicaciones.buscarPorId).not.toHaveBeenCalled();
    });
  }

  it('debe informar una publicacion inexistente', () => {
    publicaciones.buscarPorId.and.returnValue(
      of(null as unknown as Publicacion)
    );

    iniciar();

    expect(component.mensajeError)
      .toBe('Publicaci\u00f3n no encontrada.');

    expect(usuarios.buscarPorId).not.toHaveBeenCalled();
  });

  it('debe informar un error al cargar la publicacion', () => {
    publicaciones.buscarPorId.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    iniciar();

    expect(component.mensajeError)
      .toBe('No fue posible cargar la publicaci\u00f3n.');
  });

  it('no debe cargar comentarios de publicaciones baneadas', () => {
    publicaciones.buscarPorId.and.returnValue(
      of({ ...publicacion, baneado: true })
    );

    iniciar();

    expect(component.publicacion?.baneado).toBeTrue();
    expect(comentarios.listarPorPublicacion).not.toHaveBeenCalled();
  });

  it('debe reconocer un autor inexistente', () => {
    usuarios.buscarPorId.and.returnValue(
      of(null as unknown as Usuario)
    );

    iniciar();

    expect(component.nicknameAutor).toBe('Usuario desconocido');
  });

  it('debe manejar un error al consultar al autor', () => {
    usuarios.buscarPorId.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    iniciar();

    expect(component.nicknameAutor).toBe('Usuario desconocido');
  });

  it('debe informar un error al cargar comentarios', () => {
    comentarios.listarPorPublicacion.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    iniciar();

    expect(component.mensajeErrorComentarios)
      .toBe('No fue posible cargar los comentarios.');
  });

  it('debe volver al listado de publicaciones', () => {
    iniciar();
    component.volver();

    expect(router.navigate)
      .toHaveBeenCalledOnceWith(['/publicaciones']);
  });

  it('debe rechazar comentarios vacios', () => {
    iniciar();
    component.crearComentario();

    expect(component.comentarioForm.invalid).toBeTrue();
    expect(component.comentarioForm.controls.contenido.touched)
      .toBeTrue();

    expect(comentarios.crear).not.toHaveBeenCalled();
  });

  it('debe impedir comentar una publicacion baneada', () => {
    iniciar();

    component.publicacion = { ...publicacion, baneado: true };
    component.comentarioForm.controls.contenido.setValue('Hola');

    component.crearComentario();

    expect(comentarios.crear).not.toHaveBeenCalled();
  });

  it('debe redirigir al login si no existe sesion', () => {
    iniciar();

    auth.obtenerUsuarioActual.and.returnValue(null);
    component.comentarioForm.controls.contenido.setValue('Hola');

    component.crearComentario();

    expect(router.navigate).toHaveBeenCalledOnceWith(['/login']);
    expect(comentarios.crear).not.toHaveBeenCalled();
  });

  it('debe impedir comentar sin una publicacion', () => {
    iniciar();

    component.publicacion = null;
    component.comentarioForm.controls.contenido.setValue('Hola');

    component.crearComentario();

    expect(component.mensajeErrorCrearComentario)
      .toBe('No se encontr\u00f3 la publicaci\u00f3n.');

    expect(comentarios.crear).not.toHaveBeenCalled();
  });

  it('debe rechazar contenido compuesto por espacios', () => {
    iniciar();

    component.comentarioForm.controls.contenido.setValue('   ');
    component.crearComentario();

    expect(component.mensajeErrorCrearComentario)
      .toBe('El comentario debe tener al menos 2 caracteres.');

    expect(comentarios.crear).not.toHaveBeenCalled();
  });

  it('debe crear un comentario y recargar el listado', () => {
    iniciar();

    component.comentarioForm.controls.contenido.setValue(' Hola ');
    component.crearComentario();

    expect(comentarios.crear).toHaveBeenCalledOnceWith({
      publicacion,
      nicknameAutor: usuario.nickname,
      contenido: 'Hola',
      baneado: false
    });

    expect(component.comentarioForm.controls.contenido.value)
      .toBeNull();

    expect(comentarios.listarPorPublicacion).toHaveBeenCalledTimes(2);
  });

  it('debe informar el mensaje de error al crear', () => {
    iniciar();

    comentarios.crear.and.returnValue(
      throwError(() => new Error('Error de creacion'))
    );

    component.comentarioForm.controls.contenido.setValue('Hola');
    component.crearComentario();

    expect(component.mensajeErrorCrearComentario)
      .toBe('Error de creacion');
  });

  it('debe informar un error generico al crear', () => {
    iniciar();

    comentarios.crear.and.returnValue(throwError(() => ({})));

    component.comentarioForm.controls.contenido.setValue('Hola');
    component.crearComentario();

    expect(component.mensajeErrorCrearComentario)
      .toBe('No fue posible publicar el comentario.');
  });

  it('debe permitir editar y eliminar comentarios propios', () => {
    iniciar();

    expect(component.puedeEditarComentario(propio)).toBeTrue();
    expect(component.puedeEliminarComentario(propio)).toBeTrue();
    expect(component.esAdmin()).toBeFalse();
  });

  it('debe impedir modificar comentarios ajenos', () => {
    iniciar();

    expect(component.puedeEditarComentario(ajeno)).toBeFalse();
    expect(component.puedeEliminarComentario(ajeno)).toBeFalse();

    component.iniciarEdicionComentario(ajeno);
    component.eliminarComentario(ajeno);

    expect(component.comentarioEnEdicionId).toBeNull();
    expect(confirmar).not.toHaveBeenCalled();
  });

  it('debe impedir modificar comentarios sin sesion', () => {
    auth.obtenerUsuarioActual.and.returnValue(null);
    iniciar();

    expect(component.puedeEditarComentario(propio)).toBeFalse();
    expect(component.puedeEliminarComentario(propio)).toBeFalse();
    expect(component.esAdmin()).toBeFalse();
  });

  it('debe permitir al administrador eliminar comentarios ajenos', () => {
    auth.obtenerUsuarioActual.and.returnValue(administrador);
    iniciar();

    expect(component.esAdmin()).toBeTrue();
    expect(component.puedeEliminarComentario(ajeno)).toBeTrue();
    expect(component.puedeEditarComentario(ajeno)).toBeFalse();
  });

  it('debe iniciar y cancelar la edicion de un comentario', () => {
    iniciar();

    component.iniciarEdicionComentario(propio);

    expect(component.comentarioEnEdicionId).toBe(propio.id);
    expect(component.edicionComentarioForm.controls.contenido.value)
      .toBe(propio.contenido);

    component.cancelarEdicionComentario();

    expect(component.comentarioEnEdicionId).toBeNull();
    expect(component.mensajeErrorEditarComentario).toBe('');
    expect(component.edicionComentarioForm.controls.contenido.value)
      .toBeNull();
  });

  it('debe rechazar una edicion vacia', () => {
    iniciar();

    component.guardarEdicionComentario();

    expect(component.edicionComentarioForm.controls.contenido.touched)
      .toBeTrue();

    expect(comentarios.actualizar).not.toHaveBeenCalled();
  });

  it('debe rechazar la edicion de un comentario inexistente', () => {
    iniciar();

    component.comentarioEnEdicionId = 999;
    component.edicionComentarioForm.controls.contenido.setValue('Hola');

    component.guardarEdicionComentario();

    expect(component.mensajeErrorEditarComentario)
      .toBe('No tienes permiso para editar este comentario.');
  });

  it('debe verificar el permiso antes de guardar la edicion', () => {
    iniciar();

    component.comentarioEnEdicionId = ajeno.id;
    component.edicionComentarioForm.controls.contenido.setValue('Hola');

    component.guardarEdicionComentario();

    expect(component.mensajeErrorEditarComentario)
      .toBe('No tienes permiso para editar este comentario.');

    expect(comentarios.actualizar).not.toHaveBeenCalled();
  });

  it('debe rechazar una edicion compuesta por espacios', () => {
    iniciar();
    prepararEdicion();

    component.edicionComentarioForm.controls.contenido.setValue('   ');
    component.guardarEdicionComentario();

    expect(component.mensajeErrorEditarComentario)
      .toBe('El comentario debe tener al menos 2 caracteres.');
  });

  it('debe guardar la edicion y recargar los comentarios', () => {
    iniciar();
    prepararEdicion();

    component.guardarEdicionComentario();

    expect(comentarios.actualizar).toHaveBeenCalledOnceWith(
      propio.id,
      { ...propio, contenido: 'Comentario actualizado' }
    );

    expect(component.comentarioEnEdicionId).toBeNull();
    expect(comentarios.listarPorPublicacion).toHaveBeenCalledTimes(2);
  });

  it('debe manejar el error de edicion', () => {
    iniciar();
    prepararEdicion();

    comentarios.actualizar.and.returnValue(
      throwError(() => new Error('Error de edicion'))
    );

    component.guardarEdicionComentario();

    expect(component.mensajeErrorEditarComentario)
      .toBe('Error de edicion');
  });

  it('debe manejar un error generico de edicion', () => {
    iniciar();
    prepararEdicion();

    comentarios.actualizar.and.returnValue(throwError(() => ({})));

    component.guardarEdicionComentario();

    expect(component.mensajeErrorEditarComentario)
      .toBe('No fue posible editar el comentario.');
  });

  it('debe cancelar la eliminacion si el usuario no confirma', () => {
    iniciar();

    confirmar.and.returnValue(false);
    component.eliminarComentario(propio);

    expect(comentarios.eliminar).not.toHaveBeenCalled();
    expect(admin.eliminarComentario).not.toHaveBeenCalled();
  });

  it('debe eliminar un comentario propio', () => {
    iniciar();

    component.eliminarComentario(propio);

    expect(comentarios.eliminar).toHaveBeenCalledOnceWith(propio.id);
    expect(admin.eliminarComentario).not.toHaveBeenCalled();
    expect(comentarios.listarPorPublicacion).toHaveBeenCalledTimes(2);
  });

  it('debe eliminar un comentario mediante el servicio admin', () => {
    auth.obtenerUsuarioActual.and.returnValue(administrador);
    iniciar();

    component.eliminarComentario(ajeno);

    expect(admin.eliminarComentario).toHaveBeenCalledOnceWith(ajeno.id);
    expect(comentarios.eliminar).not.toHaveBeenCalled();
  });

  it('debe informar un error de eliminacion', () => {
    iniciar();

    comentarios.eliminar.and.returnValue(
      throwError(() => new Error('Error de eliminacion'))
    );

    component.eliminarComentario(propio);

    expect(component.mensajeErrorComentarios)
      .toBe('Error de eliminacion');
  });

  it('debe informar un error generico de eliminacion', () => {
    iniciar();

    comentarios.eliminar.and.returnValue(throwError(() => ({})));

    component.eliminarComentario(propio);

    expect(component.mensajeErrorComentarios)
      .toBe('No fue posible eliminar el comentario.');
  });

  it('debe impedir moderar publicaciones a usuarios normales', () => {
    iniciar();

    component.banearPublicacion();
    component.desbanearPublicacion();

    expect(confirmar).not.toHaveBeenCalled();
    expect(admin.banearPublicacion).not.toHaveBeenCalled();
    expect(admin.desbanearPublicacion).not.toHaveBeenCalled();
  });

  it('debe impedir moderar sin una publicacion cargada', () => {
    auth.obtenerUsuarioActual.and.returnValue(administrador);
    iniciar();

    component.publicacion = null;

    component.banearPublicacion();
    component.desbanearPublicacion();

    expect(confirmar).not.toHaveBeenCalled();
  });

  it('debe impedir banear una publicacion ya baneada', () => {
    auth.obtenerUsuarioActual.and.returnValue(administrador);
    iniciar();

    component.publicacion = { ...publicacion, baneado: true };
    component.banearPublicacion();

    expect(admin.banearPublicacion).not.toHaveBeenCalled();
  });

  it('debe impedir desbanear una publicacion activa', () => {
    auth.obtenerUsuarioActual.and.returnValue(administrador);
    iniciar();

    component.desbanearPublicacion();

    expect(admin.desbanearPublicacion).not.toHaveBeenCalled();
  });

  it('debe impedir operaciones de moderacion simultaneas', () => {
    auth.obtenerUsuarioActual.and.returnValue(administrador);
    iniciar();

    component.procesandoBaneo = true;
    component.banearPublicacion();

    component.publicacion = { ...publicacion, baneado: true };
    component.desbanearPublicacion();

    expect(confirmar).not.toHaveBeenCalled();
    expect(admin.banearPublicacion).not.toHaveBeenCalled();
    expect(admin.desbanearPublicacion).not.toHaveBeenCalled();
  });

  it('debe cancelar el baneo si no existe confirmacion', () => {
    auth.obtenerUsuarioActual.and.returnValue(administrador);
    iniciar();

    confirmar.and.returnValue(false);
    component.banearPublicacion();

    expect(admin.banearPublicacion).not.toHaveBeenCalled();
  });

  it('debe banear una publicacion y limpiar los comentarios', () => {
    auth.obtenerUsuarioActual.and.returnValue(administrador);
    iniciar();

    component.comentarioEnEdicionId = propio.id;
    component.banearPublicacion();

    expect(admin.banearPublicacion).toHaveBeenCalledOnceWith(10);
    expect(component.publicacion?.baneado).toBeTrue();
    expect(component.comentarios).toEqual([]);
    expect(component.comentarioEnEdicionId).toBeNull();
    expect(component.procesandoBaneo).toBeFalse();
  });

  it('debe mantener el estado de procesamiento durante el baneo', () => {
    auth.obtenerUsuarioActual.and.returnValue(administrador);
    iniciar();

    const operacion = new Subject<void>();
    admin.banearPublicacion.and.returnValue(operacion);

    component.banearPublicacion();

    expect(component.procesandoBaneo).toBeTrue();

    component.banearPublicacion();

    expect(admin.banearPublicacion).toHaveBeenCalledTimes(1);

    operacion.next(undefined);
    operacion.complete();

    expect(component.procesandoBaneo).toBeFalse();
    expect(component.publicacion?.baneado).toBeTrue();
  });

  it('debe informar un error de baneo', () => {
    auth.obtenerUsuarioActual.and.returnValue(administrador);
    iniciar();

    admin.banearPublicacion.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    component.banearPublicacion();

    expect(component.mensajeError)
      .toBe('No fue posible banear la publicaci\u00f3n.');

    expect(component.procesandoBaneo).toBeFalse();
    expect(component.publicacion?.baneado).toBeFalse();
  });

  it('debe cancelar el desbaneo sin confirmacion', () => {
    auth.obtenerUsuarioActual.and.returnValue(administrador);
    iniciar();

    component.publicacion = { ...publicacion, baneado: true };
    confirmar.and.returnValue(false);

    component.desbanearPublicacion();

    expect(admin.desbanearPublicacion).not.toHaveBeenCalled();
  });

  it('debe informar un error de desbaneo', () => {
    auth.obtenerUsuarioActual.and.returnValue(administrador);
    iniciar();

    component.publicacion = { ...publicacion, baneado: true };

    admin.desbanearPublicacion.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    component.desbanearPublicacion();

    expect(admin.desbanearPublicacion).toHaveBeenCalledOnceWith(10);

    expect(component.mensajeError)
      .toBe('No se pudo desbanear la publicaci\u00f3n.');

    expect(component.procesandoBaneo).toBeFalse();
  });

  afterEach(() => {
    if (fixture) {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
    }
  });

  // Interaccion DOM TIC 17

  it('debe renderizar la validacion del comentario nuevo', () => {
    iniciar();

    component.comentarioForm.controls.contenido.setValue('');
    component.comentarioForm.controls.contenido.markAsTouched();

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('.nuevo-comentario-card')!.textContent)
      .toContain('El comentario debe tener al menos 2 caracteres.');
  });

  it('debe renderizar la validacion del comentario en edicion', () => {
    iniciar();

    component.iniciarEdicionComentario(propio);
    component.edicionComentarioForm.controls.contenido.setValue('');
    component.edicionComentarioForm.controls.contenido.markAsTouched();

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('.comentario-card')!.textContent)
      .toContain('El comentario debe tener al menos 2 caracteres.');
  });

  it('debe conectar el boton volver con su accion', () => {
    iniciar();

    const volver = spyOn(component, 'volver');

    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector<HTMLButtonElement>(
      'main button.btn-outline-secondary'
    )!.click();

    expect(volver).toHaveBeenCalledTimes(1);
  });

  it('debe conectar el formulario de comentario con su accion', () => {
    iniciar();

    const crear = spyOn(component, 'crearComentario');

    component.comentarioForm.controls.contenido
      .setValue('Comentario desde la interfaz');

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector('.nuevo-comentario-card form')!
      .dispatchEvent(new Event('submit', {
        bubbles: true,
        cancelable: true
      }));

    expect(crear).toHaveBeenCalledTimes(1);
  });

  it('debe iniciar la edicion desde el boton correspondiente', () => {
    iniciar();

    const editar = spyOn(component, 'iniciarEdicionComentario')
      .and.callThrough();

    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector<HTMLButtonElement>(
      '.comentario-card button.btn-outline-primary'
    )!.click();

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect(editar).toHaveBeenCalledOnceWith(propio);

    expect(elemento.querySelector('#contenidoEdicion'))
      .not.toBeNull();
  });

  it('debe conectar el formulario de edicion con su accion', () => {
    iniciar();

    component.iniciarEdicionComentario(propio);

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const guardar = spyOn(component, 'guardarEdicionComentario');
    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector('.comentario-card form')!
      .dispatchEvent(new Event('submit', {
        bubbles: true,
        cancelable: true
      }));

    expect(guardar).toHaveBeenCalledTimes(1);
  });

  it('debe cancelar la edicion desde la interfaz', () => {
    iniciar();

    component.iniciarEdicionComentario(propio);

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const cancelar = spyOn(component, 'cancelarEdicionComentario')
      .and.callThrough();

    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector<HTMLButtonElement>(
      '.comentario-card button.btn-outline-secondary'
    )!.click();

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect(cancelar).toHaveBeenCalledTimes(1);
    expect(elemento.querySelector('#contenidoEdicion')).toBeNull();
  });

  it('debe conectar el boton eliminar comentario con su accion', () => {
    iniciar();

    const eliminar = spyOn(component, 'eliminarComentario');
    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector<HTMLButtonElement>(
      '.comentario-card button.btn-outline-danger'
    )!.click();

    expect(eliminar).toHaveBeenCalledOnceWith(propio);
  });

  it('debe conectar el boton banear con su accion administrativa', () => {
    iniciar();

    component.usuarioActual = administrador;

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const banear = spyOn(component, 'banearPublicacion');
    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector<HTMLButtonElement>(
      'article button.btn-outline-danger'
    )!.click();

    expect(banear).toHaveBeenCalledTimes(1);
  });

  it('debe conectar el boton desbanear con su accion administrativa', () => {
    iniciar();

    component.usuarioActual = administrador;
    component.publicacion = {
      ...publicacion,
      baneado: true
    };

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const desbanear = spyOn(component, 'desbanearPublicacion');
    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector<HTMLButtonElement>(
      'article button.btn-outline-success'
    )!.click();

    expect(desbanear).toHaveBeenCalledTimes(1);
  });



  // Cobertura funcional residual TIC 18

  it('debe mostrar el mensaje cuando no existen comentarios', () => {
    iniciar();

    component.comentarios = [];
    component.mensajeErrorComentarios = '';

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.textContent)
      .toContain('Esta publicaci\u00f3n todav\u00eda no tiene comentarios.');

    expect(elemento.querySelectorAll('.comentario-card').length)
      .toBe(0);
  });

  it('debe ocultar el mensaje de lista vacia cuando existe un error', () => {
    iniciar();

    component.comentarios = [];
    component.mensajeErrorComentarios =
      'No fue posible cargar los comentarios.';

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.textContent)
      .toContain('No fue posible cargar los comentarios.');

    expect(elemento.textContent)
      .not.toContain('Esta publicaci\u00f3n todav\u00eda no tiene comentarios.');
  });

});