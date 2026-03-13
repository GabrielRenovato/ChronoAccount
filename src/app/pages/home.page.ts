import { Component, inject, signal, OnInit } from '@angular/core';
import { RouteMeta } from '@analogjs/router';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';

import { AuthService, User } from '../shared/services/auth.service';
import { TransactionService, Transaction } from '../shared/services/transaction.service';
import { authGuard } from '../guards/auth.guard';

import { ButtonModule } from 'primeng/button';
import { AvatarModule } from 'primeng/avatar';
import { ToastModule } from 'primeng/toast';
import { MessageService, ConfirmationService } from 'primeng/api';

import { SummaryCardsComponent } from './components/@home/summary-cards.component';
import { TransactionsTableComponent } from './components/@home/transactions-table.component';
import { ActionsSidebarComponent, } from './components/@home/actions-sidebar.component';
import { NewTransactionModalComponent } from './components/@home/new-transaction-modal.component';
import { ActionButton } from '../shared/interfaces/action-button.interface';
import { CategoryData } from '../shared/interfaces/category-data.interface';
import { SummaryCard } from '../shared/interfaces/summary-card.interface';

export const routeMeta: RouteMeta = {
    title: 'ChronoAccount',
    canActivate: [authGuard]
};

@Component({
    selector: 'app-home',
    standalone: true,
    imports: [
        CommonModule,
        ButtonModule,
        AvatarModule,
        ToastModule,
        SummaryCardsComponent,
        TransactionsTableComponent,
        ActionsSidebarComponent,
        NewTransactionModalComponent
    ],
    providers: [MessageService, ConfirmationService],
    template: `
    <div class="min-h-screen bg-slate-900 text-slate-100 p-4 lg:p-8 font-sans">
      <p-toast />
      
      <header class="flex justify-between items-center mb-8 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
        <div class="flex items-center gap-3">
            <i class="pi pi-wallet text-2xl text-sky-400"></i>
            <h1 class="font-bold text-xl">Chrono<span class="text-sky-400">Account</span></h1>
        </div>
        <div class="flex items-center gap-4">
            <span class="text-sm hidden sm:block">{{ user()?.name }}</span>
            <p-avatar [label]="getInitials()" styleClass="!bg-sky-500 !text-white" shape="circle" />
            <button pButton icon="pi pi-sign-out" class="p-button-text p-button-danger p-button-rounded" (click)="logout()"></button>
        </div>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div class="lg:col-span-3 space-y-6 flex flex-col">
           <app-summary-cards [cards]="summaryCards()" />
           
           <app-transactions-table 
              [transactions]="transactions()" 
              [loading]="loading()" 
              (refresh)="loadDashboard()"
              (filterChange)="handleFilterChange($event)"
              (onRowClick)="handleRowClick($event)"
              (onDelete)="handleDelete($event)" />
        </div>
        <div>
            <app-actions-sidebar 
               [actions]="actions" 
               [topCategories]="topCategories" 
               (actionClick)="handleAction($event)" />
        </div>
      </div>

      <app-new-transaction-modal 
         [isOpen]="isModalOpen()"
         [initialType]="modalType()"
         [transactionToEdit]="selectedTransaction()" 
         (onClose)="handleModalClose()"
         (onSave)="handleModalSave()" />

    </div>
    `
})
export default class HomePageComponent implements OnInit {
    private auth = inject(AuthService);
    private transactionService = inject(TransactionService);
    private router = inject(Router);
    private route = inject(ActivatedRoute);
    private messageService = inject(MessageService);

    user = signal<User | undefined>(undefined);
    loading = signal(false);

    isModalOpen = signal(false);
    modalType = signal('expense');
    selectedTransaction = signal<Transaction | null>(null);


    currentFilter = { start: '', end: '', status: 'all', search: '' };

    summaryCards = signal<SummaryCard[]>([
        { label: 'Balanço', value: 0, icon: 'pi-wallet', colorClass: 'text-white' },
        { label: 'Entradas', value: 0, icon: 'pi-arrow-down', colorClass: 'text-emerald-400' },
        { label: 'Saídas', value: 0, icon: 'pi-arrow-up', colorClass: 'text-red-400' }
    ]);
    transactions = signal<Transaction[]>([]);

