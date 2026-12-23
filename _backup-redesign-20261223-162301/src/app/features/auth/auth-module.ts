import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../../shared/shared-module';
import { AuthRoutingModule } from './auth-routing-module';
import { AcceptInvitation } from './pages/accept-invitation/accept-invitation'; // NOVO
import { Login } from './pages/login/login';
import { NoAccess } from './pages/no-access/no-access';

@NgModule({
  declarations: [Login, NoAccess, AcceptInvitation], // NOVO
  imports: [SharedModule, ReactiveFormsModule, AuthRoutingModule],
})
export class AuthModule { }
