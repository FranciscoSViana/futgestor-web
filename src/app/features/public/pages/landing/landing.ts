import { Component } from '@angular/core';

interface Feature {
  icon: string;
  title: string;
  text: string;
}

interface Step {
  title: string;
  text: string;
}

/** Página de apresentação (rota "/"): explica o produto e leva para o cadastro ou para o login. */
@Component({
  selector: 'app-landing',
  standalone: false,
  styleUrl: './landing.scss',
  templateUrl: './landing.html',
})
export class Landing {
  protected readonly year = new Date().getFullYear();

  protected readonly steps: Step[] = [
    { title: 'Crie o grupo', text: 'Cadastre-se com seu e-mail, confirme o link e o grupo está pronto.' },
    { title: 'Cadastre os jogadores', text: 'Convide cada pessoa para ter acesso ao próprio extrato.' },
    { title: 'Cobre e acompanhe', text: 'Gere as mensalidades do mês e veja quem pagou e quem deve.' },
  ];

  protected readonly features: Feature[] = [
    { icon: 'wallet', title: 'Mensalidades', text: 'Gere o mês para todos de uma vez, com acréscimos e isenções.' },
    { icon: 'calendar', title: 'Eventos rateados', text: 'Churrasco, quadra, confraternização: o valor é dividido entre quem participou.' },
    { icon: 'users', title: 'Extrato transparente', text: 'Cada membro vê o próprio extrato, sem depender de planilha.' },
    { icon: 'chart', title: 'Relatórios', text: 'Acompanhe arrecadação e inadimplência do grupo.' },
    { icon: 'check', title: 'Lembretes de cobrança', text: 'Mensagens prontas para enviar a quem está em atraso.' },
    { icon: 'trophy', title: 'Feito para o celular', text: 'Funciona no navegador e pode ser instalado como aplicativo.' },
  ];
}
