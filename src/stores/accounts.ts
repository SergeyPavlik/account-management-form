import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Account, AccountLabel } from '@/types';

export const useAccountsStore = defineStore('accounts', () => {
  const accounts = ref<Account[]>([]);

  // Загрузка из localStorage
  const loadAccounts = () => {
    const saved = localStorage.getItem('accounts');
    if (saved) {
      accounts.value = JSON.parse(saved);
    }
  };

  // Сохранение в localStorage
  const saveAccounts = () => {
    localStorage.setItem('accounts', JSON.stringify(accounts.value));
  };

  // Добавление аккаунта
  const addAccount = (account: Omit<Account, 'id'>) => {
    const newAccount: Account = {
      ...account,
      id: Date.now().toString()
    };
    accounts.value.push(newAccount);
    saveAccounts();
  };

  // Обновление аккаунта
  const updateAccount = (id: string, updates: Partial<Account>) => {
    const index = accounts.value.findIndex(acc => acc.id === id);
    if (index !== -1) {
      accounts.value[index] = { ...accounts.value[index], ...updates };
      saveAccounts();
    }
  };

  // Удаление аккаунта
  const removeAccount = (id: string) => {
    accounts.value = accounts.value.filter(acc => acc.id !== id);
    saveAccounts();
  };

  // Преобразование меток из строки в массив
  const parseLabels = (labelsString: string): AccountLabel[] => {
    if (!labelsString.trim()) return [];
    
    return labelsString
      .split(';')
      .map(label => label.trim())
      .filter(label => label.length > 0)
      .map(label => ({ text: label }));
  };

  // Преобразование меток из массива в строку
  const formatLabels = (labels: AccountLabel[]): string => {
    return labels.map(label => label.text).join('; ');
  };

  // Валидация аккаунта
  const validateAccount = (account: Partial<Account>): boolean => {
    if (!account.login || account.login.trim().length === 0) return false;
    if (account.login.length > 100) return false;
    
    if (account.accountType === 'LOCAL') {
      if (!account.password || account.password.length === 0) return false;
      if (account.password.length > 100) return false;
    }
    
    return true;
  };

  return {
    accounts: computed(() => accounts.value),
    loadAccounts,
    addAccount,
    updateAccount,
    removeAccount,
    parseLabels,
    formatLabels,
    validateAccount
  };
});