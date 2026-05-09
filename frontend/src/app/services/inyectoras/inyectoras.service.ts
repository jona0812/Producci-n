import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Observable } from 'rxjs';

export interface InyectoraData {
  fecha: string;
  hora: string;
  csalmtqinyeccion?: number;
  csalmretorno?: number;
  cenfriadordeplacas?: number;
  cinicialsinmarinar?: number;
  pesoinicial?: number;
  ctemperaturademarinado?: number;
  pesofinal?: number;
  avance?: number;
  presion?: number;
  porcentajeinyeccion?: number;
  ctanquepulmon?: number;
  tipo?: string;
  equipo?: string;
  observaciones?: string;
  encargado: string;
}

@Injectable({
  providedIn: 'root'
})
export class InyectorasService {

  private baseUrl = `${environment.apiBaseUrl}/inyectoras`;

  constructor(private http :HttpClient) { }

  consultarInyectoras (){
    return this.http.get<any>(`${environment.apiBaseUrl}/inyectoras/consultar_informacion`);
  }

  crearInyectora(data: InyectoraData): Observable<any> {
    return this.http.post<any>(`${environment.apiBaseUrl}/inyectoras/crear`, data);
  }
  // Servicio para obtener el reporte por máquinas
  getReportePorMaquinas(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/reporte_por_maquinas?limit`);
  }

}
