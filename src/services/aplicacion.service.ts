import api from './api';
import type { Aplicacion, AplicacionCreateData, AplicacionUpdateData } from '../types/aplicacion.types';

const BASE_URL = '/aplicaciones';

export const getAplicaciones = async (): Promise<Aplicacion[]> => {
  try {
    const response = await api.get<Aplicacion[]>(`${BASE_URL}/`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getAplicacionById = async (id: number): Promise<Aplicacion> => {
  try {
    const response = await api.get<Aplicacion>(`${BASE_URL}/${id}/`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const createAplicacion = async (data: AplicacionCreateData): Promise<Aplicacion> => {
  try {
    const response = await api.post<Aplicacion>(`${BASE_URL}/`, data);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateAplicacion = async (id: number, data: AplicacionUpdateData): Promise<Aplicacion> => {
  try {
    const response = await api.put<Aplicacion>(`${BASE_URL}/${id}/`, data);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const deleteAplicacion = async (id: number): Promise<{ message?: string }> => {
  try {
    const response = await api.delete<{ message?: string }>(`${BASE_URL}/${id}/`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

