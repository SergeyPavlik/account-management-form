<template>
  <div class="account-form">
    <div class="form-header">
      <h2>Учетные записи</h2>
      <button class="btn btn-primary" @click="addNewAccount">
        + Добавить учетную запись
      </button>
    </div>

    <div class="accounts-list">
      <div 
        v-for="(account, index) in accounts" 
        :key="account.id"
        class="account-item"
        :class="{ 'has-error': errors[account.id] }"
      >
        <div class="account-header">
          <h3>Учетная запись {{ index + 1 }}</h3>
          <button class="btn btn-danger" @click="removeAccount(account.id)">
            Удалить
          </button>
        </div>

        <div class="account-fields">
          <!-- Метка -->
          <div class="form-group" :class="{ 'has-error': getFieldError(account.id, 'labels') }">
            <label>Метка</label>
            <input
              v-model="account.labelsString"
              placeholder="Введите метки через ;"
              :maxlength="50"
              @blur="updateAccount(account)"
              class="form-input"
            />
            <div class="input-hint">
              Необязательное поле. Максимум 50 символов. Разделяйте метки через ;
              <span class="char-count">{{ account.labelsString.length }}/50</span>
            </div>
            <div v-if="getFieldError(account.id, 'labels')" class="error-message">
              {{ getFieldError(account.id, 'labels') }}
            </div>
          </div>

          <!-- Тип записи -->
          <div class="form-group" :class="{ 'has-error': getFieldError(account.id, 'accountType') }">
            <label>Тип записи</label>
            <select
              v-model="account.accountType"
              @change="handleTypeChange(account)"
              class="form-select"
            >
              <option value="LDAP">LDAP</option>
              <option value="LOCAL">Локальная</option>
            </select>
            <div v-if="getFieldError(account.id, 'accountType')" class="error-message">
              {{ getFieldError(account.id, 'accountType') }}
            </div>
          </div>

          <!-- Логин -->
          <div class="form-group" :class="{ 'has-error': getFieldError(account.id, 'login') }">
            <label>Логин <span class="required">*</span></label>
            <input
              v-model="account.login"
              placeholder="Введите логин"
              :maxlength="100"
              @blur="updateAccount(account)"
              class="form-input"
            />
            <div class="input-hint">
              Обязательное поле. Максимум 100 символов.
              <span class="char-count">{{ account.login.length }}/100</span>
            </div>
            <div v-if="getFieldError(account.id, 'login')" class="error-message">
              {{ getFieldError(account.id, 'login') }}
            </div>
          </div>

          <!-- Пароль (только для локальных) -->
          <div 
            v-if="account.accountType === 'LOCAL'" 
            class="form-group" 
            :class="{ 'has-error': getFieldError(account.id, 'password') }"
          >
            <label>Пароль <span class="required">*</span></label>
            <input
              v-model="account.password"
              type="password"
              placeholder="Введите пароль"
              :maxlength="100"
              @blur="updateAccount(account)"
              class="form-input"
            />
            <div class="input-hint">
              Обязательное поле. Максимум 100 символов.
              <span class="char-count">{{ account.password.length }}/100</span>
            </div>
            <div v-if="getFieldError(account.id, 'password')" class="error-message">
              {{ getFieldError(account.id, 'password') }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Toast уведомление -->
    <div v-if="showToast" class="toast toast-success">
      {{ toastMessage }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useAccountsStore } from '@/stores/accounts';
import type { Account } from '@/types';

const accountsStore = useAccountsStore();

interface AccountWithStringLabels extends Omit<Account, 'labels'> {
  labelsString: string;
  password: string;
}

interface ValidationErrors {
  [accountId: string]: {
    labels?: string;
    accountType?: string;
    login?: string;
    password?: string;
  };
}

const errors = ref<ValidationErrors>({});
const showToast = ref(false);
const toastMessage = ref('');

const showNotification = (message: string) => {
  toastMessage.value = message;
  showToast.value = true;
  setTimeout(() => {
    showToast.value = false;
  }, 3000);
};

const accounts = computed(() => {
  return accountsStore.accounts.map(acc => ({
    ...acc,
    labelsString: accountsStore.formatLabels(acc.labels),
    password: acc.password || ''
  }));
});

const addNewAccount = () => {
  const newAccount = {
    labels: [],
    accountType: 'LOCAL' as const,
    login: '',
    password: null
  };
  
  accountsStore.addAccount(newAccount);
};

const removeAccount = (id: string) => {
  accountsStore.removeAccount(id);
  delete errors.value[id];
};

const updateAccount = (account: AccountWithStringLabels) => {
  const labels = accountsStore.parseLabels(account.labelsString);
  
  const validationErrors: ValidationErrors[string] = {};
  
  if (account.labelsString.length > 50) {
    validationErrors.labels = 'Максимум 50 символов';
  }
  
  if (!account.login.trim()) {
    validationErrors.login = 'Логин обязателен для заполнения';
  } else if (account.login.length > 100) {
    validationErrors.login = 'Максимум 100 символов';
  }
  
  if (account.accountType === 'LOCAL') {
    if (!account.password) {
      validationErrors.password = 'Пароль обязателен для локальных записей';
    } else if (account.password.length > 100) {
      validationErrors.password = 'Максимум 100 символов';
    }
  }
  
  if (Object.keys(validationErrors).length > 0) {
    errors.value[account.id] = validationErrors;
    return;
  }
  
  delete errors.value[account.id];
  
  accountsStore.updateAccount(account.id, {
    labels,
    accountType: account.accountType,
    login: account.login,
    password: account.accountType === 'LOCAL' ? account.password : null
  });
  
  showNotification('Учетная запись сохранена');
};

const handleTypeChange = (account: AccountWithStringLabels) => {
  if (account.accountType === 'LDAP') {
    account.password = '';
  }
  updateAccount(account);
};

const getFieldError = (accountId: string, field: string): string => {
  const accountErrors = errors.value[accountId];
  if (!accountErrors) return '';
  
  // Исправление ошибки TypeScript
  return (accountErrors as Record<string, string>)[field] || '';
};

onMounted(() => {
  accountsStore.loadAccounts();
});
</script>

<style scoped>
.account-form {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.form-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  flex-wrap: wrap;
  gap: 15px;
}

.form-header h2 {
  margin: 0;
  color: #333;
}

.accounts-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.account-item {
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 20px;
  background: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.account-item.has-error {
  border-color: #dc3545;
}

.account-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid #f0f0f0;
}

.account-header h3 {
  margin: 0;
  color: #555;
}

.account-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

@media (max-width: 768px) {
  .account-fields {
    grid-template-columns: 1fr;
  }
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
  color: #333;
}

.required {
  color: #dc3545;
}

.form-input,
.form-select {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 0.2s;
}

.form-input:focus,
.form-select:focus {
  outline: none;
  border-color: #007bff;
  box-shadow: 0 0 0 2px rgba(0, 123, 255, 0.25);
}

.form-group.has-error .form-input,
.form-group.has-error .form-select {
  border-color: #dc3545;
}

.form-group.has-error .form-input:focus,
.form-group.has-error .form-select:focus {
  border-color: #dc3545;
  box-shadow: 0 0 0 2px rgba(220, 53, 69, 0.25);
}

.input-hint {
  font-size: 12px;
  color: #666;
  margin-top: 4px;
  display: flex;
  justify-content: space-between;
}

.char-count {
  color: #999;
}

.error-message {
  color: #dc3545;
  font-size: 12px;
  margin-top: 4px;
}

.btn {
  padding: 10px 16px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-primary {
  background-color: #007bff;
  color: white;
}

.btn-primary:hover {
  background-color: #0056b3;
}

.btn-danger {
  background-color: #dc3545;
  color: white;
}

.btn-danger:hover {
  background-color: #c82333;
}

.toast {
  position: fixed;
  top: 20px;
  right: 20px;
  padding: 12px 20px;
  border-radius: 6px;
  color: white;
  z-index: 1000;
  animation: slideIn 0.3s ease;
}

.toast-success {
  background-color: #28a745;
}

@keyframes slideIn {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}
</style>