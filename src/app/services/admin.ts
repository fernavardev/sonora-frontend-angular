import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { AuthService } from './auth';

@Injectable({
  providedIn: 'root'
})
export class AdminService {

  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private readonly apiUrl = '/api/admin';

  private obtenerHeaders(): Record<string, string> {
    return {
      'X-Rol': this.authService.obtenerUsuarioActual()?.rol ?? ''
    };
  }

  banearPublicacion(id: number): Observable<void> {
    return this.http.put<void>(
      `${this.apiUrl}/publicaciones/${id}/banear`,
      null,
      { headers: this.obtenerHeaders() }
    );
  }

  desbanearPublicacion(id: number): Observable<void> {
    return this.http.put<void>(
      `${this.apiUrl}/publicaciones/${id}/desbanear`,
      null,
      { headers: this.obtenerHeaders() }
    );
  }

  eliminarComentario(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/comentarios/${id}`,
      { headers: this.obtenerHeaders() }
    );
  }

  convertirModerador(id: number): Observable<void> {
    return this.http.put<void>(
      `${this.apiUrl}/usuarios/${id}/moderador`,
      null,
      { headers: this.obtenerHeaders() }
    );
  }

  eliminarUsuario(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/usuarios/${id}`,
      { headers: this.obtenerHeaders() }
    );
  }
}
