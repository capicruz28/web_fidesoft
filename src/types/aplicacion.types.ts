export interface Aplicacion {
  // Backend podría usar `id` o `aplicacion_id`
  id?: number;
  aplicacion_id?: number;

  nombre: string;
  codigo: string;
  descripcion?: string | null;
  es_activo: boolean;
}

export interface AplicacionCreateData {
  nombre: string;
  codigo: string;
  descripcion?: string | null;
  es_activo: boolean;
}

export type AplicacionUpdateData = Partial<AplicacionCreateData>;

export const getAplicacionId = (a: Pick<Aplicacion, 'id' | 'aplicacion_id'>): number => {
  return (a.aplicacion_id ?? a.id ?? 0) as number;
};

