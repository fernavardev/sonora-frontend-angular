import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Sidebar } from './sidebar';
import { AuthService } from '../../services/auth';
import { Usuario } from '../../models/usuario';

describe('Sidebar', () => {
  let component: Sidebar;
  let fixture: ComponentFixture<Sidebar>;
  let auth: jasmine.SpyObj<AuthService>;
  let router: Router;

  const usuario: Usuario = {
    id: 1,
    nombre: 'Usuario de prueba',
    nickname: 'guitarrista',
    correo: 'usuario@sonora.cl',
    rol: 'USUARIO'
  };

  beforeEach(async () => {
    auth = jasmine.createSpyObj<AuthService>(
      'AuthService', ['obtenerUsuarioActual', 'logout']
    );

    auth.obtenerUsuarioActual.and.returnValue(usuario);

    await TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);

    spyOn(router, 'navigate')
      .and.returnValue(Promise.resolve(true));

    fixture = TestBed.createComponent(Sidebar);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe reconocer a un usuario normal', () => {
    expect(component.esAdmin()).toBeFalse();
  });

  it('debe reconocer a un administrador', () => {
    auth.obtenerUsuarioActual.and.returnValue({
      ...usuario,
      rol: 'ADMIN'
    });

    expect(component.esAdmin()).toBeTrue();
  });

  it('debe manejar la ausencia de sesion', () => {
    auth.obtenerUsuarioActual.and.returnValue(null);

    expect(component.esAdmin()).toBeFalse();
  });

  it('debe cerrar la sesion y navegar al login', () => {
    component.cerrarSesion();

    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledOnceWith(['/login']);
  });

  // Interaccion DOM TIC 17

  it('debe conectar el boton cerrar sesion con su accion', () => {
    const cerrar = spyOn(component, 'cerrarSesion');
    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector<HTMLButtonElement>(
      'button.btn-outline-danger'
    )!.click();

    expect(cerrar).toHaveBeenCalledTimes(1);
  });

});