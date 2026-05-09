import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class UsuarioService {

  private apiUrl= environment.apiBaseUrl+'/colaboradores';
  constructor(private http: HttpClient) { }

  obtenerUsuarios(){
    console.log("ir a buscar en :"+`${this.apiUrl}/listarColaboradores`);
    
    return this.http.get<any>(`${this.apiUrl}/listarColaboradores`);

  }

  registrarUsuario(payload: any){
    return this.http.post<any>(`${this.apiUrl}/guardarColaborador`, payload);
  }

  actualizarUsuario(id: string, payload: any){
    return this.http.put<any>(`${this.apiUrl}/actualizarColaborador/${id}`, payload);
  }
  
}
