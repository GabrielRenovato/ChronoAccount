import { Component, signal, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';

import { RouteMeta } from '@analogjs/router';
import { HttpErrorResponse } from '@angular/common/http';



import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { FloatLabelModule } from 'primeng/floatlabel';
import { DividerModule } from 'primeng/divider';
import { CheckboxModule } from 'primeng/checkbox';
import { AuthResponse, AuthService } from '../../shared/services/auth.service';
import { LoginComponent } from '../components/@auth/login/login';
import { RegistroComponent } from '../components/@auth/registro/registro';


export const routeMeta: RouteMeta = {
  title: 'ChronoAccount - Autenticação'
};


@Component({
  selector: 'app-auth',
  imports: [
    ReactiveFormsModule,
    CardModule,
    InputTextModule,
    PasswordModule,
    ButtonModule,
    MessageModule,
    FloatLabelModule,
    DividerModule,
    CheckboxModule,
    LoginComponent,
    RegistroComponent
  ],
  templateUrl: './_auth.html',
  styles: ``
})
export default class AuthPageComponent {
  isLoginMode = signal(true);

  toggleMode() {
    this.isLoginMode.set(!this.isLoginMode());
  }
}
