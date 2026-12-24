import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../../shared/shared-module';
import { BillingRoutingModule } from './billing-routing-module';
import { BillingMonthPage } from './pages/billing-month/billing-month';
import { MemberStatementPage } from './pages/member-statement/member-statement';
import { MyStatementPage } from './pages/my-statement/my-statement';
import { BillingRemindersPage } from './pages/billing-reminders/billing-reminders'; // NOVO
import { BillingReportsPage } from './pages/billing-reports/billing-reports'; // NOVO
import { OpeningBalancesPage } from './pages/opening-balances/opening-balances'; // NOVO

@NgModule({
    declarations: [BillingMonthPage, MemberStatementPage, MyStatementPage, OpeningBalancesPage, BillingReportsPage, BillingRemindersPage], // NOVO
    imports: [SharedModule, ReactiveFormsModule, BillingRoutingModule],
})
export class BillingModule { }
