import { Component, inject, output, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AuthService } from '../../../../shared/services/auth.service';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { FloatLabelModule } from 'primeng/floatlabel';
import { DividerModule } from 'primeng/divider';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    InputTextModule,
    PasswordModule,
    ButtonModule,
    MessageModule,
    FloatLabelModule,
    DividerModule
  ],
  templateUrl: './registro.html',
})
export class RegistroComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);

  toggle = output<void>();
  loading = signal(false);
  message = signal('');
  isSuccess = signal(false);

  registerForm = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  onSubmit() {
    if (this.registerForm.invalid) return;

    this.loading.set(true);
    const { name, email, password } = this.registerForm.value;

    this.authService.register(email!, password!, name!).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.message.set(res.message);
        this.isSuccess.set(res.success);

        if (res.success) {
          setTimeout(() => this.toggle.emit(), 1500);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.message.set('Erro ao criar conta');
        this.isSuccess.set(false);
      }
    });
  }
}
