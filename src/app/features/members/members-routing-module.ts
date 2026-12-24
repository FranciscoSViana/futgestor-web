import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { managerGuard } from '../../core/guards/manager-guard';
import { MemberForm } from './pages/member-form/member-form';
import { MemberPrivacyPage } from './pages/member-privacy/member-privacy'; // NOVO
import { MembersList } from './pages/members-list/members-list';

const routes: Routes = [
  { path: '', component: MembersList },
  { path: 'new', title: 'Novo membro - FutGestor', component: MemberForm, canActivate: [managerGuard] },
  { path: 'privacy', title: 'Privacidade e LGPD - FutGestor', component: MemberPrivacyPage, canActivate: [managerGuard] }, // NOVO
  { path: ':id/edit', title: 'Editar membro - FutGestor', component: MemberForm, canActivate: [managerGuard] },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class MembersRoutingModule { }
