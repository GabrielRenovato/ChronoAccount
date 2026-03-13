import { Component, inject, signal, effect, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';

import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectButtonModule } from 'primeng/selectbutton';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { CheckboxModule } from 'primeng/checkbox';

import { TransactionService, Transaction } from '../../../shared/services/transaction.service';

@Component({
    selector: 'app-new-transaction-modal',
    standalone: true,
    imports: [
        CommonModule, ReactiveFormsModule, DialogModule, ButtonModule,
        InputTextModule, InputNumberModule, SelectModule, DatePickerModule,
        SelectButtonModule, CheckboxModule
    ],
    template: `
    <p-dialog 
      [header]="isEditMode() ? 'Editar Transação' : 'Nova Transação'" 
      [(visible)]="visible" 
      [modal]="true" 
      [style]="{ width: '90vw', maxWidth: '500px' }"
      [draggable]="false" 
      [resizable]="false"
      (onHide)="closeModal()"
      (onShow)="initForm()">
      
      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="flex flex-col gap-4 pt-4">
        
        <!-- Seletor de Tipo (Despesa/Receita) -->
        <div class="flex justify-center mb-2">
            <p-selectButton 
                [options]="types" 
                formControlName="type" 
                optionLabel="label" 
                optionValue="value"
                styleClass="w-full">
            </p-selectButton>
        </div>

        <!-- Descrição -->
        <div class="flex flex-col gap-2">
            <label for="desc" class="text-sm font-semibold text-slate-300">Descrição</label>
            <input pInputText id="desc" formControlName="description" placeholder="Ex: iPhone 15..." class="w-full" />
        </div>

        <!-- Valor Total -->
        <div class="flex flex-col gap-2">
            <label for="amount" class="text-sm font-semibold text-slate-300">Valor Total</label>
            <p-inputnumber 
                inputId="amount" 
                formControlName="amount" 
                mode="currency" 
                currency="BRL" 
                locale="pt-BR"
                placeholder="R$ 0,00"
                styleClass="w-full"
                [inputStyle]="{'width': '100%'}" />
        </div>

        <!-- Parcelamento (Mostra se for Despesa OU se já estiver parcelado) -->
        @if (form.get('type')?.value === 'expense' || form.get('isInstallment')?.value) {
            
            <div class="flex items-center gap-2 my-1">
                <p-checkbox formControlName="isInstallment" [binary]="true" inputId="binary"></p-checkbox>
                <label for="binary" class="text-sm text-slate-300 cursor-pointer select-none" 
                       [class.opacity-50]="isEditMode()"
                       (click)="!isEditMode() && toggleInstallment()">
                    Compra Parcelada?
                </label>
            </div>

            <!-- Detalhes do Parcelamento -->
            @if (form.get('isInstallment')?.value) {
                <div class="flex flex-col gap-2 bg-slate-800 p-3 rounded-lg border border-slate-700 animate-fade-in">
                    <label for="installments" class="text-sm font-semibold text-slate-300">Número de Parcelas</label>
                    <p-inputnumber 
                        inputId="installments" 
                        formControlName="installments" 
                        [min]="2" [max]="60"
                        [showButtons]="true"
                        buttonLayout="horizontal"
                        incrementButtonIcon="pi pi-plus" 
                        decrementButtonIcon="pi pi-minus"
                        suffix="x"
                        styleClass="w-full text-center"
                        [inputStyle]="{'width': '100%', 'text-align': 'center'}" />
                    
                    <!-- Feedback visual do valor da parcela -->
                    @if(form.get('amount')?.value && form.get('installments')?.value) {
                        <small class="text-xs text-slate-400 text-center">
                            {{ form.get('installments')?.value }}x de 
                            <span class="text-emerald-400 font-bold">
                                {{ installmentValue | currency:'BRL' }}
                            </span>
                        </small>
                    }
                </div>
            }
        }

        <!-- Grid Categoria e Data -->
        <div class="grid grid-cols-2 gap-4">
            <div class="flex flex-col gap-2">
                <label class="text-sm font-semibold text-slate-300">Categoria</label>
                <p-select 
                    [options]="categories" 
                    formControlName="category" 
                    placeholder="Selecione"
                    styleClass="w-full"
                    appendTo="body" /> 
            </div>
            <div class="flex flex-col gap-2">
                <label class="text-sm font-semibold text-slate-300">Data (1ª Parcela)</label>
                <p-datepicker 
                    formControlName="date" 
                    dateFormat="dd/mm/yy" 
                    [showIcon]="true"
                    iconDisplay="input"
                    [fluid]="true"
                    appendTo="body" />
            </div>
        </div>

        <!-- Status -->
        <div class="flex flex-col gap-2">
            <label class="text-sm font-semibold text-slate-300">Status</label>
            <p-selectButton 
                [options]="statusOptions" 
                formControlName="status" 
                optionLabel="label" 
                optionValue="value"
                styleClass="w-full"
                [unselectable]="true">
            </p-selectButton>
             @if (form.get('isInstallment')?.value) {
                <small class="text-xs text-slate-500">*Apenas a 1ª parcela terá este status. As demais serão 'Pendentes'.</small>
             }
        </div>

        <!-- Botões de Ação -->
        <div class="flex justify-end gap-2 mt-6">
            <button pButton label="Cancelar" type="button" class="p-button-text p-button-secondary" (click)="closeModal()"></button>
            <button pButton [label]="isEditMode() ? 'Atualizar' : 'Salvar'" type="submit" [loading]="loading()" [disabled]="form.invalid"></button>
        </div>

      </form>
    </p-dialog>
  `
})
export class NewTransactionModalComponent {
    private fb = inject(FormBuilder);
    private service = inject(TransactionService);

