import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Login } from './login';
import { AuthService } from '../../services/auth';
import { Usuario } from '../../models/usuario';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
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
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['login']);

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
    expect(component.datos.correo).toBe('');
    expect(component.datos.password).toBe('');
    expect(component.error).toBe('');
  });

  it('debe iniciar sesion y navegar a publicaciones', () => {
    component.datos = {
      correo: usuario.correo,
      password: 'Clave123!'
    };

    auth.login.and.returnValue(of(usuario));

    component.iniciarSesion();

    expect(auth.login).toHaveBeenCalledOnceWith(component.datos);
    expect(router.navigate).toHaveBeenCalledOnceWith(['/publicaciones']);
    expect(component.error).toBe('');
  });

  it('debe informar credenciales incorrectas', () => {
    auth.login.and.returnValue(
      throwError(() => ({ status: 401 }))
    );

    component.iniciarSesion();

    expect(component.error).toBe('Correo o contraseña incorrectos.');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('debe informar errores generales de autenticacion', () => {
    auth.login.and.returnValue(
      throwError(() => ({ status: 500 }))
    );

    component.iniciarSesion();

    expect(component.error)
      .toBe('No fue posible iniciar sesión. Inténtalo nuevamente.');

    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('debe limpiar el error anterior al reintentar', () => {
    component.error = 'Error anterior';
    auth.login.and.returnValue(of(usuario));

    component.iniciarSesion();

    expect(component.error).toBe('');
    expect(router.navigate).toHaveBeenCalled();
  });

  // Interaccion DOM TIC 16

  it('debe mostrar la validacion del correo desde la interfaz', async () => {
    await fixture.whenStable();

    const elemento = fixture.nativeElement as HTMLElement;
    const correo = elemento.querySelector<HTMLInputElement>('#correo')!;

    correo.value = 'correo-invalido';
    correo.dispatchEvent(new Event('input', { bubbles: true }));
    correo.dispatchEvent(new Event('blur'));

    await fixture.whenStable();

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect(elemento.textContent)
      .toContain('Ingresa un correo electr\u00f3nico v\u00e1lido.');

    expect(elemento.querySelector<HTMLButtonElement>(
      'button[type="submit"]'
    )!.disabled).toBeTrue();
  });

  it('debe actualizar las credenciales y ejecutar el envio del formulario', async () => {
    await fixture.whenStable();

    const elemento = fixture.nativeElement as HTMLElement;
    const correo = elemento.querySelector<HTMLInputElement>('#correo')!;
    const password = elemento.querySelector<HTMLInputElement>('#password')!;

    correo.value = 'usuario@sonora.cl';
    correo.dispatchEvent(new Event('input', { bubbles: true }));

    password.value = 'Clave123!';
    password.dispatchEvent(new Event('input', { bubbles: true }));

    await fixture.whenStable();

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect(component.datos.correo).toBe('usuario@sonora.cl');
    expect(component.datos.password).toBe('Clave123!');

    expect(elemento.querySelector<HTMLButtonElement>(
      'button[type="submit"]'
    )!.disabled).toBeFalse();

    const enviar = spyOn(component, 'iniciarSesion');

    elemento.querySelector('form')!.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it('debe renderizar el mensaje de error de autenticacion', async () => {
    await fixture.whenStable();

    component.error = 'Credenciales incorrectas';

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent)
      .toContain('Credenciales incorrectas');
  });

});