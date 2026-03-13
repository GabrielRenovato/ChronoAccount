import { Component, inject, OnInit, signal, PLATFORM_ID } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { isPlatformBrowser, CommonModule } from '@angular/common';
import { AuthService } from './shared/services/auth.service';


@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule],
  template: `
    @if (isBrowser()) {
       <router-outlet />
    } @else {
       <div class="flex h-screen w-screen items-center justify-center bg-slate-950 text-white">
          <i class="pi pi-spin pi-spinner text-4xl"></i>
       </div>
    }
  `
})
export class App implements OnInit {
  private auth = inject(AuthService);
  private platformId = inject(PLATFORM_ID);
  isBrowser = signal(false);
  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      this.auth.init();
      this.isBrowser.set(true);
    }
  }
}
