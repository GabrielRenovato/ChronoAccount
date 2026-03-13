import { Component, input, output } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ActionButton } from 'src/app/shared/interfaces/action-button.interface';
import { CategoryData } from 'src/app/shared/interfaces/category-data.interface';





@Component({
    selector: 'app-actions-sidebar',
    standalone: true,
    imports: [CommonModule, CurrencyPipe],
    template: `
    <div class="space-y-6">
       <div class="bg-slate-800 p-5 rounded-xl border border-slate-700">
          <h3 class="font-bold mb-4 text-sm text-slate-400 uppercase tracking-wider">Ações</h3>
          <div class="grid grid-cols-2 gap-3">
              @for (action of actions(); track action.label) {
                <button (click)="actionClick.emit(action.label)"
                  class="p-3 bg-slate-700/50 hover:bg-slate-700 rounded-lg flex flex-col items-center gap-2 border border-slate-600 transition-all group cursor-pointer">
                    <i [class]="'pi ' + action.icon + ' text-xl ' + action.color"></i>
                    <span class="text-xs font-medium text-slate-300">{{ action.label }}</span>
                </button>
              }
          </div>
       </div>
       <div class="bg-slate-800 p-5 rounded-xl border border-slate-700">
           <h3 class="font-bold mb-4 text-slate-200">Top Gastos</h3>
           @for (cat of topCategories(); track cat.name) {
               <div class="mb-3">
                   <div class="flex justify-between text-xs mb-1 text-slate-400">
                       <span>{{ cat.name }}</span>
                       <span>{{ cat.value | currency:'BRL' }}</span>
                   </div>
                   <div class="h-1.5 w-full bg-slate-700 rounded-full overflow-hidden">
                       <div class="h-full bg-sky-500" [style.width]="cat.percent"></div>
                   </div>
               </div>
           }
       </div>
    </div>
  `
})
export class ActionsSidebarComponent {
    actions = input.required<ActionButton[]>();
    topCategories = input.required<CategoryData[]>();
    actionClick = output<string>();
}
