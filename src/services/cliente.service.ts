import api from './api';
import type {
  Cliente,
  ClienteCreateData,
  ClienteUpdateData,
  ConexionCliente,
  ConexionClienteCreateData,
  ConexionClienteUpdateData,
  PaginatedClientesResponse,
} from '../types/cliente.types';

const BASE_URL = '/clientes';

export const getClientes = async (params: {
  page?: number;
  limit?: number;
  ruc?: string;
  razon_social?: string;
  es_activo?: '' | 'true' | 'false';
}): Promise<PaginatedClientesResponse> => {
  try {
    // Importante: NO enviar strings vacíos para evitar 422 (FastAPI valida tipos en query params)
    const searchParams = new URLSearchParams();
    searchParams.set('page', String(params.page ?? 1));
    searchParams.set('limit', String(params.limit ?? 10));

    const ruc = params.ruc?.trim();
    if (ruc) searchParams.set('ruc', ruc);

    const razonSocial = params.razon_social?.trim();
    if (razonSocial) searchParams.set('razon_social', razonSocial);

    if (params.es_activo === 'true' || params.es_activo === 'false') {
      searchParams.set('es_activo', params.es_activo);
    }

    const response = await api.get<PaginatedClientesResponse>(`${BASE_URL}/`, {
      params: searchParams,
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getClienteById = async (clienteId: number): Promise<Cliente & { conexiones?: ConexionCliente[] }> => {
  try {
    const response = await api.get<Cliente & { conexiones?: ConexionCliente[] }>(`${BASE_URL}/${clienteId}/`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const createCliente = async (data: ClienteCreateData): Promise<Cliente> => {
  try {
    const response = await api.post<Cliente>(`${BASE_URL}/`, data);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateCliente = async (clienteId: number, data: ClienteUpdateData): Promise<Cliente> => {
  try {
    const response = await api.put<Cliente>(`${BASE_URL}/${clienteId}/`, data);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const deleteCliente = async (clienteId: number): Promise<{ message?: string }> => {
  try {
    const response = await api.delete<{ message?: string }>(`${BASE_URL}/${clienteId}/`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

// --- Conexiones del cliente ---
export const getClienteConexiones = async (clienteId: number): Promise<ConexionCliente[]> => {
  try {
    const response = await api.get<ConexionCliente[]>(`${BASE_URL}/${clienteId}/conexiones`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const createClienteConexion = async (
  clienteId: number,
  data: ConexionClienteCreateData
): Promise<ConexionCliente> => {
  try {
    const response = await api.post<ConexionCliente>(`${BASE_URL}/${clienteId}/conexiones`, data);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateClienteConexion = async (
  clienteId: number,
  conexionId: number,
  data: ConexionClienteUpdateData
): Promise<ConexionCliente> => {
  try {
    const response = await api.put<ConexionCliente>(`${BASE_URL}/${clienteId}/conexiones/${conexionId}`, data);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const deleteClienteConexion = async (
  clienteId: number,
  conexionId: number
): Promise<{ message?: string }> => {
  try {
    const response = await api.delete<{ message?: string }>(
      `${BASE_URL}/${clienteId}/conexiones/${conexionId}`
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

