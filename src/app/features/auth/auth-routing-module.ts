import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth-guard';
import { guestGuard } from '../../core/guards/guest-guard';
import { AuthShell } from './auth-shell/auth-shell'; // NOVO
import { AcceptInvitation } from './pages/accept-invitation/accept-invitation';
import { ConfirmSignup } from './pages/confirm-signup/confirm-signup'; // NOVO
import { ChooseGroup } from './pages/choose-group/choose-group'; // NOVO
import { ForgotPassword } from './pages/forgot-password/forgot-password'; // NOVO
import { Login } from './pages/login/login';
import { NoAccess } from './pages/no-access/no-access';
import { ResetPassword } from './pages/reset-password/reset-password'; // NOVO
import { Signup } from './pages/signup/signup'; // NOVO

const routes: Routes = [
  {
    path: '', // NOVO: todas as telas de visitante dentro da moldura
    component: AuthShell, // NOVO
    children: [ // NOVO
      { path: 'login', title: 'Entrar - FutGestor', component: Login, canActivate: [guestGuard] },
      { path: 'esqueci-senha', title: 'Esqueci a senha - FutGestor', component: ForgotPassword }, // NOVO
      { path: 'redefinir-senha', title: 'Nova senha - FutGestor', component: ResetPassword }, // NOVO
      { path: 'cadastro', title: 'Criar meu grupo - FutGestor', component: Signup, canActivate: [guestGuard] }, // NOVO
      { path: 'cadastro/confirmar', title: 'Confirmar cadastro - FutGestor', component: ConfirmSignup }, // NOVO
      { path: 'convite', title: 'Criar acesso - FutGestor', component: AcceptInvitation },
      {
        path: 'grupos', // NOVO
        title: 'Escolher grupo - FutGestor', // NOVO
        component: ChooseGroup, // NOVO
        canActivate: [authGuard], // NOVO
      }, // NOVO
      {
        path: 'sem-acesso',
        title: 'Sem acesso - FutGestor',
        component: NoAccess,
        canActivate: [authGuard],
      },
    ], // NOVO
  }, // NOVO
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AuthRoutingModule { }
