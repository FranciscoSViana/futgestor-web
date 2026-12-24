import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { landingGuard } from '../../core/guards/landing-guard';
import { Landing } from './pages/landing/landing';
import { Privacy } from './pages/legal/privacy';
import { Terms } from './pages/legal/terms';

const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'FutGestor - gestão de grupo de futebol',
    component: Landing,
    canActivate: [landingGuard],
  },
  { path: 'termos', title: 'Termos de Uso - FutGestor', component: Terms },
  { path: 'privacidade', title: 'Política de Privacidade - FutGestor', component: Privacy },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class PublicRoutingModule { }
