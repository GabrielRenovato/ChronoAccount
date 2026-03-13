import { Component, input } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { SummaryCard } from 'src/app/shared/interfaces/summary-card.interface';



@Component({
  selector: 'app-summary-cards',
  standalone: true,
  imports: [CommonModule, CurrencyPipe],
  template: `
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      @for (card of cards(); track card.label) {
        <div class="bg-slate-800 p-6 rounded-xl border border-slate-700 flex flex-col justify-between hover:border-sky-500/30 transition-colors">
            <div class="flex justify-between items-start mb-2">
                <span class="text-slate-400 text-sm">{{ card.label }}</span>
                <i [class]="'pi ' + card.icon + ' ' + card.colorClass + ' p-2 rounded-lg bg-opacity-10 bg-white'"></i>
            </div>
            <span class="text-2xl font-bold" [ngClass]="card.colorClass">{{ card.value | currency:'BRL' }}</span>
        </div>
      }
    </div>
  `
})
export class SummaryCardsComponent {
  cards = input.required<SummaryCard[]>();
}
