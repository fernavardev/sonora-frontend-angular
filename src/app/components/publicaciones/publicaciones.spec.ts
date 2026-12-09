import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  ParamMap,
  convertToParamMap,
  provideRouter
} from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { Publicaciones } from './publicaciones';
import { PublicacionService } from '../../services/publicacion';
import { CategoriaService } from '../../services/categoria';
import { UsuarioService } from '../../services/usuario';
import { Publicacion } from '../../models/publicacion';
import { Categoria } from '../../models/categoria';
import { Usuario } from '../../models/usuario';

describe('Publicaciones', () => {
  let component: Publicaciones;
  let fixture: ComponentFixture<Publicaciones>;
  let publicaciones: jasmine.SpyObj<PublicacionService>;
  let categorias: jasmine.SpyObj<CategoriaService>;
  let usuarios: jasmine.SpyObj<UsuarioService>;
  let parametros: BehaviorSubject<ParamMap>;
  let estadoAnterior: any;

  const categoria1 = {
    id: 1,
    nombre: 'Guitarras'
  } as Categoria;

  const categoria2 = {
    id: 2,
    nombre: 'Produccion musical'
  } as Categoria;

  const usuario: Usuario = {
    id: 1,
    nombre: 'Usuario de prueba',
    nickname: 'guitarrista',
    correo: 'usuario@sonora.cl',
    rol: 'USUARIO'
  };

  const publicacion1 = {
    id: 10,
    usuarioId: 1,
    categoria: categoria1,
    titulo: 'Guitarras electricas',
    contenido: 'Contenido musical de prueba',
    baneado: false
  } as Publicacion;

  const publicacion2 = {
    ...publicacion1,
    id: 20,
    categoria: categoria2,
    titulo: 'Produccion musical'
  };

  beforeEach(async () => {
    estadoAnterior = history.state;
    history.replaceState({}, '');

    parametros = new BehaviorSubject<ParamMap>(
      convertToParamMap({})
    );

    publicaciones = jasmine.createSpyObj<PublicacionService>(
      'PublicacionService', ['listar']
    );

    categorias = jasmine.createSpyObj<CategoriaService>(
      'CategoriaService', ['listar']
    );

    usuarios = jasmine.createSpyObj<UsuarioService>(
      'UsuarioService', ['listar']
    );

    publicaciones.listar.and.returnValue(
      of([publicacion1, publicacion2])
    );

    categorias.listar.and.returnValue(
      of([categoria1, categoria2])
    );

    usuarios.listar.and.returnValue(of([usuario]));

    await TestBed.configureTestingModule({
      imports: [Publicaciones],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: PublicacionService, useValue: publicaciones },
        { provide: CategoriaService, useValue: categorias },
        { provide: UsuarioService, useValue: usuarios },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: parametros.asObservable()
          }
        }
      ]
    }).compileComponents();
  });

  afterEach(() => {
    parametros.complete();
    history.replaceState(estadoAnterior, '');
  });

  function iniciar(): void {
    fixture = TestBed.createComponent(Publicaciones);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('debe cargar publicaciones, categorias y usuarios', () => {
    iniciar();

    expect(component).toBeTruthy();
    expect(component.publicaciones)
      .toEqual([publicacion1, publicacion2]);

    expect(component.publicacionesFiltradas)
      .toEqual([publicacion1, publicacion2]);

    expect(component.categorias).toEqual([categoria1, categoria2]);
    expect(component.usuarios.get(1)).toBe('guitarrista');
    expect(component.categoriaSeleccionada).toBe(0);
    expect(component.mensajeError).toBe('');
  });

  it('debe informar un error al cargar categorias', () => {
    categorias.listar.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    iniciar();

    expect(component.mensajeError)
      .toBe('No fue posible cargar las categorías.');
  });

  it('debe informar un error al cargar publicaciones', () => {
    publicaciones.listar.and.returnValue(
      throwError(() => new Error('Error de publicaciones'))
    );

    iniciar();

    expect(component.mensajeError).toBe('Error de publicaciones');
    expect(component.publicacionesFiltradas).toEqual([]);
  });

  it('debe filtrar por la primera categoria', () => {
    iniciar();

    component.filtrarPorCategoria(1);

    expect(component.categoriaSeleccionada).toBe(1);
    expect(component.publicacionesFiltradas).toEqual([publicacion1]);
  });

  it('debe filtrar por la segunda categoria', () => {
    iniciar();

    component.filtrarPorCategoria(2);

    expect(component.publicacionesFiltradas).toEqual([publicacion2]);
  });

  it('debe restaurar todas las publicaciones', () => {
    iniciar();

    component.filtrarPorCategoria(1);
    component.filtrarPorCategoria(0);

    expect(component.categoriaSeleccionada).toBe(0);
    expect(component.publicacionesFiltradas)
      .toEqual([publicacion1, publicacion2]);
  });

  it('debe devolver una lista vacia sin coincidencias', () => {
    iniciar();

    component.filtrarPorCategoria(99);

    expect(component.publicacionesFiltradas).toEqual([]);
  });

  it('debe aplicar una categoria desde la URL', () => {
    parametros.next(convertToParamMap({ categoria: '2' }));

    iniciar();

    expect(component.categoriaSeleccionada).toBe(2);
    expect(component.publicacionesFiltradas).toEqual([publicacion2]);
  });

  it('debe reaccionar a cambios del parametro de categoria', () => {
    iniciar();

    parametros.next(convertToParamMap({ categoria: '1' }));

    expect(component.publicacionesFiltradas).toEqual([publicacion1]);

    parametros.next(convertToParamMap({ categoria: '2' }));

    expect(component.publicacionesFiltradas).toEqual([publicacion2]);
  });

  for (const valor of ['abc', '-1', '0', '1.5']) {
    it(`debe ignorar el parametro invalido ${valor}`, () => {
      parametros.next(convertToParamMap({ categoria: valor }));

      iniciar();

      expect(component.categoriaSeleccionada).toBe(0);
      expect(component.publicacionesFiltradas)
        .toEqual([publicacion1, publicacion2]);
    });
  }

  it('debe mostrar y consumir el mensaje de exito', () => {
    history.replaceState({
      mensajeExito: 'Publicacion creada',
      otroDato: 123
    }, '');

    iniciar();

    expect(component.mensajeExito).toBe('Publicacion creada');
    expect(history.state.mensajeExito).toBeUndefined();
    expect(history.state.otroDato).toBe(123);
  });

  it('debe iniciar sin mensaje de exito', () => {
    iniciar();

    expect(component.mensajeExito).toBe('');
  });

  it('debe mantener el filtro al recargar publicaciones', () => {
    iniciar();

    component.filtrarPorCategoria(2);

    publicaciones.listar.and.returnValue(of([publicacion1]));

    component.cargarPublicaciones();

    expect(component.publicaciones).toEqual([publicacion1]);
    expect(component.categoriaSeleccionada).toBe(2);
    expect(component.publicacionesFiltradas).toEqual([]);
  });

  it('debe manejar una lista de publicaciones vacia', () => {
    publicaciones.listar.and.returnValue(of([]));

    iniciar();

    expect(component.publicaciones).toEqual([]);
    expect(component.publicacionesFiltradas).toEqual([]);
  });

  afterEach(() => {
    if (fixture) {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
    }
  });

  // Interaccion DOM TIC 17

  it('debe mostrar una publicacion baneada y un autor desconocido', () => {
    iniciar();

    const original = component.publicacionesFiltradas[0];

    component.publicacionesFiltradas = [
      {
        ...original,
        usuarioId: 999999,
        baneado: true
      }
    ];

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const tarjeta = elemento.querySelector('article')!;

    expect(tarjeta.textContent)
      .toContain('Usuario desconocido');

    expect(tarjeta.textContent)
      .toContain('Esta publicaci\u00f3n ha sido baneada');

    expect(tarjeta.querySelector('.publicacion-contenido'))
      .toBeNull();
  });

  it('debe filtrar publicaciones desde el selector de categorias', () => {
    iniciar();

    const filtrar = spyOn(component, 'filtrarPorCategoria')
      .and.callThrough();

    const elemento = fixture.nativeElement as HTMLElement;
    const selector = elemento.querySelector<HTMLSelectElement>(
      '#categoria'
    )!;

    selector.value = '1';
    selector.dispatchEvent(new Event('change', {
      bubbles: true
    }));

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect(filtrar).toHaveBeenCalledWith(1);

    expect(component.publicacionesFiltradas.length)
      .toBeGreaterThan(0);

    expect(component.publicacionesFiltradas.every(
      item => item.categoria.id === 1
    )).toBeTrue();
  });

});