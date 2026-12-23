import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../../shared/shared-module';
import { AuthRoutingModule } from './auth-routing-module';
import { AuthShell } from './auth-shell/auth-shell'; // NOVO
import { AcceptInvitation } from './pages/accept-invitation/accept-invitation';
import { ChooseGroup } from './pages/choose-group/choose-group'; // NOVO
import { ForgotPassword } from './pages/forgot-password/forgot-password'; // NOVO
import { Login } from './pages/login/login';
import { NoAccess } from './pages/no-access/no-access';
import { ResetPassword } from './pages/reset-password/reset-password'; // NOVO

@NgModule({
  declarations: [Login, NoAccess, AcceptInvitation, AuthShell, ChooseGroup, ForgotPassword, ResetPassword], // NOVO
  imports: [SharedModule, ReactiveFormsModule, AuthRoutingModule],
})
export class AuthModule { }