    actions: ActionButton[] = [
        { label: 'Receita', icon: 'pi-plus', color: 'text-emerald-400' },
        { label: 'Despesa', icon: 'pi-minus', color: 'text-red-400' },
        { label: 'Relatórios', icon: 'pi-chart-pie', color: 'text-purple-400' },
        { label: 'Categorias', icon: 'pi-tags', color: 'text-orange-400' }
    ];

    topCategories: CategoryData[] = [
        { name: 'Moradia', value: 1200, percent: '60%' },
        { name: 'Mercado', value: 800, percent: '40%' }
    ];

    ngOnInit() {
        const u = localStorage.getItem('chrono_user');
        if (u) this.user.set(JSON.parse(u));

        this.observeRoutes();
    }


    handleFilterChange(filter: { start: string; end: string; status: string; search: string }) {
        this.currentFilter = filter;
        this.loadDashboard(filter.start, filter.end, filter.status, filter.search);
    }

    observeRoutes() {
        this.route.queryParams.subscribe(params => {
            const action = params['action'];
            const id = params['id'];
            const type = params['type'];

            if (action === 'edit' && id) {
                this.openEditMode(id);
            }
            else if (action === 'create') {
                this.selectedTransaction.set(null);
                this.modalType.set(type || 'expense');
                this.isModalOpen.set(true);
            }
            else {
                this.isModalOpen.set(false);
                this.selectedTransaction.set(null);
            }
        });
    }

    openEditMode(id: string) {
        this.loading.set(true);
        this.transactionService.getTransactionById(id).subscribe({
            next: (res) => {
                this.loading.set(false);
                if (res.success) {
                    this.selectedTransaction.set(res.data);
                    this.isModalOpen.set(true);
                }
            },
            error: (err) => {
                this.loading.set(false);
                this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Transação não encontrada.' });
                this.handleModalClose();
            }
        });
    }

    handleRowClick(transaction: Transaction) {
        this.router.navigate([], {
            queryParams: { action: 'edit', id: transaction.id },
            queryParamsHandling: 'merge'
        });
    }

    handleAction(actionLabel: string) {
        if (actionLabel === 'Receita' || actionLabel === 'Despesa') {
            const type = actionLabel === 'Receita' ? 'income' : 'expense';
            this.router.navigate([], {
                queryParams: { action: 'create', type: type },
                queryParamsHandling: 'merge'
            });
        }
    }

    handleDelete(id: string) {
        this.loading.set(true);
        this.transactionService.deleteTransaction(id).subscribe({
            next: (res) => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Deletado',
                    detail: res.message || 'Transação removida com sucesso'
                });


                this.loadDashboard(
                    this.currentFilter.start,
                    this.currentFilter.end,
                    this.currentFilter.status,
                    this.currentFilter.search
                );
            },
            error: (err) => {
                this.loading.set(false);
                console.error(err);
                this.messageService.add({
                    severity: 'error',
                    summary: 'Erro',
                    detail: 'Não foi possível deletar a transação.'
                });
            }
        });
    }


    loadDashboard(start?: string, end?: string, status?: string, search?: string) {
        this.loading.set(true);
        this.transactionService.getDashboard(start, end, status, search).subscribe({
            next: (res) => {
                this.loading.set(false);
                if (res.success) {
                    this.transactions.set(res.data);
                    this.summaryCards.set([
                        { label: 'Balanço', value: res.summary.total, icon: 'pi-wallet', colorClass: 'text-white' },
                        { label: 'Entradas', value: res.summary.income, icon: 'pi-arrow-down', colorClass: 'text-emerald-400' },
                        { label: 'Saídas', value: res.summary.expense, icon: 'pi-arrow-up', colorClass: 'text-red-400' }
                    ]);
                }
            },
            error: () => this.loading.set(false)
        });
    }

    handleModalClose() {
        this.router.navigate([], {
            queryParams: { action: null, type: null, id: null },
            queryParamsHandling: 'merge'
        });
    }

    handleModalSave() {
        this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Operação realizada com sucesso' });


        this.loadDashboard(
            this.currentFilter.start,
            this.currentFilter.end,
            this.currentFilter.status,
            this.currentFilter.search
        );
    }

    logout() {
        this.auth.logout();
        this.router.navigate(['/auth']);
    }

    getInitials() {
        return this.user()?.name?.substring(0, 2).toUpperCase() || '';
    }
}
