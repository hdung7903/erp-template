'use client';

import { apiDownload, apiFetch } from '@/lib/api-client';

export interface ClientDto {
  id: string;
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  taxCode?: string;
  address?: string;
  contractCount: number;
}

export type ClientRequest = Omit<ClientDto, 'id' | 'contractCount'>;

export interface MilestoneDto {
  id: string;
  name: string;
  amount: number;
  dueDate?: string;
  status: 'PLANNED' | 'INVOICED' | 'PAID';
}

export interface ContractDto {
  id: string;
  clientId: string;
  clientName: string;
  projectId: string;
  projectKey: string;
  name: string;
  contractType: 'FIXED_PRICE' | 'TIME_MATERIALS';
  fixedValue?: number;
  hourlyRate?: number;
  startDate?: string;
  endDate?: string;
  status: string;
  currency?: string;
  milestones: MilestoneDto[];
}

export interface CreateContractRequest {
  clientId: string;
  projectId: string;
  name: string;
  contractType: 'FIXED_PRICE' | 'TIME_MATERIALS';
  fixedValue?: number;
  hourlyRate?: number;
  currency?: string;
  startDate?: string;
  endDate?: string;
}

export interface ExchangeRateDto {
  id: string;
  currency: string;
  rateDate: string;
  /** VND per 1 unit of currency. */
  rateToVnd: number;
}

export type ExchangeRateRequest = Omit<ExchangeRateDto, 'id'>;

export interface ProfitabilityDto {
  /** Reporting currency (VND). */
  currency: string;
  rateMissing: boolean;
  rateWarning?: string | null;
  projectId: string;
  projectKey: string;
  projectName: string;
  clientName: string;
  contractType: string;
  contractValue?: number | null;
  revenue?: number | null;
  outstanding?: number | null;
  hours: number;
  cost: number;
  margin?: number | null;
  marginPercent?: number | null;
}

const B = '/api/v1/billing';

export const billingService = {
  getClients: () => apiFetch<ClientDto[]>(`${B}/clients`, { method: 'GET' }),
  createClient: (r: ClientRequest) => apiFetch<ClientDto>(`${B}/clients`, { method: 'POST', body: JSON.stringify(r) }),
  deleteClient: (id: string) => apiFetch<void>(`${B}/clients/${id}`, { method: 'DELETE' }),

  getContracts: () => apiFetch<ContractDto[]>(`${B}/contracts`, { method: 'GET' }),
  createContract: (r: CreateContractRequest) =>
    apiFetch<ContractDto>(`${B}/contracts`, { method: 'POST', body: JSON.stringify(r) }),
  deleteContract: (id: string) => apiFetch<void>(`${B}/contracts/${id}`, { method: 'DELETE' }),

  addMilestone: (contractId: string, r: { name: string; amount: number; dueDate?: string }) =>
    apiFetch<ContractDto>(`${B}/contracts/${contractId}/milestones`, { method: 'POST', body: JSON.stringify(r) }),
  setMilestoneStatus: (id: string, status: string) =>
    apiFetch<void>(`${B}/milestones/${id}/status`, { method: 'PATCH', params: { status } }),
  downloadInvoice: (id: string) => apiDownload(`${B}/milestones/${id}/invoice.pdf`, 'invoice.pdf'),
  deleteMilestone: (id: string) => apiFetch<void>(`${B}/milestones/${id}`, { method: 'DELETE' }),

  getExchangeRates: () => apiFetch<ExchangeRateDto[]>(`${B}/exchange-rates`, { method: 'GET' }),
  createExchangeRate: (r: ExchangeRateRequest) =>
    apiFetch<ExchangeRateDto>(`${B}/exchange-rates`, { method: 'POST', body: JSON.stringify(r) }),
  deleteExchangeRate: (id: string) => apiFetch<void>(`${B}/exchange-rates/${id}`, { method: 'DELETE' }),

  getProfitability: () => apiFetch<ProfitabilityDto[]>(`${B}/profitability`, { method: 'GET' }),
};
