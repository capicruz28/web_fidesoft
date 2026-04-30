export type ClienteId = number;

export interface Cliente {
  // Backend podría usar `id` o `cliente_id`
  id?: number;
  cliente_id?: number;

  ruc: string;
  razon_social: string;
  representante?: string | null;
  direccion?: string | null;
  telefono?: string | null;
  correo?: string | null;
  logo_url?: string | null;
  es_activo: boolean;
}

export interface ClienteCreateData {
  ruc: string;
  razon_social: string;
  representante?: string | null;
  direccion?: string | null;
  telefono?: string | null;
  correo?: string | null;
  logo_url?: string | null;
  es_activo: boolean;
}

export type ClienteUpdateData = Partial<ClienteCreateData>;

export interface PaginatedClientesResponse {
  clientes: Cliente[];
  total_clientes: number;
  pagina_actual: number;
  total_paginas: number;
}

export type EntornoConexion = 'produccion' | 'desarrollo' | 'pruebas';

export interface ConexionCliente {
  // Backend podría usar `id` o `conexion_id` o `con_id`
  id?: number;
  conexion_id?: number;
  con_id?: number;

  nombre: string;
  aplicacion_id: number;
  aplicacion_nombre?: string | null;
  entorno: EntornoConexion;
  base_url: string;
  descripcion?: string | null;
  es_principal: boolean;
  es_activo: boolean;
}

export interface ConexionClienteCreateData {
  nombre: string;
  aplicacion_id: number;
  entorno: EntornoConexion;
  base_url: string;
  descripcion?: string | null;
  es_principal: boolean;
  es_activo: boolean;
}

export type ConexionClienteUpdateData = Partial<ConexionClienteCreateData>;

export const getClienteId = (c: Pick<Cliente, 'id' | 'cliente_id'>): number => {
  return (c.cliente_id ?? c.id ?? 0) as number;
};

export const getConexionId = (c: Pick<ConexionCliente, 'id' | 'conexion_id' | 'con_id'>): number => {
  return (c.con_id ?? c.conexion_id ?? c.id ?? 0) as number;
};

