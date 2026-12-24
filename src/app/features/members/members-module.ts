import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../../shared/shared-module';
import { MemberInvite } from './components/member-invite/member-invite'; // NOVO
import { MemberPasswordReset } from './components/member-password-reset/member-password-reset'; // NOVO
import { MembersRoutingModule } from './members-routing-module';
import { MemberForm } from './pages/member-form/member-form';
import { MemberPrivacyPage } from './pages/member-privacy/member-privacy'; // NOVO
import { MembersList } from './pages/members-list/members-list';

@NgModule({
  declarations: [MembersList, MemberForm, MemberInvite, MemberPasswordReset, MemberPrivacyPage], // ALTERADO
  imports: [SharedModule, ReactiveFormsModule, MembersRoutingModule],
})
export class MembersModule { }
