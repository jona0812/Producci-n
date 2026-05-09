import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth/auth.service';


export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state) => {
  const auth = inject(AuthService);
  const router = inject(Router)

  const allowed = route.data['roles'] as string[] | undefined;
  if (!allowed || allowed.length === 0 ) {
    return true;
  }

  const role = auth.getRole();
  if (role && allowed.includes(role)) {
    return true;
  }

  if (role === 'admin') {
    return router.navigate(['/admin']);
  }else if(role === 'operario') {
    return router.navigate(['/operario-dashboard']);
  }else {
    return router.navigate(['/login'])
  }


};
 