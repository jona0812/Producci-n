import { HttpInterceptorFn } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const token = localStorage.getItem('token');
  const router = inject(Router)
  if (token) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });

    return next(authReq)
      .pipe(
        catchError(err => {
          if (err.status === 401) {
            // ✅ Token expirado o inválido → redirigir al login
            localStorage.removeItem('token');
            router.navigate(['login']);
          }
          // ✅ Debemos devolver un Observable
          return throwError(() => err);
        })
      );

  }
  return next(req);


};
