import { AbstractControl, ValidationErrors } from '@angular/forms';
import { parseMoney } from './money';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Mês no formato "AAAA-MM" (o que o input type="month" entrega e o back exige). */
export const isMonth = (text: string): boolean => MONTH.test(text);

export const moneyValidator = (control: AbstractControl): ValidationErrors | null =>
    parseMoney(String(control.value ?? '')) === null ? { money: true } : null;

export const monthValidator = (control: AbstractControl): ValidationErrors | null =>
    isMonth(String(control.value ?? '')) ? null : { month: true };

/** Mês atual no formato "AAAA-MM", no fuso do navegador. */
export function currentMonth(now: Date = new Date()): string {
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}
