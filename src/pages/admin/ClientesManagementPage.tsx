import React, { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Loader, Edit3, Trash2, Plus, Search, EyeOff, Key } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/error.service';
import {
  createCliente,
  createClienteConexion,
  deleteCliente,
  deleteClienteConexion,
  getClienteConexiones,
  getClientes,
  updateCliente,
  updateClienteConexion,
} from '../../services/cliente.service';
import { getAplicaciones } from '../../services/aplicacion.service';
import type { Aplicacion } from '../../types/aplicacion.types';
import type {
  Cliente,
  ClienteCreateData,
  ClienteUpdateData,
  ConexionCliente,
  ConexionClienteCreateData,
  ConexionClienteUpdateData,
  EntornoConexion,
  PaginatedClientesResponse,
} from '../../types/cliente.types';
import { getClienteId, getConexionId } from '../../types/cliente.types';

function useDebounce(value: string, delay: number): string {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

type FormErrors = { [key: string]: string | undefined };

const initialClienteForm: ClienteCreateData = {
  razon_social: '',
  ruc: '',
  representante: '',
  direccion: '',
  telefono: '',
  correo: '',
  logo_url: '',
  es_activo: true,
};

const initialConexionForm: ConexionClienteCreateData = {
  nombre: '',
  aplicacion_id: 0,
  entorno: 'produccion',
  base_url: '',
  descripcion: '',
  es_principal: false,
  es_activo: true,
};

const ClientesManagementPage: React.FC = () => {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalClientes, setTotalClientes] = useState(0);
  const limitPerPage = 10;

  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  const [activeFilter, setActiveFilter] = useState<'' | 'true' | 'false'>('');

  // Modal crear/editar cliente
  const [isClienteModalOpen, setIsClienteModalOpen] = useState(false);
  const [clienteModalMode, setClienteModalMode] = useState<'create' | 'edit'>('create');
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null);
  const [clienteForm, setClienteForm] = useState<ClienteCreateData>(initialClienteForm);
  const [clienteFormErrors, setClienteFormErrors] = useState<FormErrors>({});
  const [isSubmittingCliente, setIsSubmittingCliente] = useState(false);

  // Confirmación delete cliente
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [deletingCliente, setDeletingCliente] = useState<Cliente | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Conexiones modal
  const [isConexionesOpen, setIsConexionesOpen] = useState(false);
  const [conexionesCliente, setConexionesCliente] = useState<Cliente | null>(null);
  const [conexiones, setConexiones] = useState<ConexionCliente[]>([]);
  const [isLoadingConexiones, setIsLoadingConexiones] = useState(false);
  const [apps, setApps] = useState<Aplicacion[]>([]);
  const [isLoadingApps, setIsLoadingApps] = useState(false);

  // Modal crear/editar conexión
  const [isConexionModalOpen, setIsConexionModalOpen] = useState(false);
  const [conexionModalMode, setConexionModalMode] = useState<'create' | 'edit'>('create');
  const [editingConexion, setEditingConexion] = useState<ConexionCliente | null>(null);
  const [conexionForm, setConexionForm] = useState<ConexionClienteCreateData>(initialConexionForm);
  const [conexionFormErrors, setConexionFormErrors] = useState<FormErrors>({});
  const [isSubmittingConexion, setIsSubmittingConexion] = useState(false);

  const entornoOptions: Array<{ value: EntornoConexion; label: string }> = useMemo(
    () => [
      { value: 'produccion', label: 'Producción' },
      { value: 'desarrollo', label: 'Desarrollo' },
      { value: 'pruebas', label: 'Pruebas' },
    ],
    []
  );

  const fetchClientes = useCallback(
    async (page: number, search: string, es_activo: '' | 'true' | 'false') => {
      setIsLoading(true);
      setError(null);
      try {
        // Search se aplica a ambos: ruc y razon_social (backend filtra por campos separados)
        const data: PaginatedClientesResponse = await getClientes({
          page,
          limit: limitPerPage,
          ruc: search,
          razon_social: search,
          es_activo,
        });
        setClientes(data.clientes || []);
        setTotalPages(data.total_paginas || 1);
        setTotalClientes(data.total_clientes || 0);
        setCurrentPage(data.pagina_actual || page);
      } catch (err) {
        console.error('Error fetching clientes:', err);
        const errorData = getErrorMessage(err);
        setError(errorData.message || 'Ocurrió un error al cargar los clientes.');
        setClientes([]);
        setTotalPages(1);
        setTotalClientes(0);
      } finally {
        setIsLoading(false);
      }
    },
    [limitPerPage]
  );

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    const shouldResetPage = debouncedSearchTerm !== searchTerm;
    if (shouldResetPage) {
      setCurrentPage(1);
      fetchClientes(1, debouncedSearchTerm, activeFilter);
    } else {
      fetchClientes(currentPage, debouncedSearchTerm, activeFilter);
    }
  }, [authLoading, isAuthenticated, debouncedSearchTerm, searchTerm, currentPage, activeFilter, fetchClientes]);

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value);
  const handlePreviousPage = () => currentPage > 1 && setCurrentPage((p) => p - 1);
  const handleNextPage = () => currentPage < totalPages && setCurrentPage((p) => p + 1);

  const handleActiveFilterChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value as '' | 'true' | 'false';
    setActiveFilter(val);
    setCurrentPage(1);
  };

  // --- Cliente modal handlers ---
  const handleOpenCreateCliente = () => {
    setClienteModalMode('create');
    setEditingCliente(null);
    setClienteForm(initialClienteForm);
    setClienteFormErrors({});
    setIsClienteModalOpen(true);
  };

  const handleOpenEditCliente = (cliente: Cliente) => {
    setClienteModalMode('edit');
    setEditingCliente(cliente);
    setClienteForm({
      razon_social: cliente.razon_social || '',
      ruc: cliente.ruc || '',
      representante: cliente.representante || '',
      direccion: cliente.direccion || '',
      telefono: cliente.telefono || '',
      correo: cliente.correo || '',
      logo_url: cliente.logo_url || '',
      es_activo: cliente.es_activo,
    });
    setClienteFormErrors({});
    setIsClienteModalOpen(true);
  };

  const handleCloseClienteModal = () => {
    if (!isSubmittingCliente) setIsClienteModalOpen(false);
  };

  const handleClienteFormChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    const isCheckbox = type === 'checkbox';
    const val = isCheckbox ? (e.target as HTMLInputElement).checked : value;
    setClienteForm((prev) => ({ ...prev, [name]: val }));
    if (clienteFormErrors[name]) setClienteFormErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validateClienteForm = (): boolean => {
    const errors: FormErrors = {};
    let isValid = true;
    if (!clienteForm.razon_social.trim()) {
      errors.razon_social = 'Razón Social requerida.';
      isValid = false;
    }
    if (!clienteForm.ruc.trim()) {
      errors.ruc = 'RUC requerido.';
      isValid = false;
    }
    setClienteFormErrors(errors);
    return isValid;
  };

  const handleSubmitCliente = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateClienteForm()) return;

    setIsSubmittingCliente(true);
    try {
      const payload: ClienteCreateData | ClienteUpdateData = {
        razon_social: clienteForm.razon_social.trim(),
        ruc: clienteForm.ruc.trim(),
        representante: clienteForm.representante?.trim() || null,
        direccion: clienteForm.direccion?.trim() || null,
        telefono: clienteForm.telefono?.trim() || null,
        correo: clienteForm.correo?.trim() || null,
        logo_url: clienteForm.logo_url?.trim() || null,
        es_activo: clienteForm.es_activo,
      };

      if (clienteModalMode === 'create') {
        await createCliente(payload as ClienteCreateData);
        toast.success('Cliente creado exitosamente.');
        handleCloseClienteModal();
        setSearchTerm('');
        setCurrentPage(1);
        fetchClientes(1, '', activeFilter);
      } else if (clienteModalMode === 'edit' && editingCliente) {
        const id = getClienteId(editingCliente);
        await updateCliente(id, payload as ClienteUpdateData);
        toast.success('Cliente actualizado exitosamente.');
        handleCloseClienteModal();
        fetchClientes(currentPage, debouncedSearchTerm, activeFilter);
      }
    } catch (err) {
      console.error('Error saving cliente:', err);
      const errorData = getErrorMessage(err);
      toast.error(errorData.message || 'Error al guardar cliente.');
    } finally {
      setIsSubmittingCliente(false);
    }
  };

  // --- Delete cliente handlers ---
  const handleOpenDeleteConfirm = (cliente: Cliente) => {
    setDeletingCliente(cliente);
    setIsDeleteConfirmOpen(true);
  };
  const handleCloseDeleteConfirm = () => {
    if (!isDeleting) setIsDeleteConfirmOpen(false);
    setDeletingCliente(null);
  };
  const handleConfirmDelete = async () => {
    if (!deletingCliente) return;
    setIsDeleting(true);
    try {
      await deleteCliente(getClienteId(deletingCliente));
      toast.success('Cliente eliminado/desactivado exitosamente.');
      handleCloseDeleteConfirm();
      fetchClientes(currentPage, debouncedSearchTerm, activeFilter);
    } catch (err) {
      console.error('Error deleting cliente:', err);
      const errorData = getErrorMessage(err);
      toast.error(errorData.message || 'Error al eliminar cliente.');
    } finally {
      setIsDeleting(false);
    }
  };

  // --- Conexiones handlers ---
  const fetchApps = useCallback(async () => {
    setIsLoadingApps(true);
    try {
      const data = await getAplicaciones();
      setApps(data || []);
    } catch (err) {
      console.error('Error fetching aplicaciones:', err);
      toast.error(getErrorMessage(err).message || 'Error al cargar aplicaciones.');
      setApps([]);
    } finally {
      setIsLoadingApps(false);
    }
  }, []);

  const fetchConexiones = useCallback(async (clienteId: number) => {
    setIsLoadingConexiones(true);
    try {
      const data = await getClienteConexiones(clienteId);
      setConexiones(data || []);
    } catch (err) {
      console.error('Error fetching conexiones:', err);
      toast.error(getErrorMessage(err).message || 'Error al cargar conexiones.');
      setConexiones([]);
    } finally {
      setIsLoadingConexiones(false);
    }
  }, []);

  const handleOpenConexiones = async (cliente: Cliente) => {
    setConexionesCliente(cliente);
    setIsConexionesOpen(true);
    const clienteId = getClienteId(cliente);
    fetchConexiones(clienteId);
    if (apps.length === 0) {
      fetchApps();
    }
  };

  const handleCloseConexiones = () => {
    if (isSubmittingConexion) return;
    setIsConexionesOpen(false);
    setConexionesCliente(null);
    setConexiones([]);
    setIsConexionModalOpen(false);
    setEditingConexion(null);
    setConexionForm(initialConexionForm);
    setConexionFormErrors({});
  };

  const appNameById = useMemo(() => {
    const map = new Map<number, string>();
    for (const a of apps) {
      const id = (a.aplicacion_id ?? a.id ?? 0) as number;
      if (id) map.set(id, a.nombre);
    }
    return map;
  }, [apps]);

  // --- Conexión modal handlers ---
  const handleOpenCreateConexion = () => {
    setConexionModalMode('create');
    setEditingConexion(null);
    setConexionForm({
      ...initialConexionForm,
      aplicacion_id: apps.length === 1 ? ((apps[0].aplicacion_id ?? apps[0].id ?? 0) as number) : 0,
    });
    setConexionFormErrors({});
    setIsConexionModalOpen(true);
  };

  const handleOpenEditConexion = (conexion: ConexionCliente) => {
    setConexionModalMode('edit');
    setEditingConexion(conexion);
    setConexionForm({
      nombre: conexion.nombre || '',
      aplicacion_id: conexion.aplicacion_id || 0,
      entorno: conexion.entorno || 'produccion',
      base_url: conexion.base_url || '',
      descripcion: conexion.descripcion || '',
      es_principal: conexion.es_principal,
      es_activo: conexion.es_activo,
    });
    setConexionFormErrors({});
    setIsConexionModalOpen(true);
  };

  const handleCloseConexionModal = () => {
    if (!isSubmittingConexion) setIsConexionModalOpen(false);
  };

  const handleConexionFormChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const isCheckbox = type === 'checkbox';
    const val = isCheckbox ? (e.target as HTMLInputElement).checked : value;
    setConexionForm((prev) => ({
      ...prev,
      [name]: name === 'aplicacion_id' ? Number(val) : val,
    }));
    if (conexionFormErrors[name]) setConexionFormErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validateConexionForm = (): boolean => {
    const errors: FormErrors = {};
    let isValid = true;
    if (!conexionForm.nombre.trim()) {
      errors.nombre = 'Nombre requerido.';
      isValid = false;
    }
    if (!conexionForm.aplicacion_id) {
      errors.aplicacion_id = 'Aplicación requerida.';
      isValid = false;
    }
    if (!conexionForm.base_url.trim()) {
      errors.base_url = 'Base URL requerida.';
      isValid = false;
    }
    setConexionFormErrors(errors);
    return isValid;
  };

  const handleSubmitConexion = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!conexionesCliente) return;
    if (!validateConexionForm()) return;

    setIsSubmittingConexion(true);
    try {
      const clienteId = getClienteId(conexionesCliente);
      const payload: ConexionClienteCreateData | ConexionClienteUpdateData = {
        nombre: conexionForm.nombre.trim(),
        aplicacion_id: conexionForm.aplicacion_id,
        entorno: conexionForm.entorno,
        base_url: conexionForm.base_url.trim(),
        descripcion: conexionForm.descripcion?.trim() || null,
        es_principal: !!conexionForm.es_principal,
        es_activo: !!conexionForm.es_activo,
      };

      if (conexionModalMode === 'create') {
        await createClienteConexion(clienteId, payload as ConexionClienteCreateData);
        toast.success('Conexión creada exitosamente.');
        handleCloseConexionModal();
        fetchConexiones(clienteId);
      } else if (conexionModalMode === 'edit' && editingConexion) {
        await updateClienteConexion(clienteId, getConexionId(editingConexion), payload as ConexionClienteUpdateData);
        toast.success('Conexión actualizada exitosamente.');
        handleCloseConexionModal();
        fetchConexiones(clienteId);
      }
    } catch (err) {
      console.error('Error saving conexion:', err);
      toast.error(getErrorMessage(err).message || 'Error al guardar conexión.');
    } finally {
      setIsSubmittingConexion(false);
    }
  };

  const handleDeactivateConexion = async (conexion: ConexionCliente) => {
    if (!conexionesCliente) return;
    const clienteId = getClienteId(conexionesCliente);
    try {
      await deleteClienteConexion(clienteId, getConexionId(conexion));
      toast.success('Conexión desactivada.');
      fetchConexiones(clienteId);
    } catch (err) {
      console.error('Error deactivating conexion:', err);
      toast.error(getErrorMessage(err).message || 'Error al desactivar conexión.');
    }
  };

  return (
    <div className="w-full">
      {/* Barra de Búsqueda y Acciones */}
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex w-full sm:w-2/3 gap-3">
          <div className="relative w-full sm:w-1/2">
            <input
              type="text"
              placeholder="Buscar por RUC o razón social..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="pl-10 pr-3 py-2 w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          </div>
          <div className="w-full sm:w-1/2">
            <select
              value={activeFilter}
              onChange={handleActiveFilterChange}
              className="px-3 py-2 w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:text-white"
            >
              <option value="">Todos</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </select>
          </div>
        </div>

        <button
          onClick={handleOpenCreateCliente}
          className="w-full sm:w-auto px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 flex items-center justify-center gap-2"
          disabled={authLoading || !isAuthenticated}
          title={!isAuthenticated ? 'Debe iniciar sesión' : undefined}
        >
          <Plus className="h-5 w-5" />
          Crear Cliente
        </button>
      </div>

      {/* Indicadores de carga */}
      {(isLoading || authLoading) && (
        <div className="flex justify-center items-center py-10">
          <Loader className="animate-spin h-8 w-8 text-indigo-600" />
          <p className="ml-3 text-gray-500 dark:text-gray-400">
            {authLoading ? 'Verificando sesión...' : 'Cargando clientes...'}
          </p>
        </div>
      )}

      {/* Error general */}
      {error && !isLoading && !authLoading && (
        <p className="text-center text-red-600 bg-red-100 dark:bg-red-900 dark:text-red-200 p-3 rounded-md">{error}</p>
      )}

      {/* Tabla de clientes */}
      {!isLoading && !authLoading && !error && (
        <div className="overflow-x-auto shadow-md rounded-lg border border-gray-200 dark:border-gray-700">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  RUC
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  RAZÓN SOCIAL
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  REPRESENTANTE
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  TELÉFONO
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  CORREO
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  ACTIVO
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  ACCIONES
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
              {clientes.length > 0 ? (
                clientes.map((cliente) => {
                  const id = getClienteId(cliente);
                  return (
                    <tr
                      key={id}
                      className="hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                      onClick={() => handleOpenConexiones(cliente)}
                      title="Ver conexiones"
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                        {id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{cliente.ruc}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                        {cliente.razon_social}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                        {cliente.representante || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                        {cliente.telefono || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                        {cliente.correo || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            cliente.es_activo
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          }`}
                        >
                          {cliente.es_activo ? 'Sí' : 'No'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium space-x-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenConexiones(cliente);
                          }}
                          className="text-yellow-600 hover:text-yellow-900 dark:text-yellow-400 dark:hover:text-yellow-300 p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                          title="Ver / Gestionar Conexiones"
                          disabled={authLoading || !isAuthenticated}
                        >
                          <Key className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditCliente(cliente);
                          }}
                          className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                          title="Editar Cliente"
                          disabled={authLoading || !isAuthenticated}
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenDeleteConfirm(cliente);
                          }}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                          title="Eliminar Cliente"
                          disabled={authLoading || !isAuthenticated}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
                    {searchTerm ? 'No se encontraron clientes que coincidan con la búsqueda.' : 'No hay clientes para mostrar.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Paginación */}
      {!isLoading && !authLoading && !error && totalPages > 1 && (
        <div className="py-4 flex items-center justify-between border-t border-gray-200 dark:border-gray-700 mt-4">
          <div>
            <p className="text-sm text-gray-700 dark:text-gray-300">
              Mostrando <span className="font-medium">{(currentPage - 1) * limitPerPage + 1}</span> a{' '}
              <span className="font-medium">{Math.min(currentPage * limitPerPage, totalClientes)}</span> de{' '}
              <span className="font-medium">{totalClientes}</span> resultados
            </p>
          </div>
          <div>
            <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
              <button
                onClick={handlePreviousPage}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white dark:bg-gray-800 dark:border-gray-600 text-sm font-medium text-gray-500 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="sr-only">Anterior</span>
                <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
              <span className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white dark:bg-gray-800 dark:border-gray-600 text-sm font-medium text-gray-700 dark:text-gray-200">
                Página {currentPage} de {totalPages}
              </span>
              <button
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
                className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white dark:bg-gray-800 dark:border-gray-600 text-sm font-medium text-gray-500 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="sr-only">Siguiente</span>
                <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </nav>
          </div>
        </div>
      )}

      {/* Modal Crear/Editar Cliente */}
      {isClienteModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75 overflow-y-auto h-full w-full z-50 flex items-center justify-center px-4">
          <div className="relative mx-auto p-6 border w-full max-w-md shadow-lg rounded-md bg-white dark:bg-gray-800">
            <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white mb-4">
              {clienteModalMode === 'create' ? 'Crear Nuevo Cliente' : 'Editar Cliente'}
            </h3>
            <form onSubmit={handleSubmitCliente} noValidate>
              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                <div>
                  <label htmlFor="razon_social" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Razón Social <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="razon_social"
                    name="razon_social"
                    value={clienteForm.razon_social}
                    onChange={handleClienteFormChange}
                    className={`mt-1 block w-full px-3 py-2 border ${
                      clienteFormErrors.razon_social
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                        : 'border-gray-300 dark:border-gray-600 focus:border-indigo-500 focus:ring-indigo-500'
                    } rounded-md shadow-sm focus:outline-none sm:text-sm dark:bg-gray-700 dark:text-white`}
                    disabled={isSubmittingCliente}
                    required
                  />
                  {clienteFormErrors.razon_social && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{clienteFormErrors.razon_social}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="ruc" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    RUC <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="ruc"
                    name="ruc"
                    value={clienteForm.ruc}
                    onChange={handleClienteFormChange}
                    className={`mt-1 block w-full px-3 py-2 border ${
                      clienteFormErrors.ruc
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                        : 'border-gray-300 dark:border-gray-600 focus:border-indigo-500 focus:ring-indigo-500'
                    } rounded-md shadow-sm focus:outline-none sm:text-sm dark:bg-gray-700 dark:text-white`}
                    disabled={isSubmittingCliente}
                    required
                  />
                  {clienteFormErrors.ruc && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{clienteFormErrors.ruc}</p>}
                </div>

                <div>
                  <label htmlFor="representante" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Representante
                  </label>
                  <input
                    type="text"
                    id="representante"
                    name="representante"
                    value={clienteForm.representante || ''}
                    onChange={handleClienteFormChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:text-white"
                    disabled={isSubmittingCliente}
                  />
                </div>

                <div>
                  <label htmlFor="direccion" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Dirección
                  </label>
                  <input
                    type="text"
                    id="direccion"
                    name="direccion"
                    value={clienteForm.direccion || ''}
                    onChange={handleClienteFormChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:text-white"
                    disabled={isSubmittingCliente}
                  />
                </div>

                <div>
                  <label htmlFor="telefono" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Teléfono
                  </label>
                  <input
                    type="text"
                    id="telefono"
                    name="telefono"
                    value={clienteForm.telefono || ''}
                    onChange={handleClienteFormChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:text-white"
                    disabled={isSubmittingCliente}
                  />
                </div>

                <div>
                  <label htmlFor="correo" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Correo
                  </label>
                  <input
                    type="email"
                    id="correo"
                    name="correo"
                    value={clienteForm.correo || ''}
                    onChange={handleClienteFormChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:text-white"
                    disabled={isSubmittingCliente}
                  />
                </div>

                <div>
                  <label htmlFor="logo_url" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Logo URL
                  </label>
                  <input
                    type="text"
                    id="logo_url"
                    name="logo_url"
                    value={clienteForm.logo_url || ''}
                    onChange={handleClienteFormChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:text-white"
                    disabled={isSubmittingCliente}
                  />
                </div>

                <div className="flex items-center">
                  <input
                    id="es_activo"
                    name="es_activo"
                    type="checkbox"
                    checked={clienteForm.es_activo}
                    onChange={handleClienteFormChange}
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:focus:ring-indigo-600 dark:ring-offset-gray-800"
                    disabled={isSubmittingCliente}
                  />
                  <label htmlFor="es_activo" className="ml-2 block text-sm text-gray-900 dark:text-gray-300">
                    Cliente Activo
                  </label>
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={handleCloseClienteModal}
                  disabled={isSubmittingCliente}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCliente}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 flex items-center justify-center"
                >
                  {isSubmittingCliente && <Loader className="animate-spin h-4 w-4 mr-2" />}
                  {isSubmittingCliente ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmación Eliminar */}
      {isDeleteConfirmOpen && deletingCliente && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75 overflow-y-auto h-full w-full z-50 flex items-center justify-center px-4">
          <div className="relative mx-auto p-6 border w-full max-w-md shadow-lg rounded-md bg-white dark:bg-gray-800">
            <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white mb-2">Confirmar Eliminación</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              ¿Estás seguro de que deseas eliminar/desactivar el cliente <strong>{deletingCliente.razon_social}</strong>?
            </p>
            <div className="mt-6 flex justify-end space-x-3">
              <button
                type="button"
                onClick={handleCloseDeleteConfirm}
                disabled={isDeleting}
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 flex items-center justify-center"
              >
                {isDeleting && <Loader className="animate-spin h-4 w-4 mr-2" />}
                {isDeleting ? 'Eliminando...' : 'Sí, Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Conexiones */}
      {isConexionesOpen && conexionesCliente && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75 overflow-y-auto h-full w-full z-50 flex items-center justify-center px-4">
          <div className="relative mx-auto p-6 border w-full max-w-5xl shadow-lg rounded-md bg-white dark:bg-gray-800">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
              <div>
                <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white">
                  Conexiones del Cliente
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  <span className="font-semibold">{conexionesCliente.razon_social}</span> ({conexionesCliente.ruc})
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleOpenCreateConexion}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 flex items-center justify-center gap-2 disabled:opacity-50"
                  disabled={isLoadingApps || isLoadingConexiones}
                >
                  <Plus className="h-5 w-5" />
                  Agregar Conexión
                </button>
                <button
                  onClick={handleCloseConexiones}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                >
                  Cerrar
                </button>
              </div>
            </div>

            {(isLoadingConexiones || isLoadingApps) && (
              <div className="flex justify-center items-center py-10">
                <Loader className="animate-spin h-8 w-8 text-indigo-600" />
                <p className="ml-3 text-gray-500 dark:text-gray-400">
                  {isLoadingApps ? 'Cargando aplicaciones...' : 'Cargando conexiones...'}
                </p>
              </div>
            )}

            {!isLoadingConexiones && !isLoadingApps && (
              <div className="overflow-x-auto shadow-md rounded-lg border border-gray-200 dark:border-gray-700">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-800">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        NOMBRE
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        APLICACIÓN
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        ENTORNO
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        BASE URL
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        PRINCIPAL
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        ACTIVO
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        ACCIONES
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                    {conexiones.length > 0 ? (
                      conexiones.map((con) => {
                        const conId = getConexionId(con);
                        return (
                          <tr key={conId} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                              {con.nombre}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                              {con.aplicacion_nombre || appNameById.get(con.aplicacion_id) || `#${con.aplicacion_id}`}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                              {entornoOptions.find((o) => o.value === con.entorno)?.label || con.entorno}
                            </td>
                            <td
                              className="px-6 py-4 text-sm text-gray-500 dark:text-gray-300 max-w-md truncate"
                              title={con.base_url}
                            >
                              {con.base_url}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                              <span
                                className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                  con.es_principal
                                    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                    : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                                }`}
                              >
                                {con.es_principal ? 'Sí' : 'No'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                              <span
                                className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                  con.es_activo
                                    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                    : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                }`}
                              >
                                {con.es_activo ? 'Sí' : 'No'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium space-x-2">
                              <button
                                onClick={() => handleOpenEditConexion(con)}
                                className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                                title="Editar Conexión"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeactivateConexion(con)}
                                className={`p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 ${
                                  !con.es_activo
                                    ? 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
                                    : 'text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300'
                                }`}
                                title={con.es_activo ? 'Desactivar Conexión' : 'Conexión ya inactiva'}
                                disabled={!con.es_activo}
                              >
                                <EyeOff className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={7} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
                          No hay conexiones para mostrar.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Modal Crear/Editar Conexión (anidado) */}
            {isConexionModalOpen && (
              <div className="fixed inset-0 bg-gray-900 bg-opacity-50 overflow-y-auto h-full w-full z-[60] flex items-center justify-center px-4">
                <div className="relative mx-auto p-6 border w-full max-w-md shadow-lg rounded-md bg-white dark:bg-gray-800">
                  <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white mb-4">
                    {conexionModalMode === 'create' ? 'Agregar Conexión' : 'Editar Conexión'}
                  </h3>
                  <form onSubmit={handleSubmitConexion} noValidate>
                    <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                      <div>
                        <label htmlFor="conexion_nombre" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                          Nombre <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          id="conexion_nombre"
                          name="nombre"
                          value={conexionForm.nombre}
                          onChange={handleConexionFormChange}
                          className={`mt-1 block w-full px-3 py-2 border ${
                            conexionFormErrors.nombre
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                              : 'border-gray-300 dark:border-gray-600 focus:border-indigo-500 focus:ring-indigo-500'
                          } rounded-md shadow-sm focus:outline-none sm:text-sm dark:bg-gray-700 dark:text-white`}
                          disabled={isSubmittingConexion}
                          required
                        />
                        {conexionFormErrors.nombre && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">{conexionFormErrors.nombre}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="conexion_aplicacion" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                          Aplicación <span className="text-red-500">*</span>
                        </label>
                        <select
                          id="conexion_aplicacion"
                          name="aplicacion_id"
                          value={conexionForm.aplicacion_id ? String(conexionForm.aplicacion_id) : ''}
                          onChange={handleConexionFormChange}
                          className={`mt-1 block w-full px-3 py-2 border ${
                            conexionFormErrors.aplicacion_id
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                              : 'border-gray-300 dark:border-gray-600 focus:border-indigo-500 focus:ring-indigo-500'
                          } bg-white dark:bg-gray-700 dark:text-white rounded-md shadow-sm focus:outline-none sm:text-sm`}
                          disabled={isSubmittingConexion || isLoadingApps}
                          required
                        >
                          <option value="" disabled>
                            {isLoadingApps ? 'Cargando...' : 'Seleccione una aplicación'}
                          </option>
                          {apps.map((a) => {
                            const id = (a.aplicacion_id ?? a.id ?? 0) as number;
                            return (
                              <option key={id} value={id}>
                                {a.nombre} ({a.codigo})
                              </option>
                            );
                          })}
                        </select>
                        {conexionFormErrors.aplicacion_id && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">{conexionFormErrors.aplicacion_id}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="conexion_entorno" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                          Entorno
                        </label>
                        <select
                          id="conexion_entorno"
                          name="entorno"
                          value={conexionForm.entorno}
                          onChange={handleConexionFormChange}
                          className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 dark:text-white rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                          disabled={isSubmittingConexion}
                        >
                          {entornoOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="conexion_base_url" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                          Base URL <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          id="conexion_base_url"
                          name="base_url"
                          value={conexionForm.base_url}
                          onChange={handleConexionFormChange}
                          className={`mt-1 block w-full px-3 py-2 border ${
                            conexionFormErrors.base_url
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                              : 'border-gray-300 dark:border-gray-600 focus:border-indigo-500 focus:ring-indigo-500'
                          } rounded-md shadow-sm focus:outline-none sm:text-sm dark:bg-gray-700 dark:text-white`}
                          disabled={isSubmittingConexion}
                          required
                        />
                        {conexionFormErrors.base_url && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">{conexionFormErrors.base_url}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="conexion_descripcion" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                          Descripción
                        </label>
                        <input
                          type="text"
                          id="conexion_descripcion"
                          name="descripcion"
                          value={conexionForm.descripcion || ''}
                          onChange={handleConexionFormChange}
                          className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:text-white"
                          disabled={isSubmittingConexion}
                        />
                      </div>

                      <div className="flex items-center">
                        <input
                          id="conexion_es_principal"
                          name="es_principal"
                          type="checkbox"
                          checked={!!conexionForm.es_principal}
                          onChange={handleConexionFormChange}
                          className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:focus:ring-indigo-600 dark:ring-offset-gray-800"
                          disabled={isSubmittingConexion}
                        />
                        <label htmlFor="conexion_es_principal" className="ml-2 block text-sm text-gray-900 dark:text-gray-300">
                          Es Principal
                        </label>
                      </div>

                      <div className="flex items-center">
                        <input
                          id="conexion_es_activo"
                          name="es_activo"
                          type="checkbox"
                          checked={!!conexionForm.es_activo}
                          onChange={handleConexionFormChange}
                          className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:focus:ring-indigo-600 dark:ring-offset-gray-800"
                          disabled={isSubmittingConexion}
                        />
                        <label htmlFor="conexion_es_activo" className="ml-2 block text-sm text-gray-900 dark:text-gray-300">
                          Activo
                        </label>
                      </div>
                    </div>

                    <div className="mt-6 flex justify-end space-x-3">
                      <button
                        type="button"
                        onClick={handleCloseConexionModal}
                        disabled={isSubmittingConexion}
                        className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmittingConexion || isLoadingApps}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 flex items-center justify-center"
                      >
                        {isSubmittingConexion && <Loader className="animate-spin h-4 w-4 mr-2" />}
                        {isSubmittingConexion ? 'Guardando...' : 'Guardar'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientesManagementPage;

