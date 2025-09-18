export interface AccountLabel {
  text: string;
}

export interface Account {
  id: string;
  labels: AccountLabel[];
  accountType: 'LDAP' | 'LOCAL';
  login: string;
  password: string | null;
}

export interface AccountForm {
  labels: string;
  accountType: 'LDAP' | 'LOCAL';
  login: string;
  password: string;
}