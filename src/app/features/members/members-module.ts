import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../../shared/shared-module';
import { MembersRoutingModule } from './members-routing-module';
import { MemberForm } from './pages/member-form/member-form';
import { MembersList } from './pages/members-list/members-list';

@NgModule({
  declarations: [MembersList, MemberForm],
  imports: [SharedModule, ReactiveFormsModule, MembersRoutingModule],
})
export class MembersModule { }