    isOpen = input<boolean>(false);
    initialType = input<string>('expense');
    transactionToEdit = input<Transaction | null>(null);

    onClose = output<void>();
    onSave = output<void>();

    visible = false;
    loading = signal(false);
    isEditMode = signal(false);

    types = [
        { label: 'Despesa', value: 'expense', icon: 'pi pi-minus' },
        { label: 'Receita', value: 'income', icon: 'pi pi-plus' }
    ];

    statusOptions = [
        { label: 'Pago', value: 'Pago', icon: 'pi pi-check-circle' },
        { label: 'Pendente', value: 'Pendente', icon: 'pi pi-clock' }
    ];

    categories = ['Moradia', 'Alimentação', 'Transporte', 'Lazer', 'Saúde', 'Salário', 'Investimentos', 'Outros'];

    form = this.fb.group({
        id: [null],
        description: ['', Validators.required],
        amount: [null, Validators.required],
        type: ['expense', Validators.required],
        category: [null, Validators.required],
        date: [new Date(), Validators.required],
        status: ['Pago', Validators.required],

        isInstallment: [false],
        installments: [2]
    });

    constructor() {
        effect(() => {
            this.visible = this.isOpen();
        });
    }

    toggleInstallment() {

        if (!this.isEditMode()) {
            const current = this.form.get('isInstallment')?.value;
            this.form.patchValue({ isInstallment: !current });
        }
    }

    initForm() {
        const editData = this.transactionToEdit();

        if (editData) {
            this.isEditMode.set(true);



            const totalInstallments = (editData as any).totalInstallments;
            const isInstallment = totalInstallments && totalInstallments > 1;

            this.form.patchValue({
                ...editData,
                date: new Date(editData.date),
                isInstallment: isInstallment,
                installments: totalInstallments || 2
            } as any);


            this.form.get('isInstallment')?.disable();
            this.form.get('installments')?.disable();




        } else {
            this.isEditMode.set(false);


            this.form.get('isInstallment')?.enable();
            this.form.get('installments')?.enable();
            this.form.get('amount')?.enable();

            this.form.reset({
                description: '',
                amount: null,
                type: this.initialType() || 'expense',
                category: null,
                date: new Date(),
                status: 'Pago',
                isInstallment: false,
                installments: 2
            });
        }
    }

    closeModal() {
        this.visible = false;
        this.onClose.emit();
    }

    onSubmit() {
        if (this.form.invalid) return;

        this.loading.set(true);

        const val = this.form.getRawValue();

        const payload = {
            ...val,
            amount: Number(val.amount),
            date: (val.date as Date).toISOString(),
            installments: val.isInstallment ? val.installments : null,
            isInstallment: val.isInstallment
        };

        const request$ = this.isEditMode() && val.id
            ? this.service.updateTransaction(val.id, payload as any)
            : this.service.createTransaction(payload as any);

        request$.subscribe({
            next: (res) => {
                this.loading.set(false);
                if (res) {
                    this.visible = false;
                    this.onSave.emit();
                    this.onClose.emit();
                }
            },
            error: () => this.loading.set(false)
        });
    }


    get installmentValue(): number {
        const amount = this.form.get('amount')?.value || 0;
        const installments = this.form.get('installments')?.value || 1;
        return amount / installments;
    }
}
