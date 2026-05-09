import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class DefectosCanalesService {

  constructor(private http: HttpClient) { }

  obtenerReportePorMes() {
    return this.http.get<any>(`${environment.apiBaseUrl}/canalesdefectos/defectos-canales-mes`);
  }

  

  onConsultarDefectosCanales(){

    return this.http.get<any>(`${environment.apiBaseUrl}/canalesdefectos/exportar-defectos-canales`, { responseType: 'blob' as 'json', observe: 'response'});

  }

  consultarDefectosCanalesHoy(){
    return this.http.get<any>(`${environment.apiBaseUrl}/canalesdefectos/consultar-registros-hoy`);
  }

  registrarDefectosCanales(payload: any){
    return this.http.post<any>(`${environment.apiBaseUrl}/canalesdefectos/registrar-canales-defectos`, payload);
  }

  onConsultarGranjas(){
    
    return this.http.get<any>(`${environment.apiBaseUrl}/canalesdefectos/consultar-granjas`).pipe(
      map(resp => ({
        ...resp,
        body: Array.isArray(resp?.body) ? resp.body.slice(1) : []
      }))
    );

  }

  onConsultarDefectosGranja(){
    return this.http.get<any>(`${environment.apiBaseUrl}/canalesdefectos/consultar-defectos-granja`).pipe(
      map(resp => resp?.body ?? [])
    );
  }

  onConsultarDefectosProceso(){
    return this.http.get<any>(`${environment.apiBaseUrl}/canalesdefectos/consultar-defectos-proceso`).pipe(
      map(resp => resp?.body ?? [])
    );
  }

  actualizarGranjaHoy(payload: { granja: string; granja_id: number }){
    return this.http.put<any>(`${environment.apiBaseUrl}/canalesdefectos/actualizar-granja-hoy`, payload);
  }

  onGetDefectosCanalesXMes(year: number, month: number){
    return this.http.get<any>(`${environment.apiBaseUrl}/canalesdefectos/defectos-canales-mes?year=${year}&month=${month}`);
  }

  onGetDefectosCanalesXRangoFechas(fechaDesde: string, fechaHasta: string){
    return this.http.get<any>(`${environment.apiBaseUrl}/canalesdefectos/defectos-canales-mes`, {
      params: {
        fechaDesde: fechaDesde,
        fechaHasta: fechaHasta
      }
    });
  }

  onGetDefectosCanalesDetalle(fecha: string) {
    const fechaParam = encodeURIComponent(fecha);
    return this.http.get<any>(`${environment.apiBaseUrl}/canalesdefectos/defectos-canales-detalle?fecha=${fechaParam}`);
  }
}
