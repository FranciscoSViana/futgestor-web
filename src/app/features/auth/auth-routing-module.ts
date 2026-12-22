import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth-guard';
import { guestGuard } from '../../core/guards/guest-guard';
import { Login } from './pages/login/login';
import { NoAccess } from './pages/no-access/no-access';

const routes: Routes = [
  { path: 'login', title: 'Entrar - FutGestor', component: Login, canActivate: [guestGuard] },
  {
    path: 'sem-acesso',
    title: 'Sem acesso - FutGestor',
    component: NoAccess,
    canActivate: [authGuard],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AuthRoutingModule { }
