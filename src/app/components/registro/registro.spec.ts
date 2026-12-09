import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Registro } from './registro';
import { AuthService } from '../../services/auth';
import { UsuarioService } from '../../services/usuario';
import { Usuario } from '../../models/usuario';

describe('Registro', () => {
  let component: Registro;
  let fixture: ComponentFixture<Registro>;
  let auth: jasmine.SpyObj<AuthService>;
  let usuarios: jasmine.SpyObj<UsuarioService>;

  const usuario: Usuario = {
    id: 1,
    nombre: 'Usuario de prueba',
    nickname: 'guitarrista',
    correo: 'usuario@sonora.cl',
    rol: 'USUARIO'
  };

  const datosValidos = {
    nombre: usuario.nombre,
    nickname: usuario.nickname,
    correo: usuario.correo,
    password: 'Clave123!',
    repetirPassword: 'Clave123!'
  };

  beforeEach(async () => {
    auth = jasmine.createSpyObj<AuthService>(
      'AuthService', ['registrar']
    );

    usuarios = jasmine.createSpyObj<UsuarioService>(
      'UsuarioService', ['nicknameDisponible']
    );

    usuarios.nicknameDisponible.and.returnValue(of(true));
    auth.registrar.and.returnValue(of(usuario));

    await TestBed.configureTestingModule({
      imports: [Registro],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: UsuarioService, useValue: usuarios }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Registro);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
    expect(component.enviado).toBeFalse();
    expect(component.registroExitoso).toBeFalse();
    expect(component.mensajeError).toBe('');
  });

  it('debe rechazar un formulario vacio', () => {
    component.registrar();

    expect(component.enviado).toBeTrue();
    expect(component.registroExitoso).toBeFalse();
    expect(component.mensajeError)
      .toBe('Revisa los campos del formulario.');

    expect(component.registroForm.controls.nombre.touched).toBeTrue();
    expect(usuarios.nicknameDisponible).not.toHaveBeenCalled();
    expect(auth.registrar).not.toHaveBeenCalled();
  });

  it('debe validar la longitud minima del nombre', () => {
    component.registroForm.controls.nombre.setValue('AB');

    expect(component.registroForm.controls.nombre.hasError('minlength'))
      .toBeTrue();
  });

  it('debe validar la longitud minima del nickname', () => {
    component.registroForm.controls.nickname.setValue('AB');

    expect(component.registroForm.controls.nickname.hasError('minlength'))
      .toBeTrue();
  });

  it('debe validar el formato del correo', () => {
    component.registroForm.controls.correo.setValue('correo-invalido');

    expect(component.registroForm.controls.correo.hasError('email'))
      .toBeTrue();
  });

  it('debe exigir una password', () => {
    component.registroForm.controls.password.setValue('');

    expect(component.registroForm.controls.password.hasError('required'))
      .toBeTrue();
  });

  it('debe validar la longitud minima de password', () => {
    component.registroForm.controls.password.setValue('Ab1!');

    expect(component.registroForm.controls.password.hasError('minlength'))
      .toBeTrue();
  });

  it('debe validar la longitud maxima de password', () => {
    component.registroForm.controls.password
      .setValue('ClaveDemasiadoLarga123!');

    expect(component.registroForm.controls.password.hasError('maxlength'))
      .toBeTrue();
  });

  it('debe exigir una letra mayuscula', () => {
    component.registroForm.controls.password.setValue('clave123!');

    expect(component.registroForm.controls.password.hasError('passwordSegura'))
      .toBeTrue();
  });

  it('debe exigir un numero', () => {
    component.registroForm.controls.password.setValue('Claveabc!');

    expect(component.registroForm.controls.password.hasError('passwordSegura'))
      .toBeTrue();
  });

  it('debe exigir un caracter especial', () => {
    component.registroForm.controls.password.setValue('Clave123');

    expect(component.registroForm.controls.password.hasError('passwordSegura'))
      .toBeTrue();
  });

  it('debe aceptar una password segura', () => {
    component.registroForm.controls.password.setValue('Clave123!');

    expect(component.registroForm.controls.password.valid).toBeTrue();
  });

  it('debe rechazar passwords diferentes', () => {
    component.registroForm.setValue({
      ...datosValidos,
      repetirPassword: 'Distinta123!'
    });

    expect(component.registroForm.hasError('passwordsDistintas'))
      .toBeTrue();

    component.registrar();

    expect(auth.registrar).not.toHaveBeenCalled();
  });

  it('debe reconocer un formulario completamente valido', () => {
    component.registroForm.setValue(datosValidos);

    expect(component.registroForm.valid).toBeTrue();
    expect(component.registroForm.hasError('passwordsDistintas'))
      .toBeFalse();
  });

  it('no debe marcar un campo invalido sin interaccion', () => {
    expect(component.campoInvalido('nombre')).toBeFalse();
  });

  it('debe marcar un campo invalido al tocarlo', () => {
    component.registroForm.controls.nombre.markAsTouched();

    expect(component.campoInvalido('nombre')).toBeTrue();
  });

  it('debe marcar un campo invalido al modificarlo', () => {
    component.registroForm.controls.nombre.setValue('A');
    component.registroForm.controls.nombre.markAsDirty();

    expect(component.campoInvalido('nombre')).toBeTrue();
  });

  it('debe marcar un campo invalido al enviar el formulario', () => {
    component.enviado = true;

    expect(component.campoInvalido('nombre')).toBeTrue();
  });

  it('debe reconocer un campo valido', () => {
    component.registroForm.controls.nombre.setValue('Fernando');
    component.registroForm.controls.nombre.markAsTouched();

    expect(component.campoInvalido('nombre')).toBeFalse();
  });

  it('debe manejar un campo inexistente', () => {
    expect(component.campoInvalido('inexistente')).toBeFalse();
  });

  it('debe registrar un usuario y reiniciar el formulario', () => {
    component.registroForm.setValue(datosValidos);

    component.registrar();

    expect(usuarios.nicknameDisponible)
      .toHaveBeenCalledOnceWith(usuario.nickname);

    expect(auth.registrar).toHaveBeenCalledOnceWith({
      nombre: usuario.nombre,
      nickname: usuario.nickname,
      correo: usuario.correo,
      password: 'Clave123!',
      rol: 'USUARIO'
    });

    expect(component.registroExitoso).toBeTrue();
    expect(component.enviado).toBeFalse();
    expect(component.mensajeError).toBe('');
    expect(component.registroForm.controls.nombre.value).toBeNull();
    expect(component.registroForm.pristine).toBeTrue();
  });

  it('debe rechazar un nickname ocupado', () => {
    component.registroForm.setValue(datosValidos);
    usuarios.nicknameDisponible.and.returnValue(of(false));

    component.registrar();

    expect(component.mensajeError)
      .toBe('El nickname ya está en uso. Elige otro.');

    expect(component.registroExitoso).toBeFalse();
    expect(auth.registrar).not.toHaveBeenCalled();
  });

  it('debe informar un correo duplicado', () => {
    component.registroForm.setValue(datosValidos);

    auth.registrar.and.returnValue(
      throwError(() => ({ status: 409 }))
    );

    component.registrar();

    expect(component.mensajeError)
      .toBe('El correo ya está registrado.');

    expect(component.registroExitoso).toBeFalse();
  });

  it('debe informar un error general de registro', () => {
    component.registroForm.setValue(datosValidos);

    auth.registrar.and.returnValue(
      throwError(() => ({ status: 500 }))
    );

    component.registrar();

    expect(component.mensajeError)
      .toBe('No fue posible registrar el usuario.');

    expect(component.registroExitoso).toBeFalse();
  });

  it('debe manejar errores al consultar el nickname', () => {
    component.registroForm.setValue(datosValidos);

    usuarios.nicknameDisponible.and.returnValue(
      throwError(() => ({ status: 500 }))
    );

    component.registrar();

    expect(component.mensajeError)
      .toBe('No fue posible registrar el usuario.');

    expect(auth.registrar).not.toHaveBeenCalled();
  });

  // Interaccion DOM TIC 16

  it('debe renderizar las validaciones de los campos obligatorios', () => {
    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelector('form')!.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const mensajes = elemento.textContent ?? '';

    expect(mensajes)
      .toContain('El nombre debe tener al menos 3 caracteres.');

    expect(mensajes)
      .toContain('El nickname debe tener al menos 3 caracteres.');

    expect(mensajes)
      .toContain('Ingresa un correo electr\u00f3nico v\u00e1lido.');

    expect(mensajes)
      .toContain('La contrase\u00f1a debe tener entre 6 y 18 caracteres');

    expect(mensajes)
      .toContain('Debes confirmar tu contrase\u00f1a.');

    expect(elemento.querySelector<HTMLButtonElement>(
      'button[type="submit"]'
    )!.disabled).toBeTrue();
  });

  it('debe mostrar el mensaje de passwords diferentes', () => {
    component.registroForm.patchValue({
      nombre: 'Usuario de prueba',
      nickname: 'guitarrista',
      correo: 'usuario@sonora.cl',
      password: 'Clave123!',
      repetirPassword: 'Otra123!'
    });

    component.registroForm.get('repetirPassword')!.markAsTouched();

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent)
      .toContain('Las contrase\u00f1as no coinciden.');
  });

  it('debe renderizar el mensaje de error de registro', () => {
    component.mensajeError = 'No fue posible registrar al usuario';

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent)
      .toContain('No fue posible registrar al usuario');
  });

  it('debe renderizar la confirmacion de registro exitoso', () => {
    component.registroExitoso = true;

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent)
      .toContain('Cuenta creada correctamente');
  });

});