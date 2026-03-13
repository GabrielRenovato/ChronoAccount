import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth.service';
import { Observable } from 'rxjs';


export interface Transaction {
    id: string;
    description: string;
    amount: number;
    type: 'income' | 'expense';
    category: string;
    date: string;
    status: 'Pago' | 'Pendente';
}



export type CreateTransactionDto = Omit<Transaction, 'id'>;

export interface DashboardData {
    success: boolean;
    data: Transaction[];
    summary: {
        total: number;
        income: number;
        expense: number;
    };
}

@Injectable({ providedIn: 'root' })
export class TransactionService {
    private http = inject(HttpClient);
    private auth = inject(AuthService);

    getDashboard(start?: string, end?: string, status?: string, search?: string): Observable<DashboardData> {
        const headers = this.getHeaders();


        const params: string[] = [];
        if (start) params.push(`start=${encodeURIComponent(start)}`);
        if (end) params.push(`end=${encodeURIComponent(end)}`);
        if (status && status !== 'all') params.push(`status=${encodeURIComponent(status)}`);
        if (search) params.push(`search=${encodeURIComponent(search)}`);

        const queryString = params.length > 0 ? `?${params.join('&')}` : '';
        const url = `/api/v1/transactions${queryString}`;

        return this.http.get<DashboardData>(url, { headers });
    }


    createTransaction(data: CreateTransactionDto): Observable<Transaction> {
        const headers = this.getHeaders();
        return this.http.post<Transaction>('/api/v1/transactions', data, { headers });
    }

    getTransactionById(id: string): Observable<{ success: boolean; data: Transaction }> {
        const headers = this.getHeaders();
        return this.http.get<{ success: boolean; data: Transaction }>(`/api/v1/transactions/${id}`, { headers });
    }

    updateTransaction(id: string, data: Partial<CreateTransactionDto>): Observable<Transaction> {
        const headers = this.getHeaders();
        return this.http.put<Transaction>(`/api/v1/transactions/${id}`, data, { headers });
    }

    private getHeaders(): HttpHeaders {
        return new HttpHeaders({
            'Authorization': `Bearer ${this.auth.getToken()}`
        });
    }

    deleteTransaction(id: string): Observable<any> {
        const headers = new HttpHeaders({
            'Authorization': `Bearer ${this.auth.getToken()}`
        });
        return this.http.delete(`/api/v1/transactions/${id}`, { headers });
    }
}
