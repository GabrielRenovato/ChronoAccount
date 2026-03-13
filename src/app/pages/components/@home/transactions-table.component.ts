import { Component, input, output, inject, signal, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { TableModule, TableRowSelectEvent } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { ConfirmPopupModule } from 'primeng/confirmpopup';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService } from 'primeng/api';
import { Transaction } from '../../../shared/services/transaction.service';
import { FormsModule } from '@angular/forms';

interface TransactionWithChildren extends Transaction {
    children?: Transaction[];
}

interface MonthOption {
    label: string;
    value: string;
}

interface StatusOption {
    label: string;
    value: string;
}

@Component({
    selector: 'app-transactions-table',
    standalone: true,
    imports: [
        CommonModule, TableModule, ButtonModule, TagModule,
        CurrencyPipe, DatePipe, ConfirmPopupModule, SelectModule,
        SelectButtonModule, IconFieldModule, InputIconModule,
        InputTextModule, FormsModule, TooltipModule
    ],
    providers: [ConfirmationService],
    template: `
    <p-confirmpopup />

    <div class="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
      <div class="p-4 border-b border-slate-700 bg-slate-800">
          <div class="flex flex-col lg:flex-row gap-3 items-start lg:items-center justify-between">
              <span class="text-slate-100 font-bold">Registros Recentes</span>
              
              <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
                  <p-iconfield iconPosition="left" class="w-full sm:w-64">
                      <p-inputicon styleClass="pi pi-search" />
                      <input 
                          pInputText 
                          type="text" 
                          [(ngModel)]="searchText"
                          (ngModelChange)="onSearchChange()"
                          placeholder="Buscar por descrição..." 
                          class="w-full !bg-slate-700 !border-slate-600 !text-slate-200 placeholder:!text-slate-400" />
                  </p-iconfield>
                  <p-selectButton 
                      [options]="statusOptions" 
                      [(ngModel)]="selectedStatus"
                      (onChange)="onFiltersChange()"
                      optionLabel="label"
                      optionValue="value"
                      styleClass="!text-xs">
                  </p-selectButton>
                  <p-select 
                      [options]="monthOptions" 
                      [(ngModel)]="selectedMonth"
                      (onChange)="onFiltersChange()"
                      optionLabel="label"
                      optionValue="value"
                      placeholder="Selecione o mês"
                      styleClass="!w-full sm:!w-48"
                      [filter]="true"
                      filterPlaceholder="Buscar mês..."
                      appendTo="body">
                      <ng-template pTemplate="selectedItem" let-item>
                          <div class="flex items-center gap-2">
                              <i class="pi pi-calendar text-sky-400"></i>
                              <span>{{ item.label }}</span>
                          </div>
                      </ng-template>
                      <ng-template pTemplate="item" let-option>
                          <div class="flex items-center gap-2">
                              <span [class.font-bold]="option.isCurrent" 
                                    [class.text-sky-400]="option.isCurrent">
                                  {{ option.label }}
                              </span>
                              @if(option.isCurrent) {
                                  <span class="text-xs bg-sky-500/20 text-sky-400 px-2 py-0.5 rounded">Atual</span>
                              }
                          </div>
                      </ng-template>
                  </p-select>

                  <button pButton icon="pi pi-refresh" 
                      class="p-button-text p-button-rounded p-button-sm !text-slate-400 hover:!bg-slate-700" 
                      (click)="clearFiltersAndRefresh()"
                      pTooltip="Limpar filtros"></button>
              </div>
          </div>
      </div>
      <p-table 
          [value]="transactions()" 
          styleClass="p-datatable-sm" 
          [rowHover]="true" 
          [loading]="loading()"
          selectionMode="single"
          dataKey="id"
          [scrollable]="true"
          scrollHeight="530px"
          [expandedRowKeys]="expandedRows"
          (onRowExpand)="onRowExpand($event)"
          (onRowSelect)="onRowSelect($event)">
          
         <ng-template pTemplate="header">
            <tr class="text-sm text-slate-400 border-b border-slate-700">
               <th class="!bg-slate-800/50 w-12 border-0"></th>
               
               <th class="!bg-slate-800/50 p-3 border-0">Descrição</th>
               <th class="!bg-slate-800/50 p-3 border-0">Data</th>
               <th class="!bg-slate-800/50 p-3 border-0">Status</th>
               <th class="!bg-slate-800/50 p-3 border-0 text-right">Valor</th>
               <th class="!bg-slate-800/50 w-12 border-0"></th>
            </tr>
         </ng-template>

         <ng-template pTemplate="body" let-t let-expanded="expanded">
            <tr [pSelectableRow]="t" class="!bg-transparent border-b border-slate-700/50 hover:!bg-slate-700/30 transition-colors cursor-pointer !text-slate-300 group">
               <td class="p-2 border-0 text-center">
                   @if(t.children && t.children.length > 0) {
                       <button type="button" pButton pRipple [pRowToggler]="t" 
                           class="p-button-text p-button-rounded p-button-plain !text-slate-400 w-8 h-8" 
                           [icon]="expanded ? 'pi pi-chevron-down' : 'pi pi-chevron-right'"
                           (click)="$event.stopPropagation()"> 
                       </button>
                   }
               </td>

               <td class="p-3 border-0">
                  <div class="font-medium text-slate-200">{{ t.description }}</div>
                  <div class="text-xs text-slate-500">{{ t.category }}</div>
               </td>
               <td class="p-3 border-0 text-slate-400 text-sm">{{ t.date | date:'dd/MM/yyyy' }}</td>
               <td class="p-3 border-0">
                  <p-tag [value]="t.status" [severity]="getStatusSeverity(t.status)" styleClass="text-xs" />
               </td>
               <td class="p-3 border-0 text-right font-bold" [ngClass]="t.type === 'expense' ? 'text-red-400' : 'text-emerald-400'">
                   {{ t.type === 'expense' ? '-' : '+' }} {{ t.amount | currency:'BRL' }}
               </td>
               <td class="p-2 border-0 text-center">
                   <button pButton icon="pi pi-trash" 
                       class="p-button-text p-button-rounded p-button-danger !w-8 !h-8 opacity-0 group-hover:opacity-100 transition-opacity" 
                       (click)="confirmDelete($event, t)"></button>
               </td>
            </tr>
         </ng-template>

         <ng-template pTemplate="rowexpansion" let-t>
            <tr class="!bg-slate-900/40">
                <td colspan="6" class="p-0">
                    <div class="py-3 px-12 border-b border-slate-700/30 shadow-inner">
                        <span class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">Parcelas Futuras</span>
                        <div *ngFor="let p of t.children; let i = index" 
                             class="flex items-center justify-between py-2 border-b border-slate-800/50 last:border-0 hover:bg-slate-800/30 px-2 rounded group/child">
                            <div class="flex items-center gap-3">
                                <span class="text-xs text-slate-500 font-mono w-6">#{{ i + 1 }}</span>
                                <span class="text-sm text-slate-300">{{ p.date | date:'dd/MM/yyyy' }}</span>
                            </div>

                            <div class="flex items-center gap-4">
                                <p-tag [value]="p.status" [severity]="getStatusSeverity(p.status)" styleClass="!text-[10px] !py-0.5 !h-5" />
                                <span class="text-sm font-mono text-slate-400">{{ p.amount | currency:'BRL' }}</span>
                                <button pButton icon="pi pi-times" 
                                    class="p-button-text p-button-rounded p-button-danger !w-6 !h-6 !text-xs opacity-0 group-hover/child:opacity-100 transition-opacity" 
                                    (click)="confirmDelete($event, p)"></button>
                            </div>

                        </div>
                    </div>
                </td>
            </tr>
         </ng-template>

         <ng-template pTemplate="emptymessage">
            <tr class="!bg-transparent">
                <td colspan="6" class="text-center p-8 text-slate-500 border-0">
                    Nenhuma transação encontrada para este período.
                </td>
            </tr>
         </ng-template>
      </p-table>
    </div>
  `
})
export class TransactionsTableComponent implements OnInit {
    private confirmationService = inject(ConfirmationService);

