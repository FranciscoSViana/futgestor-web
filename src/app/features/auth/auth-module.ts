import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../../shared/shared-module';
import { AuthRoutingModule } from './auth-routing-module';
import { AuthShell } from './auth-shell/auth-shell'; // NOVO
import { AcceptInvitation } from './pages/accept-invitation/accept-invitation';
import { ChooseGroup } from './pages/choose-group/choose-group'; // NOVO
import { Login } from './pages/login/login';
import { NoAccess } from './pages/no-access/no-access';

@NgModule({
  declarations: [Login, NoAccess, AcceptInvitation, AuthShell, ChooseGroup], // NOVO
  imports: [SharedModule, ReactiveFormsModule, AuthRoutingModule],
})
export class AuthModule { }
