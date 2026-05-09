import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';


@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = `${environment.apiBaseUrl}/auth`;
  private TOKEN_KEY = 'token';

  constructor(private http: HttpClient) { }

  login(dato: any) {

    return this.http.post<any>(`${this.apiUrl}/login`, dato);

  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;
    const payload = this.decode(token);
    if (!payload?.exp) return false;
    const now = Math.floor(Date.now() / 1000);
    return payload.exp > now;
  }

  getRole(): 'admin' | 'operario' | null {
    const payload = this.decode(this.getToken());
    if (!payload) return null;
    return payload.isAdmin ? 'admin' : 'operario';
  }

  getUserId(): string | null {
    const payload = this.decode(this.getToken());
    if (!payload) return null;
    return payload.id || payload._id || payload.userId || null;
  }

  getUserData(): any {
    const payload = this.decode(this.getToken());
    return payload || null;
  }

  private decode(token?: string | null): any | null {
    try {
      if (!token) return null;
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const payloadBase64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const json = atob(payloadBase64);
      return JSON.parse(json);
    } catch {
      return null;
    }
  }

  logout() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem('usuario'); // si lo guardas para mostrar nombre
    localStorage.removeItem('user');
    // Limpiar las claves de sesión del panel operario
    localStorage.removeItem('panelOperarioGranja');
    localStorage.removeItem('panelOperarioCanal');
  }

}
