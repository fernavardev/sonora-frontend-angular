import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RecuperarPassword } from './recuperar-password';

describe('RecuperarPassword', () => {
  let component: RecuperarPassword;
  let fixture: ComponentFixture<RecuperarPassword>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecuperarPassword],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(RecuperarPassword);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crear el componente sin una solicitud enviada', () => {
    expect(component).toBeTruthy();
    expect(component.solicitudEnviada).toBeFalse();
  });

  it('debe rechazar un correo vacio', () => {
    component.correoForm.controls.correo.setValue('');

    component.solicitarRecuperacion();

    expect(component.correoForm.invalid).toBeTrue();
    expect(component.correoForm.controls.correo.hasError('required'))
      .toBeTrue();
    expect(component.correoForm.controls.correo.touched).toBeTrue();
    expect(component.solicitudEnviada).toBeFalse();
  });

  it('debe rechazar un correo con formato incorrecto', () => {
    component.correoForm.controls.correo.setValue('correo-invalido');

    component.solicitarRecuperacion();

    expect(component.correoForm.controls.correo.hasError('email'))
      .toBeTrue();
    expect(component.solicitudEnviada).toBeFalse();
  });

  it('debe aceptar una solicitud con correo valido', () => {
    component.correoForm.controls.correo.setValue('usuario@sonora.cl');

    component.solicitarRecuperacion();

    expect(component.correoForm.valid).toBeTrue();
    expect(component.solicitudEnviada).toBeTrue();
  });

  // Interaccion DOM TIC 16

  it('debe mostrar el error de correo en la interfaz', () => {
    const elemento = fixture.nativeElement as HTMLElement;
    const correo = elemento.querySelector<HTMLInputElement>('#correo')!;

    correo.value = 'correo-invalido';
    correo.dispatchEvent(new Event('input', { bubbles: true }));
    correo.dispatchEvent(new Event('blur'));

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect(elemento.textContent)
      .toContain('Ingresa un correo electr\u00f3nico v\u00e1lido.');

    expect(elemento.querySelector<HTMLButtonElement>(
      'button[type="submit"]'
    )!.disabled).toBeTrue();
  });

  it('debe mostrar la confirmacion despues del envio del formulario', () => {
    const elemento = fixture.nativeElement as HTMLElement;
    const correo = elemento.querySelector<HTMLInputElement>('#correo')!;

    correo.value = 'usuario@sonora.cl';
    correo.dispatchEvent(new Event('input', { bubbles: true }));

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect(elemento.querySelector<HTMLButtonElement>(
      'button[type="submit"]'
    )!.disabled).toBeFalse();

    elemento.querySelector('form')!.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect(component.solicitudEnviada).toBeTrue();

    expect(elemento.querySelector('[role="status"]')?.textContent)
      .toContain('Solicitud recibida');

    expect(elemento.querySelector('form')).toBeNull();
  });

});