import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import {
  ActivatedRoute,
  Router,
  convertToParamMap,
  provideRouter
} from '@angular/router';
import { of, throwError } from 'rxjs';
import { CrearPublicacion } from './crear-publicacion';
import { AuthService } from '../../services/auth';
import { CategoriaService } from '../../services/categoria';
import { PublicacionService } from '../../services/publicacion';
import { Usuario } from '../../models/usuario';
import { Categoria } from '../../models/categoria';
import { Publicacion } from '../../models/publicacion';

describe('CrearPublicacion', () => {
  let component: CrearPublicacion;
  let fixture: ComponentFixture<CrearPublicacion>;
  let auth: jasmine.SpyObj<AuthService>;
  let categorias: jasmine.SpyObj<CategoriaService>;
  let publicaciones: jasmine.SpyObj<PublicacionService>;
  let router: Router;
  let parametroId: string | null;

  const usuario: Usuario = {
    id: 1,
    nombre: 'Usuario de prueba',
    nickname: 'guitarrista',
    correo: 'usuario@sonora.cl',
    rol: 'USUARIO'
  };

  const categoria = {
    id: 1,
    nombre: 'Guitarras'
  } as Categoria;

  const publicacion = {
    id: 10,
    usuarioId: 1,
    categoria,
    titulo: 'Guitarras electricas',
    contenido: 'Contenido de una publicacion musical',
    baneado: false
  } as Publicacion;

  const datosValidos = {
    titulo: ' Guitarras electricas ',
    contenido: ' Contenido de una publicacion musical ',
    categoriaId: 1
  };

  beforeEach(async () => {
    parametroId = null;

    auth = jasmine.createSpyObj<AuthService>(
      'AuthService', ['obtenerUsuarioActual']
    );

    categorias = jasmine.createSpyObj<CategoriaService>(
      'CategoriaService', ['listar']
    );

    publicaciones = jasmine.createSpyObj<PublicacionService>(
      'PublicacionService',
      ['buscarPorId', 'crear', 'actualizar']
    );

    auth.obtenerUsuarioActual.and.returnValue(usuario);
    categorias.listar.and.returnValue(of([categoria]));
    publicaciones.buscarPorId.and.returnValue(of(publicacion));
    publicaciones.crear.and.returnValue(of(publicacion));
    publicaciones.actualizar.and.returnValue(of(publicacion));

    await TestBed.configureTestingModule({
      imports: [CrearPublicacion],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: CategoriaService, useValue: categorias },
        { provide: PublicacionService, useValue: publicaciones },
        { provide: PLATFORM_ID, useValue: 'browser' },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: () => parametroId
              }
            }
          }
        }
      ]
    }).compileComponents();
  });

  function iniciar(id: string | null = null): void {
    parametroId = id;

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));

    fixture = TestBed.createComponent(CrearPublicacion);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function completarFormulario(): void {
    component.publicacionForm.setValue(datosValidos);
  }

  it('debe crear el componente y cargar las categorias', () => {
    iniciar();

    expect(component).toBeTruthy();
    expect(component.categorias).toEqual([categoria]);
    expect(component.modoEdicion).toBeFalse();
    expect(component.publicacionId).toBeNull();
    expect(publicaciones.buscarPorId).not.toHaveBeenCalled();
  });

  it('debe informar un error al cargar categorias', () => {
    categorias.listar.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    iniciar();

    expect(component.mensajeError)
      .toBe('No fue posible cargar las categorías.');
  });

  it('no debe realizar consultas durante SSR', () => {
    TestBed.overrideProvider(PLATFORM_ID, { useValue: 'server' });

    iniciar();

    expect(categorias.listar).not.toHaveBeenCalled();
    expect(publicaciones.buscarPorId).not.toHaveBeenCalled();
  });

  for (const id of ['abc', '0', '-1', '1.5']) {
    it(`debe rechazar el identificador ${id}`, () => {
      iniciar(id);

      expect(component.mensajeError)
        .toBe('Identificador de publicación inválido.');

      expect(publicaciones.buscarPorId).not.toHaveBeenCalled();
    });
  }

  it('debe redirigir al login si intenta editar sin sesion', () => {
    auth.obtenerUsuarioActual.and.returnValue(null);

    iniciar('10');

    expect(router.navigate).toHaveBeenCalledOnceWith(['/login']);
    expect(publicaciones.buscarPorId).not.toHaveBeenCalled();
  });

  it('debe cargar una publicacion propia para editar', () => {
    iniciar('10');

    expect(publicaciones.buscarPorId).toHaveBeenCalledOnceWith(10);
    expect(component.modoEdicion).toBeTrue();
    expect(component.publicacionId).toBe(10);

    expect(component.publicacionForm.getRawValue()).toEqual({
      titulo: publicacion.titulo,
      contenido: publicacion.contenido,
      categoriaId: categoria.id
    });
  });

  it('debe impedir editar una publicacion baneada', () => {
    publicaciones.buscarPorId.and.returnValue(
      of({ ...publicacion, baneado: true })
    );

    iniciar('10');

    expect(component.modoEdicion).toBeFalse();
    expect(component.mensajeError)
      .toBe('No tienes permiso para editar esta publicación.');
  });

  it('debe impedir editar una publicacion ajena', () => {
    publicaciones.buscarPorId.and.returnValue(
      of({ ...publicacion, usuarioId: 99 })
    );

    iniciar('10');

    expect(component.modoEdicion).toBeFalse();
    expect(component.mensajeError)
      .toBe('No tienes permiso para editar esta publicación.');
  });

  it('debe informar un error al cargar una publicacion', () => {
    publicaciones.buscarPorId.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    iniciar('10');

    expect(component.mensajeError)
      .toBe('No fue posible cargar la publicación.');
  });

  it('debe rechazar un formulario vacio', () => {
    iniciar();

    component.crearPublicacion();

    expect(component.publicacionForm.invalid).toBeTrue();
    expect(component.publicacionForm.controls.titulo.touched).toBeTrue();
    expect(publicaciones.crear).not.toHaveBeenCalled();
  });

  it('debe validar la longitud minima del titulo', () => {
    iniciar();

    component.publicacionForm.controls.titulo.setValue('ABC');

    expect(component.publicacionForm.controls.titulo.hasError('minlength'))
      .toBeTrue();
  });

  it('debe validar la longitud minima del contenido', () => {
    iniciar();

    component.publicacionForm.controls.contenido.setValue('Corto');

    expect(component.publicacionForm.controls.contenido.hasError('minlength'))
      .toBeTrue();
  });

  it('debe exigir una categoria seleccionada', () => {
    iniciar();

    expect(component.publicacionForm.controls.categoriaId.hasError('min'))
      .toBeTrue();
  });

  it('debe identificar campos invalidos tocados', () => {
    iniciar();

    expect(component.campoInvalido('titulo')).toBeFalse();

    component.publicacionForm.controls.titulo.markAsTouched();

    expect(component.campoInvalido('titulo')).toBeTrue();
    expect(component.campoInvalido('inexistente')).toBeFalse();

    component.publicacionForm.controls.titulo.setValue('Titulo valido');

    expect(component.campoInvalido('titulo')).toBeFalse();
  });

  it('debe redirigir al login si intenta crear sin sesion', () => {
    iniciar();
    completarFormulario();

    auth.obtenerUsuarioActual.and.returnValue(null);

    component.crearPublicacion();

    expect(router.navigate).toHaveBeenCalledOnceWith(['/login']);
    expect(publicaciones.crear).not.toHaveBeenCalled();
  });

  it('debe rechazar una categoria inexistente', () => {
    iniciar();
    completarFormulario();

    component.publicacionForm.controls.categoriaId.setValue(99);
    component.crearPublicacion();

    expect(component.mensajeError)
      .toBe('Selecciona una categoría válida.');

    expect(publicaciones.crear).not.toHaveBeenCalled();
  });

  it('debe crear una publicacion normalizando sus textos', () => {
    iniciar();
    completarFormulario();

    component.crearPublicacion();

    expect(publicaciones.crear).toHaveBeenCalledOnceWith({
      usuarioId: usuario.id,
      categoria,
      titulo: publicacion.titulo,
      contenido: publicacion.contenido,
      baneado: false
    });

    expect(router.navigate).toHaveBeenCalledOnceWith(
      ['/publicaciones'],
      {
        state: {
          mensajeExito: '¡Publicación creada exitosamente!'
        }
      }
    );
  });

  it('debe informar un error de creacion', () => {
    iniciar();
    completarFormulario();

    publicaciones.crear.and.returnValue(
      throwError(() => new Error('Error de creacion'))
    );

    component.crearPublicacion();

    expect(component.mensajeError).toBe('Error de creacion');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('debe rechazar la edicion sin identificador', () => {
    iniciar();
    completarFormulario();

    component.modoEdicion = true;
    component.publicacionId = null;

    component.crearPublicacion();

    expect(component.mensajeError)
      .toBe('No se identificó la publicación que deseas editar.');

    expect(publicaciones.actualizar).not.toHaveBeenCalled();
  });

  it('debe actualizar una publicacion propia', () => {
    iniciar('10');

    component.publicacionForm.controls.titulo
      .setValue(' Nuevo titulo musical ');

    component.crearPublicacion();

    expect(publicaciones.buscarPorId).toHaveBeenCalledTimes(2);

    expect(publicaciones.actualizar).toHaveBeenCalledOnceWith(
      10,
      {
        ...publicacion,
        titulo: 'Nuevo titulo musical'
      }
    );

    expect(router.navigate)
      .toHaveBeenCalledOnceWith(['/mis-publicaciones']);
  });

  it('debe verificar nuevamente los permisos antes de actualizar', () => {
    iniciar('10');

    publicaciones.buscarPorId.and.returnValue(
      of({ ...publicacion, usuarioId: 99 })
    );

    component.crearPublicacion();

    expect(component.mensajeError)
      .toBe('No tienes permiso para editar esta publicación.');

    expect(publicaciones.actualizar).not.toHaveBeenCalled();
  });

  it('debe impedir actualizar si la publicacion fue baneada', () => {
    iniciar('10');

    publicaciones.buscarPorId.and.returnValue(
      of({ ...publicacion, baneado: true })
    );

    component.crearPublicacion();

    expect(component.mensajeError)
      .toBe('No tienes permiso para editar esta publicación.');

    expect(publicaciones.actualizar).not.toHaveBeenCalled();
  });

  it('debe informar un error de actualizacion', () => {
    iniciar('10');

    publicaciones.actualizar.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    component.crearPublicacion();

    expect(component.mensajeError)
      .toBe('No fue posible actualizar la publicación.');

    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('debe informar un error al verificar la publicacion', () => {
    iniciar('10');

    publicaciones.buscarPorId.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    component.crearPublicacion();

    expect(component.mensajeError)
      .toBe('No fue posible verificar la publicación.');

    expect(publicaciones.actualizar).not.toHaveBeenCalled();
  });

  afterEach(() => {
    if (fixture) {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
    }
  });

  // Interaccion DOM TIC 17

  it('debe conectar el formulario de publicacion con su accion', () => {
    iniciar();

    const crear = spyOn(component, 'crearPublicacion');
    const elemento = fixture.nativeElement as HTMLElement;

    component.publicacionForm.patchValue({
      titulo: 'Guitarras electricas',
      contenido: 'Contenido de prueba para el foro',
      categoriaId: 1
    });

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect(elemento.querySelector<HTMLButtonElement>(
      'button[type="submit"]'
    )!.disabled).toBeFalse();

    elemento.querySelector('main form')!
      .dispatchEvent(new Event('submit', {
        bubbles: true,
        cancelable: true
      }));

    expect(crear).toHaveBeenCalledTimes(1);
  });

});