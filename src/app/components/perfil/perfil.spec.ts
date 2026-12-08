import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Perfil } from './perfil';
import { AuthService } from '../../services/auth';
import { UsuarioService } from '../../services/usuario';
import { Usuario } from '../../models/usuario';

describe('Perfil', () => {
  let component: Perfil;
  let fixture: ComponentFixture<Perfil>;
  let auth: jasmine.SpyObj<AuthService>;
  let usuarios: jasmine.SpyObj<UsuarioService>;

  const usuario: Usuario = {
    id: 1,
    nombre: 'Usuario de prueba',
    nickname: 'guitarrista',
    correo: 'usuario@sonora.cl',
    rol: 'USUARIO'
  };

  const actualizado: Usuario = {
    ...usuario,
    nombre: 'Nuevo nombre',
    nickname: 'musico',
    correo: 'nuevo@sonora.cl'
  };

  beforeEach(async () => {
    auth = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['obtenerUsuarioActual', 'actualizarSesion', 'cambiarPassword']
    );

    usuarios = jasmine.createSpyObj<UsuarioService>(
      'UsuarioService',
      ['nicknameDisponible', 'actualizar']
    );

    auth.obtenerUsuarioActual.and.returnValue(usuario);
    auth.cambiarPassword.and.returnValue(of(true));
    usuarios.nicknameDisponible.and.returnValue(of(true));
    usuarios.actualizar.and.returnValue(of(actualizado));

    await TestBed.configureTestingModule({
      imports: [Perfil],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: UsuarioService, useValue: usuarios }
      ]
    }).compileComponents();
  });

  function iniciar(): void {
    fixture = TestBed.createComponent(Perfil);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function completarPerfil(): void {
    component.perfilForm.setValue({
      nombre: actualizado.nombre,
      nickname: actualizado.nickname,
      correo: actualizado.correo
    });
  }

  function completarPassword(): void {
    component.passwordForm.setValue({
      passwordActual: 'Clave123!',
      nuevaPassword: 'Nueva123!',
      repetirPassword: 'Nueva123!'
    });
  }

  it('debe inicializar el perfil con los datos de la sesion', () => {
    iniciar();

    expect(component.usuario).toEqual(usuario);
    expect(component.perfilForm.getRawValue()).toEqual({
      nombre: usuario.nombre,
      nickname: usuario.nickname,
      correo: usuario.correo
    });
  });

  it('debe inicializar campos vacios sin sesion', () => {
    auth.obtenerUsuarioActual.and.returnValue(null);

    iniciar();

    expect(component.usuario).toBeNull();
    expect(component.perfilForm.getRawValue()).toEqual({
      nombre: '',
      nickname: '',
      correo: ''
    });
  });

  it('debe impedir actualizar el perfil sin sesion', () => {
    auth.obtenerUsuarioActual.and.returnValue(null);

    iniciar();
    completarPerfil();
    component.guardarCambios();

    expect(usuarios.nicknameDisponible).not.toHaveBeenCalled();
    expect(usuarios.actualizar).not.toHaveBeenCalled();
  });

  it('debe impedir guardar un formulario invalido', () => {
    iniciar();

    component.perfilForm.controls.nombre.setValue('');
    component.guardarCambios();

    expect(component.perfilForm.invalid).toBeTrue();
    expect(component.perfilForm.controls.nombre.touched).toBeTrue();
    expect(usuarios.actualizar).not.toHaveBeenCalled();
  });

  it('debe identificar los campos invalidos tocados', () => {
    iniciar();

    const control = component.perfilForm.controls.nombre;
    control.setValue('A');

    expect(component.campoInvalido('nombre')).toBeFalse();

    control.markAsTouched();

    expect(component.campoInvalido('nombre')).toBeTrue();
    expect(component.campoInvalido('inexistente')).toBeFalse();

    control.setValue('Nombre valido');

    expect(component.campoInvalido('nombre')).toBeFalse();
  });

  it('debe actualizar el perfil y la sesion', () => {
    iniciar();
    completarPerfil();

    component.mensajeError = 'Error anterior';
    component.guardarCambios();

    expect(usuarios.nicknameDisponible)
      .toHaveBeenCalledOnceWith(actualizado.nickname, usuario.id);

    expect(usuarios.actualizar).toHaveBeenCalledOnceWith(
      usuario.id,
      {
        nombre: actualizado.nombre,
        nickname: actualizado.nickname,
        correo: actualizado.correo
      }
    );

    expect(auth.actualizarSesion)
      .toHaveBeenCalledOnceWith(actualizado);

    expect(component.usuario).toEqual(actualizado);
    expect(component.mensajeExito)
      .toBe('Perfil actualizado correctamente.');
    expect(component.mensajeError).toBe('');
  });

  it('debe rechazar un nickname ocupado', () => {
    iniciar();
    completarPerfil();

    usuarios.nicknameDisponible.and.returnValue(of(false));

    component.guardarCambios();

    expect(component.mensajeError)
      .toBe('El nickname ya está en uso. Elige otro.');

    expect(usuarios.actualizar).not.toHaveBeenCalled();
    expect(auth.actualizarSesion).not.toHaveBeenCalled();
  });

  it('debe mostrar un mensaje de error del backend', () => {
    iniciar();
    completarPerfil();

    usuarios.actualizar.and.returnValue(
      throwError(() => ({
        error: { message: 'Correo duplicado' }
      }))
    );

    component.guardarCambios();

    expect(component.mensajeError).toBe('Correo duplicado');
    expect(auth.actualizarSesion).not.toHaveBeenCalled();
  });

  it('debe mostrar un error general de actualizacion', () => {
    iniciar();
    completarPerfil();

    usuarios.actualizar.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    component.guardarCambios();

    expect(component.mensajeError)
      .toBe('No fue posible actualizar el perfil.');
  });

  it('debe manejar un error al consultar el nickname', () => {
    iniciar();
    completarPerfil();

    usuarios.nicknameDisponible.and.returnValue(
      throwError(() => new Error('Error HTTP'))
    );

    component.guardarCambios();

    expect(component.mensajeError)
      .toBe('No fue posible actualizar el perfil.');

    expect(usuarios.actualizar).not.toHaveBeenCalled();
  });

  it('debe validar la longitud del nombre y nickname', () => {
    iniciar();

    component.perfilForm.controls.nombre.setValue('AB');
    component.perfilForm.controls.nickname.setValue('AB');

    expect(component.perfilForm.controls.nombre.hasError('minlength'))
      .toBeTrue();

    expect(component.perfilForm.controls.nickname.hasError('minlength'))
      .toBeTrue();
  });

  it('debe validar el formato del correo', () => {
    iniciar();

    component.perfilForm.controls.correo.setValue('correo-invalido');

    expect(component.perfilForm.controls.correo.hasError('email'))
      .toBeTrue();
  });

  it('debe impedir cambiar una password con formulario vacio', () => {
    iniciar();

    component.cambiarPassword();

    expect(component.passwordForm.invalid).toBeTrue();
    expect(component.passwordForm.controls.passwordActual.touched)
      .toBeTrue();

    expect(auth.cambiarPassword).not.toHaveBeenCalled();
  });

  it('debe validar la longitud minima de password', () => {
    iniciar();

    component.passwordForm.controls.nuevaPassword.setValue('A1!');

    expect(component.passwordForm.controls.nuevaPassword
      .hasError('minlength')).toBeTrue();
  });

  it('debe validar la longitud maxima de password', () => {
    iniciar();

    component.passwordForm.controls.nuevaPassword
      .setValue('ClaveDemasiadoLarga123!');

    expect(component.passwordForm.controls.nuevaPassword
      .hasError('maxlength')).toBeTrue();
  });

  for (const password of ['clave123!', 'Claveabc!', 'Clave123']) {
    it(`debe rechazar la password insegura ${password}`, () => {
      iniciar();

      component.passwordForm.controls.nuevaPassword.setValue(password);

      expect(component.passwordForm.controls.nuevaPassword
        .hasError('passwordSegura')).toBeTrue();
    });
  }

  it('debe rechazar passwords diferentes', () => {
    iniciar();
    completarPassword();

    component.passwordForm.controls.repetirPassword
      .setValue('Distinta123!');

    expect(component.passwordForm.hasError('passwordsDistintas'))
      .toBeTrue();

    component.cambiarPassword();

    expect(auth.cambiarPassword).not.toHaveBeenCalled();
  });

  it('debe identificar campos de password invalidos tocados', () => {
    iniciar();

    expect(component.campoPasswordInvalido('nuevaPassword'))
      .toBeFalse();

    component.passwordForm.controls.nuevaPassword.markAsTouched();

    expect(component.campoPasswordInvalido('nuevaPassword'))
      .toBeTrue();

    expect(component.campoPasswordInvalido('inexistente'))
      .toBeFalse();
  });

  it('debe identificar campos de password invalidos modificados', () => {
    iniciar();

    const control = component.passwordForm.controls.nuevaPassword;

    control.setValue('A');
    control.markAsDirty();

    expect(component.campoPasswordInvalido('nuevaPassword'))
      .toBeTrue();

    control.setValue('Nueva123!');

    expect(component.campoPasswordInvalido('nuevaPassword'))
      .toBeFalse();
  });

  it('debe cambiar la password y reiniciar el formulario', () => {
    iniciar();
    completarPassword();

    component.mensajeErrorPassword = 'Error anterior';
    component.cambiarPassword();

    expect(auth.cambiarPassword)
      .toHaveBeenCalledOnceWith('Clave123!', 'Nueva123!');

    expect(component.mensajeExitoPassword)
      .toBe('Contraseña actualizada correctamente.');

    expect(component.mensajeErrorPassword).toBe('');
    expect(component.passwordForm.controls.nuevaPassword.value)
      .toBeNull();
  });

  const erroresPassword = [
    {
      error: { status: 401 },
      mensaje: 'La contraseña actual es incorrecta.'
    },
    {
      error: new Error(
        'La nueva contraseña debe ser diferente a la actual.'
      ),
      mensaje: 'La nueva contraseña debe ser diferente a la actual.'
    },
    {
      error: new Error(
        'La nueva contraseña no cumple los requisitos de seguridad.'
      ),
      mensaje: 'La nueva contraseña no cumple los requisitos de seguridad.'
    },
    {
      error: new Error('Error HTTP'),
      mensaje: 'No fue posible actualizar la contraseña.'
    }
  ];

  for (const caso of erroresPassword) {
    it(`debe informar: ${caso.mensaje}`, () => {
      iniciar();
      completarPassword();

      auth.cambiarPassword.and.returnValue(
        throwError(() => caso.error)
      );

      component.cambiarPassword();

      expect(component.mensajeErrorPassword).toBe(caso.mensaje);
      expect(component.mensajeExitoPassword).toBe('');
    });
  }

  afterEach(() => {
    if (fixture) {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
    }
  });

  // Interaccion DOM TIC 17

  it('debe mostrar las validaciones de nickname y correo', () => {
    iniciar();

    component.perfilForm.patchValue({
      nickname: 'ab',
      correo: 'correo-invalido'
    });

    component.perfilForm.markAllAsTouched();

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.textContent)
      .toContain('El nickname debe tener al menos 3 caracteres.');

    expect(elemento.textContent)
      .toContain('Ingresa un correo electr\u00f3nico v\u00e1lido.');
  });

  it('debe conectar el formulario de perfil con su accion', () => {
    iniciar();

    const guardar = spyOn(component, 'guardarCambios');
    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelectorAll('main form')[0]
      .dispatchEvent(new Event('submit', {
        bubbles: true,
        cancelable: true
      }));

    expect(guardar).toHaveBeenCalledTimes(1);
  });

  it('debe conectar el formulario de password con su accion', () => {
    iniciar();

    const cambiar = spyOn(component, 'cambiarPassword');
    const elemento = fixture.nativeElement as HTMLElement;

    elemento.querySelectorAll('main form')[1]
      .dispatchEvent(new Event('submit', {
        bubbles: true,
        cancelable: true
      }));

    expect(cambiar).toHaveBeenCalledTimes(1);
  });

});