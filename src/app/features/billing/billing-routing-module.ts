import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { managerGuard } from '../../core/guards/manager-guard';
import { BillingMonthPage } from './pages/billing-month/billing-month';
import { BillingRemindersPage } from './pages/billing-reminders/billing-reminders'; // NOVO
import { BillingReportsPage } from './pages/billing-reports/billing-reports'; // NOVO
import { MemberStatementPage } from './pages/member-statement/member-statement';
import { MyStatementPage } from './pages/my-statement/my-statement';
import { OpeningBalancesPage } from './pages/opening-balances/opening-balances'; // NOVO

const routes: Routes = [
    { path: '', component: BillingMonthPage },
    { path: 'me', title: 'Meu extrato - FutGestor', component: MyStatementPage },
    {
        path: 'opening-balances', // NOVO
        title: 'Importar saldo inicial - FutGestor', // NOVO
        component: OpeningBalancesPage, // NOVO
        canActivate: [managerGuard], // NOVO
    }, // NOVO
    {
        path: 'reports', // NOVO
        title: 'Relatórios - FutGestor', // NOVO
        component: BillingReportsPage, // NOVO
        canActivate: [managerGuard], // NOVO
    }, // NOVO
    {
        path: 'reminders', // NOVO
        title: 'Lembretes de cobrança - FutGestor', // NOVO
        component: BillingRemindersPage, // NOVO
        canActivate: [managerGuard], // NOVO
    }, // NOVO
    {
        path: 'statement/:memberId',
        title: 'Extrato - FutGestor',
        component: MemberStatementPage,
        canActivate: [managerGuard],
    },
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule],
})
export class BillingRoutingModule { }
