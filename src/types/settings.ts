export interface SystemSetting {
  [key: string]: unknown;
  key: string;
  value: unknown;
  description: string | null;
  updated_by: string | null;
  updated_at: string;
}

export interface SettingDefinition {
  key: string;
  label: string;
  description: string;
  valueType: 'boolean' | 'number' | 'text';
}
