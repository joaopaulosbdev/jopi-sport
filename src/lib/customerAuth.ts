import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirebaseApp } from './firebase';

export function getCustomerAuth() {
  const app = getFirebaseApp();
  if (!app) return null;
  const customerApp = getApps().some(existing => existing.name === 'customers')
    ? getApp('customers')
    : initializeApp(app.options, 'customers');
  const auth = getAuth(customerApp);
  auth.languageCode = 'pt-BR';
  return auth;
}

export function formatCustomerPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits ? '(' + digits : '';
  const number = digits.slice(2);
  const prefixLength = digits.length === 11 ? 5 : 4;
  const prefix = number.slice(0, prefixLength);
  const suffix = number.slice(prefixLength);
  return '(' + digits.slice(0, 2) + ') ' + prefix + (suffix ? '-' + suffix : '');
}