    transactions = input.required<TransactionWithChildren[]>();
    loading = input<boolean>(false);
    refresh = output<void>();
    onRowClick = output<Transaction>();
    onDelete = output<string>();
    filterChange = output<{ start: string; end: string; status: string; search: string }>();

    expandedRows: { [key: string]: boolean } = {};
    monthOptions: MonthOption[] = [];
    selectedMonth = '';

    statusOptions: StatusOption[] = [
        { label: 'Todos', value: 'all' },
        { label: 'Pago', value: 'Pago' },
        { label: 'Pendente', value: 'Pendente' }
    ];
    selectedStatus = 'all';
    searchText = '';

    ngOnInit() {
        this.generateMonthOptions();
        const now = new Date();
        this.selectedMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        this.onFiltersChange();
    }

    generateMonthOptions() {
        const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        const options: MonthOption[] = [];
        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

        for (let i = 5; i >= 0; i--) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const year = date.getFullYear();
            const month = date.getMonth();
            const value = `${year}-${String(month + 1).padStart(2, '0')}`;

            options.push({
                label: `${months[month]}/${year}`,
                value: value,
                isCurrent: value === currentMonth
            } as any);
        }

        for (let i = 1; i <= 12; i++) {
            const date = new Date(now.getFullYear(), now.getMonth() + i, 1);
            const year = date.getFullYear();
            const month = date.getMonth();

            options.push({
                label: `${months[month]}/${year}`,
                value: `${year}-${String(month + 1).padStart(2, '0')}`,
                isCurrent: false
            } as any);
        }

        this.monthOptions = options;
    }

    onSearchChange() {
        this.onFiltersChange();
    }

    onFiltersChange() {
        if (!this.selectedMonth) return;

        const [year, month] = this.selectedMonth.split('-').map(Number);
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);

        this.filterChange.emit({
            start: startDate.toISOString(),
            end: endDate.toISOString(),
            status: this.selectedStatus,
            search: this.searchText.trim()
        });
    }

    clearFiltersAndRefresh() {
        this.searchText = '';
        this.selectedStatus = 'all';
        const now = new Date();
        this.selectedMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        this.onFiltersChange();
    }

    onRowSelect(event: TableRowSelectEvent) {
        if (event.data) {
            this.onRowClick.emit(event.data as Transaction);
        }
    }

    onRowExpand(event: any) {
    }

    confirmDelete(event: Event, transaction: TransactionWithChildren) {
        event.stopPropagation();

        const isParent = transaction.children && transaction.children.length > 0;
        const message = isParent
            ? 'Esta é uma compra parcelada. Deletar ela removerá TODAS as parcelas. Continuar?'
            : 'Tem certeza que deseja deletar este registro?';

        this.confirmationService.confirm({
            target: event.target as EventTarget,
            message: message,
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Sim, deletar',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: 'p-button-danger p-button-sm',
            rejectButtonStyleClass: 'p-button-text p-button-sm',
            accept: () => {
                this.onDelete.emit(transaction.id);
            }
        });
    }

    getStatusSeverity(status: string): "success" | "warn" | "danger" | undefined {
        if (status === 'Pago') return 'success';
        if (status === 'Pendente') return 'warn';
        return undefined;
    }
}
