import { Injectable } from '@angular/core';
import { jwtDecode } from 'jwt-decode';
import { User } from '../entities/user';

@Injectable({ providedIn: 'root' })
export class WebStorageService {
  getTokenExpiry(): number | null {
    try {
      return jwtDecode(this.getSession('jwtResponse')?.token || '').exp ?? null;
    } catch {
      return null;
    }
  }
  // Compatibility for pages using the previous User shape; identity comes from /users/me.
  getUserFormToken(): User | null {
    const user = this.getSession('jwtResponse')?.user;
    return user
      ? {
          uid: user.id,
          username: user.username,
          authorities: user.role?.type === 'admin' ? 'ADMIN' : 'USER',
        }
      : null;
  }
  getLocal(key: string): any {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null');
    } catch {
      return null;
    }
  }
  setLocal(key: string, value: unknown): void {
    localStorage.setItem(key, JSON.stringify(value));
  }
  remove(key: string): void {
    localStorage.removeItem(key);
  }
  clear(): void {
    localStorage.clear();
  }
  getSession(key: string): any {
    try {
      return JSON.parse(sessionStorage.getItem(key) || 'null');
    } catch {
      return null;
    }
  }
  setSession(key: string, value: unknown): void {
    sessionStorage.setItem(key, JSON.stringify(value));
  }
  removeSession(key: string): void {
    sessionStorage.removeItem(key);
  }
  clearSession(): void {
    this.removeSession('jwtResponse');
  }
}
