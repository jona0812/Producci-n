import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Observable } from 'rxjs';

export interface RegistroRetencionDespresado {
  encargado: string;
  maquina_id: string;
  granja: string;
  granja_id: string;
  retencion?: number;
  plaquetero?: number;
  tanque?: number;
  pulmon?: number;
  avance?: number;
  presion?: number;
  velocidad_linea_hz?: number;
  ganchos_por_minuto?: number;
  minutos_por_vuelta?: number;
  salmuera_de: string;
  temperatura_salmuera_recilculada?: number;
}

export interface MuestraRetencionDespresado {
  _id: string;
  muestra: string;
  producto: string;
  temperatura_producto_antes_inyeccion: string;
  peso_producto_sin_marinar: string;
  peso_producto_marinado: string;
  temperatura_producto_marinado: string;
  peso_producto_salida_trolley: string;
  temperatura_producto_salida_trolley: string;
  peso_producto_congelado: string;
}

@Injectable({
  providedIn: 'root',
})
export class RetencionDespresadoService {
  private baseUrl = `${environment.apiBaseUrl}/retencion-despresado`;

  constructor(private http: HttpClient) {}

  registrar(payload: RegistroRetencionDespresado): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/registrar`, payload);
  }

  registrarMuestra(payload: MuestraRetencionDespresado): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/registrar-muestra`, payload);
  }

  consultarInformacionPorMes(fechaDesde?: string, fechaHasta?: string): Observable<any> {
    let url = `${this.baseUrl}/consultar-informacion-por-mes`;
    if (fechaDesde && fechaHasta) {
      url += `?fechaDesde=${fechaDesde}&fechaHasta=${fechaHasta}`;
    }
    return this.http.get<any>(url);
  }

  consultarSalmueras(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/consultar-salmueras`);
  }

  validarRetencionDia(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/validar-retencion-dia`);
  }

  consultarPorId(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/consultar/${id}`);
  }
}
