import { Directive, ElementRef, OnInit, inject } from '@angular/core';

/** "202607" ou "2026-0" viram "2026-07" / "2026-0": só dígitos, no máximo 6, hífen depois do ano. */
export function maskMonth(raw: string): string {
    const digits = raw.replace(/\D/g, '').slice(0, 6);
    return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
}

/** O navegador desenha um seletor de mês? Chrome, Edge, Safari recente e celulares sim; Firefox no desktop não. */
function supportsMonthInput(): boolean {
    const probe = document.createElement('input');
    probe.type = 'month';
    return probe.type === 'month';
}

/**
 * Nos navegadores sem seletor de mês, o campo vira texto livre. Esta diretiva guia a digitação: teclado numérico,
 * dica "AAAA-MM" e hífen automático. Onde há seletor nativo, não faz nada.
 */
@Directive({ selector: 'input[type="month"]' })
export class MonthInput implements OnInit {
  /** Só para teste: força o modo sem seletor. */
  static forceFallback = false;

  private readonly input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private formatting = false;

  ngOnInit(): void {
    if (!MonthInput.forceFallback && supportsMonthInput()) {
      return;
    }
    const input = this.input;
    input.setAttribute('placeholder', 'AAAA-MM');
    input.setAttribute('inputmode', 'numeric');
    input.setAttribute('maxlength', '7');
    input.setAttribute('autocomplete', 'off');
    input.addEventListener('input', () => this.format());
  }

  private format(): void {
    if (this.formatting) {
      return;
    }
    const masked = maskMonth(this.input.value);
    if (masked === this.input.value) {
      return;
    }
    this.input.value = masked;
    // Quem escuta o campo (formulários, página) precisa receber o texto já com o hífen.
    this.formatting = true;
    this.input.dispatchEvent(new Event('input', { bubbles: true }));
    this.formatting = false;
  }
}
