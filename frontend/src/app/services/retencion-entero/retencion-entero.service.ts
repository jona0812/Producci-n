import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RegistroRetencionEntero {
  encargado: string;
  maquina_id: string;
  granja: string;
  granja_id: number;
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

export interface MuestraRetencionEntero {
  _id: string;
  muestra: string;
  tem_salida_chiller: string;
  peso_inicial_salida_chiller: string;
  peso_despues_escurrido: string;
  peso_producto_marinado: string;
  temperatura_producto_marinado: string;
  peso_producto_congelado: string;
  peso_producto_salida_trolley: string;
  temperatura_producto_salida_trolley: string;
}

@Injectable({
  providedIn: 'root',
})
export class RetencionEnteroService {
  private baseUrl = `${environment.apiBaseUrl}/retencion-entero`;

  constructor(private http: HttpClient) {}

  registrar(payload: RegistroRetencionEntero): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/registrar`, payload);
  }

  registrarMuestra(payload: MuestraRetencionEntero): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/registrar-muestra`, payload);
  }

  validarPlanillaDia(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/validar-dia`);
  }

  getReporte(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/informacion-mes-corriente`);
  }

  getReporteXMes(year: number, month: number): Observable<any> {
    const fecha_inicio = `${year}-${String(month).padStart(2, '0')}-01`;
    const ultimoDia = new Date(year, month, 0).getDate();
    const fecha_fin = `${year}-${String(month).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`;
    return this.http.get<any>(`${this.baseUrl}/informacion-mes-corriente`, {
      params: {
        fecha_inicio,
        fecha_fin
      }
    });
  }
}
