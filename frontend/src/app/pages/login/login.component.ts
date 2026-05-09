
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormGroup, FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth/auth.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterModule, CommonModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  errorMessage: string | null = null;
  formLogin!: FormGroup;
  recuperarContrasena: boolean = false;
  formRecuperarContrasena!: FormGroup;
  carruseles: any[] = [];
  baseUrl: string = environment.apiBaseUrl;

  // Modo operador (true = modo operador, false = modo administrador)
  isOperatorMode: boolean = false;

  // Visibilidad de la contraseña
  passwordVisible: boolean = false;

  constructor(
    private fb: FormBuilder,
    private _router: Router,
    private authService: AuthService
  ) {
    this.formLogin = this.fb.group({
      cedula: ['', [Validators.required]],
      password: ['', [Validators.required]], // inicialmente como admin
    });
  }

  ngOnInit(): void {
    // Si quisieras arrancar en modo operador:
    // this.switchToOperator();
  }

  ngAfterViewInit(): void {}

  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
  }

  // Limpia caracteres no numéricos en la cédula
  onCedulaInput(event: Event) {
    const input = event.target as HTMLInputElement;
    const soloNumeros = input.value.replace(/[^0-9]/g, '');
    if (soloNumeros !== input.value) {
      input.value = soloNumeros;
      this.formLogin.get('cedula')?.setValue(soloNumeros, { emitEvent: false });
    }
  }

  // Cambia al modo operador: quita la contraseña y deja solo cédula
  switchToOperator() {
    this.isOperatorMode = true;
    const pw = this.formLogin.get('password');
    if (pw) {
      pw.clearValidators();
      pw.setValue('');
      pw.updateValueAndValidity();
    }
    this.errorMessage = null;
  }

  // Vuelve a modo administrador: la contraseña vuelve a ser obligatoria
  switchToAdmin() {
    this.isOperatorMode = false;
    const pw = this.formLogin.get('password');
    if (pw) {
      pw.setValidators([Validators.required]);
      pw.updateValueAndValidity();
    }
    this.errorMessage = null;
  }

  
onSubmit() {
  this.errorMessage = null;
  this.formLogin.markAllAsTouched();

  // Validación según modo
  if (!this.formLogin.get('cedula')?.value) {
    this.errorMessage = 'La cédula es requerida.';
    return;
  }
  if (!this.isOperatorMode && !this.formLogin.get('password')?.value) {
    this.errorMessage = 'La contraseña es requerida para administrador.';
    return;
  }

  const payload = this.isOperatorMode
    ? { cedula: this.formLogin.value.cedula, role: 'operador' }
    : { cedula: this.formLogin.value.cedula, password: this.formLogin.value.password, role: 'administrador' };

  this.authService.login(payload).subscribe({
    next: (data: any) => {
      // Validaciones básicas de respuesta
      if (!data || !data.usuario) {
        Swal.fire({ icon: 'error', title: 'Error', text: 'Respuesta del servidor inválida.' });
        return;
      }

      //  Normaliza isAdmin para que funcione aunque venga como 'true'/'false' (string) o 1/0 (número)
      const rawIsAdmin = data.usuario.isAdmin;
      const isAdmin =
        rawIsAdmin === true ||
        rawIsAdmin === 'true' ||
        rawIsAdmin === 1 ||
        rawIsAdmin === '1';

      // Limpia valores previos y guarda los nuevos
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      localStorage.removeItem('isAdmin');

      localStorage.setItem('token', data.token);
      localStorage.setItem('usuario', JSON.stringify(data.usuario));
      localStorage.setItem('isAdmin', isAdmin ? 'admin' : 'operario');

      // Navegación estricta por rol
      if (isAdmin) {
        this._router.navigate(['/admin/dashboard']);
      } else {
        this._router.navigate(['/operario/dashboard']);
      }
    },
    error: (error) => {
          // Manejo de errores: mostramos el mensaje del backend cuando exista,
          // y proporcionamos mensajes por defecto más claros.
          const err: any = error;
          console.error('Error en login (handler):', err);

          const code = err?.error?.code;
          // Mensaje que envía el backend (si existe)
          let serverMessage = err?.error?.message || err?.message || null;

          // Mapear códigos conocidos del backend a mensajes más claros
          if (code === 'ADMIN_NOT_ALLOWED_AS_OPERATOR') {
            serverMessage = 'La cédula pertenece a un administrador. No puede iniciar sesión como operario.';
          } else if (code === 'NOT_ADMIN') {
            serverMessage = 'La cédula pertenece a un operario. No puede iniciar sesión como administrador.';
          }

          // Si no hay mensaje del servidor, usamos un fallback útil según el tipo de error
          if (!serverMessage) {
            if (!err?.status) {
              serverMessage = 'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.';
            } else {
              serverMessage = 'No se pudo procesar la solicitud. Inténtalo de nuevo más tarde.';
            }
          }

          const title = (err.status === 404 || err.status === 401 || err.status === 403) ? 'Error de autenticación' : 'Error';

          try {
            Swal.fire({ icon: 'error', title, text: serverMessage });
          } catch (swalErr) {
            console.error('Error mostrando Swal en handler:', swalErr);
          }

          // Fallback visible si por alguna razón Swal no aparece
          setTimeout(() => {
            if (typeof Swal === 'undefined' || !document.querySelector('.swal2-container')) {
              window.alert(serverMessage);
            }
          }, 300);
    }
  });
}


  clickRecuperarContrasena() {
    // Lógica para recuperación de contraseña (abrir modal, navegar, etc.)
    console.log('Click recuperar contraseña');
  }

  onSubmitRecuperarContrasena() {
    console.log('Submit recuperar contraseña');
  }
}
``
