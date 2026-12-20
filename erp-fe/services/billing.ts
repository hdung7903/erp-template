'use client';

import { apiDownload, apiFetch } from '@/lib/api-client';
import type { Require, Schemas } from '@/types/api';

export type ClientDto = Require<Schemas['ClientDto'], 'id' | 'name' | 'contractCount'>;

export type ClientRequest = Schemas['ClientRequest'];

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

/** `rateToVnd` is VND per 1 unit of `currency`. */
export type ExchangeRateDto = Require<Schemas['ExchangeRateDto'], 'id' | 'currency' | 'rateDate' | 'rateToVnd'>;

export type ExchangeRateRequest = Schemas['ExchangeRateRequest'];

/** Money columns can be null when the contract has no fixed value or a rate is missing. */
export type ProfitabilityDto = Omit<
  Require<
    Schemas['ProfitabilityDto'],
    'currency' | 'rateMissing' | 'projectId' | 'projectKey' | 'projectName' | 'clientName' | 'contractType' | 'hours' | 'cost'
  >,
  'rateWarning' | 'contractValue' | 'revenue' | 'outstanding' | 'margin' | 'marginPercent'
> & {
  rateWarning?: string | null;
  contractValue?: number | null;
  revenue?: number | null;
  outstanding?: number | null;
  margin?: number | null;
  marginPercent?: number | null;
};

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
