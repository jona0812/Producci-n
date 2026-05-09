import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Observable } from 'rxjs';

export interface HidratacionData {
  granja: string;
  viaje: number | null;
  sexo: string;
  edad: number;
}

@Injectable({
  providedIn: 'root'
})
export class HidratacionService {

  private baseUrl = `${environment.apiBaseUrl}/hidratacion`;
  //registro del dia
  registrarDetalleHidratacion(payload: {
    idHidratacion: string;
    numero_entrada: number;
    numero_ficho: string;
    peso_inicial: string;
    encargado_entrada: string;
  }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/registrar_detalle_hidratacion`, payload);
  }

  finalizarDetalleHidratacion(payload: {
    idHidratacion: string;
    numero_entrada: number;
    peso_final: number;
    encargado_salida: string;
    peso_inicial: number;
    hora_entrada: string;
  }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/finalizar_detalle_hidratacion`, payload);
  }

  constructor(private http: HttpClient) { }

  consultarHidratacion(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/consultar_informacion`);
  }
  
  registrarFormatoHidratacion(payload: HidratacionData): Observable<any> {
    //agregar detalles para el registro del dia
    return this.http.post<any>(`${this.baseUrl}/registrar_hidratacion`, payload);
  }

  validarHidratacionDia(): Observable<any> {
    //validar si hay o no informacion registrada para el dia
    return this.http.get<any>(`${this.baseUrl}/validar_hidratacion_dia`);
  }

  onConsultarGranjas(): Observable<any> {
    // Reutilizamos el endpoint de defectos-canales para obtener granjas
    return this.http.get<any>(`${environment.apiBaseUrl}/canalesdefectos/consultar-granjas`);
  }

  onGetHidratacionXMes(year: number, month: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/consultar_informacion`, {
      params: {
        year: year.toString(),
        month: month.toString()
      }
    });
  }

  onGetAniosConDatos(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/consultar_anios`);
  }

  onGetHidratacionXRangoFechas(fechaDesde: string, fechaHasta: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/consultar_informacion`, {
      params: {
        fechaDesde: fechaDesde,
        fechaHasta: fechaHasta
      }
    });
  }

  actualizarHorasDetalle(payload: {
    idHidratacion: string;
    numero_entrada: number;
    hora_entrada: string;
    hora_salida: string;
  }): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/actualizar_horas_detalle`, payload);
  }
}

