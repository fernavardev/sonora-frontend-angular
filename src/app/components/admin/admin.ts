import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { Sidebar } from '../sidebar/sidebar';
import { Usuario } from '../../models/usuario';
import { UsuarioService } from '../../services/usuario';
import { PublicacionService } from '../../services/publicacion';
import { AdminService } from '../../services/admin';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-admin',
  imports: [Sidebar, RouterLink],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class Admin implements OnInit {

  private usuarioService = inject(UsuarioService);
  private publicacionService = inject(PublicacionService);
  private adminService = inject(AdminService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  usuarios: Usuario[] = [];
  totalPublicaciones = 0;
  totalBaneadas = 0;

  cargando = true;
  procesando = false;
  mensajeError = '';
  mensajeExito = '';

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando = true;

    forkJoin({
      usuarios: this.usuarioService.listar(),
      publicaciones: this.publicacionService.listar()
    }).subscribe({
      next: ({ usuarios, publicaciones }) => {
        this.usuarios = usuarios;
        this.totalPublicaciones = publicaciones.length;
        this.totalBaneadas = publicaciones.filter(p => p.baneado).length;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.mensajeError = 'No fue posible cargar los datos administrativos.';
        this.cargando = false;
        this.cdr.markForCheck();
      }
    });
  }

  esUsuarioActual(usuario: Usuario): boolean {
    return usuario.id === this.authService.obtenerUsuarioActual()?.id;
  }

  convertirModerador(usuario: Usuario): void {
    if (this.procesando || usuario.rol === 'ADMIN') return;

    if (!confirm(`Convertir a ${usuario.nickname} en moderador?`)) return;

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.adminService.convertirModerador(usuario.id).subscribe({
      next: () => {
        this.mensajeExito = 'Usuario convertido a moderador correctamente.';
        this.procesando = false;
        this.cargarDatos();
      },
      error: () => {
        this.mensajeError = 'No fue posible convertir al usuario.';
        this.procesando = false;
        this.cdr.markForCheck();
      }
    });
  }

  eliminarUsuario(usuario: Usuario): void {
    if (this.procesando || this.esUsuarioActual(usuario)) return;

    if (!confirm(
      `Eliminar permanentemente a ${usuario.nickname}? Sus publicaciones y comentarios se conservarán.`
    )) return;

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.adminService.eliminarUsuario(usuario.id).subscribe({
      next: () => {
        this.mensajeExito = 'Usuario eliminado correctamente.';
        this.procesando = false;
        this.cargarDatos();
      },
      error: () => {
        this.mensajeError = 'No fue posible eliminar al usuario.';
        this.procesando = false;
        this.cdr.markForCheck();
      }
    });
  }
}
