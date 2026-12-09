import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { MisPublicaciones } from './mis-publicaciones';
import { AuthService } from '../../services/auth';
import { PublicacionService } from '../../services/publicacion';
import { ComentarioService } from '../../services/comentario';
import { Usuario } from '../../models/usuario';
import { Publicacion } from '../../models/publicacion';

describe('MisPublicaciones', () => {
  let component: MisPublicaciones;
  let fixture: ComponentFixture<MisPublicaciones>;
  let auth: jasmine.SpyObj<AuthService>;
  let publicaciones: jasmine.SpyObj<PublicacionService>;
  let comentarios: jasmine.SpyObj<ComentarioService>;
  let confirmar: jasmine.Spy;

  const usuario: Usuario = {
    id: 1,
    nombre: 'Usuario de prueba',
    nickname: 'guitarrista',
    correo: 'usuario@sonora.cl',
    rol: 'USUARIO'
  };

  const propia: Publicacion = {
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

  const ajena: Publicacion = {
    ...propia,
    id: 20,
    usuarioId: 99
  };

  beforeEach(async () => {
    auth = jasmine.createSpyObj<AuthService>(
      'AuthService', ['obtenerUsuarioActual']
    );

    publicaciones = jasmine.createSpyObj<PublicacionService>(
      'PublicacionService',
      ['listar', 'buscarPorId', 'eliminar']
    );

    comentarios = jasmine.createSpyObj<ComentarioService>(
      'ComentarioService', ['eliminarPorPublicacion']
    );

    auth.obtenerUsuarioActual.and.returnValue(usuario);
    publicaciones.listar.and.returnValue(of([propia, ajena]));
    publicaciones.buscarPorId.and.returnValue(of(propia));
    publicaciones.eliminar.and.returnValue(of(undefined));
    comentarios.eliminarPorPublicacion.and.returnValue(of(undefined));

    confirmar = spyOn(window, 'confirm').and.returnValue(true);

    await TestBed.configureTestingModule({
      imports: [MisPublicaciones],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: PublicacionService, useValue: publicaciones },
        { provide: ComentarioService, useValue: comentarios }
      ]
    }).compileComponents();
  });

  function iniciar(): void {
    fixture = TestBed.createComponent(MisPublicaciones);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('debe cargar solamente las publicaciones propias', () => {
    iniciar();

    expect(component.publicaciones).toEqual([propia]);
    expect(component.mensajeError).toBe('');
    expect(publicaciones.listar).toHaveBeenCalledTimes(1);
  });

  it('debe impedir cargar publicaciones sin sesion', () => {
    auth.obtenerUsuarioActual.and.returnValue(null);

    iniciar();

    expect(component.mensajeError)
      .toBe('Debes iniciar sesión para ver tus publicaciones.');

    expect(publicaciones.listar).not.toHaveBeenCalled();
  });

  it('debe manejar una lista vacia', () => {
    publicaciones.listar.and.returnValue(of([]));

    iniciar();

    expect(component.publicaciones).toEqual([]);
  });

  it('debe informar un error de carga', () => {
    publicaciones.listar.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    iniciar();

    expect(component.mensajeError)
      .toBe('No fue posible cargar tus publicaciones.');
  });

  it('debe impedir eliminar sin sesion', () => {
    iniciar();

    auth.obtenerUsuarioActual.and.returnValue(null);
    component.eliminarPublicacion(propia);

    expect(component.mensajeError)
      .toBe('No tienes permiso para eliminar esta publicación.');

    expect(confirmar).not.toHaveBeenCalled();
    expect(publicaciones.eliminar).not.toHaveBeenCalled();
  });

  it('debe impedir eliminar una publicacion ajena', () => {
    iniciar();

    component.eliminarPublicacion(ajena);

    expect(component.mensajeError)
      .toBe('No tienes permiso para eliminar esta publicación.');

    expect(confirmar).not.toHaveBeenCalled();
    expect(publicaciones.buscarPorId).not.toHaveBeenCalled();
  });

  it('debe cancelar la eliminacion si el usuario no confirma', () => {
    iniciar();

    confirmar.and.returnValue(false);
    component.eliminarPublicacion(propia);

    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(publicaciones.buscarPorId).not.toHaveBeenCalled();
    expect(comentarios.eliminarPorPublicacion).not.toHaveBeenCalled();
    expect(publicaciones.eliminar).not.toHaveBeenCalled();
  });

  it('debe verificar nuevamente el propietario antes de eliminar', () => {
    iniciar();

    publicaciones.buscarPorId.and.returnValue(of(ajena));

    component.eliminarPublicacion(propia);

    expect(component.mensajeError)
      .toBe('No tienes permiso para eliminar esta publicación.');

    expect(comentarios.eliminarPorPublicacion).not.toHaveBeenCalled();
    expect(publicaciones.eliminar).not.toHaveBeenCalled();
  });

  it('debe eliminar los comentarios antes de eliminar la publicacion', () => {
    iniciar();

    const secuencia: string[] = [];

    publicaciones.buscarPorId.and.callFake(() => {
      secuencia.push('verificar');
      return of(propia);
    });

    comentarios.eliminarPorPublicacion.and.callFake(() => {
      secuencia.push('comentarios');
      return of(undefined);
    });

    publicaciones.eliminar.and.callFake(() => {
      secuencia.push('publicacion');
      return of(undefined);
    });

    publicaciones.listar.and.callFake(() => {
      secuencia.push('recargar');
      return of([ajena]);
    });

    component.eliminarPublicacion(propia);

    expect(secuencia).toEqual([
      'verificar',
      'comentarios',
      'publicacion',
      'recargar'
    ]);

    expect(publicaciones.buscarPorId).toHaveBeenCalledOnceWith(10);
    expect(comentarios.eliminarPorPublicacion)
      .toHaveBeenCalledOnceWith(10);
    expect(publicaciones.eliminar).toHaveBeenCalledOnceWith(10);
    expect(component.publicaciones).toEqual([]);
    expect(component.mensajeError).toBe('');
  });

  it('debe informar un error al verificar la publicacion', () => {
    iniciar();

    publicaciones.buscarPorId.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    component.eliminarPublicacion(propia);

    expect(component.mensajeError)
      .toBe('No fue posible verificar la publicación.');

    expect(comentarios.eliminarPorPublicacion).not.toHaveBeenCalled();
    expect(publicaciones.eliminar).not.toHaveBeenCalled();
  });

  it('debe detener la eliminacion si fallan los comentarios', () => {
    iniciar();

    comentarios.eliminarPorPublicacion.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    component.eliminarPublicacion(propia);

    expect(component.mensajeError)
      .toBe('No fue posible eliminar los comentarios asociados.');

    expect(publicaciones.eliminar).not.toHaveBeenCalled();
  });

  it('debe informar un error al eliminar la publicacion', () => {
    iniciar();

    publicaciones.eliminar.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    component.eliminarPublicacion(propia);

    expect(component.mensajeError)
      .toBe('No fue posible eliminar la publicación.');

    expect(publicaciones.listar).toHaveBeenCalledTimes(1);
  });

  afterEach(() => {
    if (fixture) {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
    }
  });

  // Interaccion DOM TIC 17

  it('debe renderizar una publicacion baneada sin permitir su edicion', () => {
    iniciar();

    const original = component.publicaciones[0];

    component.publicaciones = [
      { ...original, baneado: true }
    ];

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const tarjeta = elemento.querySelector('article')!;

    expect(tarjeta.textContent)
      .toContain('Esta publicaci\u00f3n ha sido baneada');

    expect(tarjeta.textContent)
      .toContain('Ver publicaci\u00f3n');

    expect(tarjeta.textContent).not.toContain('Editar');

    expect(tarjeta.querySelector('.publicacion-contenido'))
      .toBeNull();
  });

  it('debe conectar el boton eliminar con la publicacion correspondiente', () => {
    iniciar();

    const publicacion = component.publicaciones[0];
    const eliminar = spyOn(component, 'eliminarPublicacion');

    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector<HTMLButtonElement>(
      '.publicacion-acciones button'
    )!.click();

    expect(eliminar).toHaveBeenCalledOnceWith(publicacion);
  });

});