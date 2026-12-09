import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Categorias } from './categorias';
import { CategoriaService } from '../../services/categoria';
import { Categoria } from '../../models/categoria';

describe('Categorias', () => {
  let component: Categorias;
  let fixture: ComponentFixture<Categorias>;
  let categorias: jasmine.SpyObj<CategoriaService>;

  const listado: Categoria[] = [
    {
      id: 1,
      nombre: 'Guitarras',
      descripcion: 'Instrumentos de cuerda'
    },
    {
      id: 2,
      nombre: 'Produccion musical',
      descripcion: 'Grabacion y mezcla'
    }
  ];

  beforeEach(async () => {
    categorias = jasmine.createSpyObj<CategoriaService>(
      'CategoriaService', ['listar']
    );

    categorias.listar.and.returnValue(of(listado));

    await TestBed.configureTestingModule({
      imports: [Categorias],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: CategoriaService, useValue: categorias }
      ]
    }).compileComponents();
  });

  function iniciar(): void {
    fixture = TestBed.createComponent(Categorias);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('debe cargar las categorias disponibles', () => {
    iniciar();

    expect(component).toBeTruthy();
    expect(component.categorias).toEqual(listado);
    expect(categorias.listar).toHaveBeenCalledTimes(1);
  });

  it('debe manejar un listado vacio', () => {
    categorias.listar.and.returnValue(of([]));

    iniciar();

    expect(component.categorias).toEqual([]);
  });

  it('debe manejar un error de carga', () => {
    const error = new Error('Error HTTP');
    spyOn(console, 'error');

    categorias.listar.and.returnValue(throwError(() => error));

    iniciar();

    expect(component.categorias).toEqual([]);

    expect(console.error).toHaveBeenCalledOnceWith(
      'No fue posible cargar las categor\u00edas.',
      error
    );
  });

  afterEach(() => {
    if (fixture) {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
    }
  });
});