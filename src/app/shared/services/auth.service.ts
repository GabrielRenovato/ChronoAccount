import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Router } from '@angular/router';

export interface User {
    id: string;
    email: string;
    name?: string;
}

export interface AuthResponse {
    success: boolean;
    message: string;
    user?: User;
    token?: string;
}

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private http = inject(HttpClient);
    private router = inject(Router);


    private readonly TOKEN_KEY = 'chrono_token';
    private readonly USER_KEY = 'chrono_user';



    public currentUser = signal<User | null>(null);


    init(): void {
        if (typeof localStorage !== 'undefined') {
            const userStr = localStorage.getItem(this.USER_KEY);
            if (userStr) {
                this.currentUser.set(JSON.parse(userStr));
            }
        }
    }

    register(email: string, password: string, name?: string): Observable<AuthResponse> {
        return this.http.post<AuthResponse>('/api/auth/register', { email, password, name })
            .pipe(tap(res => {
                if (res.success && res.token && res.user) {
                    this.saveSession(res.token, res.user);
                }
            }));
    }

    login(email: string, password: string): Observable<AuthResponse> {
        return this.http.post<AuthResponse>('/api/auth/login', { email, password })
            .pipe(tap(res => {
                if (res.success && res.token && res.user) {
                    this.saveSession(res.token, res.user);
                }
            }));
    }

    public saveSession(token: string, user: User) {

        this.currentUser.set(user);


        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(this.TOKEN_KEY, token);
            localStorage.setItem(this.USER_KEY, JSON.stringify(user));
        }
    }

    getToken(): string | null {
        if (typeof localStorage !== 'undefined') {
            return localStorage.getItem(this.TOKEN_KEY);
        }
        return null;
    }


    isAuthenticated(): boolean {
        return !!this.currentUser();
    }

    logout() {
        this.currentUser.set(null);
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(this.TOKEN_KEY);
            localStorage.removeItem(this.USER_KEY);
        }
        this.router.navigate(['/auth']);
    }
}
