import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class ProcesoService {
  constructor(private http: HttpClient) {}

  obtenerProcesos() {
    return this.http.get<any>(
      `${environment.apiBaseUrl}/proceso/listarProcesos`
    );
  }

  crearProceso(proceso: { nombre: string }) {
    return this.http.post<any>(
      `${environment.apiBaseUrl}/proceso/crearProceso`,
      proceso
    );
  }

  editarProceso(id: string, proceso: { nombre: string }) {
    return this.http.put<any>(
      `${environment.apiBaseUrl}/proceso/editarProceso/${id}`,
      proceso
    );
  }

  eliminarProceso(id: string) {
    return this.http.delete<any>(
      `${environment.apiBaseUrl}/proceso/eliminarProceso/${id}`
    );
  }
}
