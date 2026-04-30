import React, { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Edit3, EyeOff, Loader, Plus, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/error.service';
import { createAplicacion, deleteAplicacion, getAplicaciones, updateAplicacion } from '../../services/aplicacion.service';
import type { Aplicacion, AplicacionCreateData, AplicacionUpdateData } from '../../types/aplicacion.types';
import { getAplicacionId } from '../../types/aplicacion.types';

function useDebounce(value: string, delay: number): string {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

type FormErrors = { [key: string]: string | undefined };

const initialForm: AplicacionCreateData = {
  nombre: '',
  codigo: '',
  descripcion: '',
  es_activo: true,
};

const AplicacionesManagementPage: React.FC = () => {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [apps, setApps] = useState<Aplicacion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingApp, setEditingApp] = useState<Aplicacion | null>(null);
  const [form, setForm] = useState<AplicacionCreateData>(initialForm);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchApps = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getAplicaciones();
      setApps(data || []);
    } catch (err) {
      console.error('Error fetching aplicaciones:', err);
      const errorData = getErrorMessage(err);
      setError(errorData.message || 'Ocurrió un error al cargar las aplicaciones.');
      setApps([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    fetchApps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated]);

  const filteredApps = useMemo(() => {
    const term = debouncedSearchTerm.trim().toLowerCase();
    if (!term) return apps;
    return apps.filter((a) => {
      const nombre = (a.nombre || '').toLowerCase();
      const codigo = (a.codigo || '').toLowerCase();
      return nombre.includes(term) || codigo.includes(term);
    });
  }, [apps, debouncedSearchTerm]);

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value);

  const handleOpenCreate = () => {
    setModalMode('create');
    setEditingApp(null);
    setForm(initialForm);
    setFormErrors({});
    setIsModalOpen(true);
  };

  const handleOpenEdit = (app: Aplicacion) => {
    setModalMode('edit');
    setEditingApp(app);
    setForm({
      nombre: app.nombre || '',
      codigo: app.codigo || '',
      descripcion: app.descripcion || '',
      es_activo: app.es_activo,
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (!isSubmitting) setIsModalOpen(false);
  };

  const handleFormChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    const isCheckbox = type === 'checkbox';
    const val = isCheckbox ? (e.target as HTMLInputElement).checked : value;
    setForm((prev) => ({ ...prev, [name]: val }));
    if (formErrors[name]) setFormErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validateForm = (): boolean => {
    const errors: FormErrors = {};
    let valid = true;
    if (!form.nombre.trim()) {
      errors.nombre = 'Nombre requerido.';
      valid = false;
    }
    if (!form.codigo.trim()) {
      errors.codigo = 'Código requerido.';
      valid = false;
    }
    setFormErrors(errors);
    return valid;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      const payload: AplicacionCreateData | AplicacionUpdateData = {
        nombre: form.nombre.trim(),
        codigo: form.codigo.trim(),
        descripcion: form.descripcion?.trim() || null,
        es_activo: form.es_activo,
      };
      if (modalMode === 'create') {
        await createAplicacion(payload as AplicacionCreateData);
        toast.success('Aplicación creada exitosamente.');
        handleCloseModal();
        setSearchTerm('');
        fetchApps();
      } else if (modalMode === 'edit' && editingApp) {
        await updateAplicacion(getAplicacionId(editingApp), payload as AplicacionUpdateData);
        toast.success('Aplicación actualizada exitosamente.');
        handleCloseModal();
        fetchApps();
      }
    } catch (err) {
      console.error('Error saving aplicacion:', err);
      toast.error(getErrorMessage(err).message || 'Error al guardar aplicación.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeactivate = async (app: Aplicacion) => {
    try {
      await deleteAplicacion(getAplicacionId(app));
      toast.success('Aplicación desactivada.');
      fetchApps();
    } catch (err) {
      console.error('Error deactivating aplicacion:', err);
      toast.error(getErrorMessage(err).message || 'Error al desactivar aplicación.');
    }
  };

  return (
    <div className="w-full">
      {/* Barra de Búsqueda y Acciones */}
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="relative w-full sm:w-1/3">
          <input
            type="text"
            placeholder="Buscar por nombre o código..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="pl-10 pr-3 py-2 w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
          />
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
        </div>
        <button
          onClick={handleOpenCreate}
          className="w-full sm:w-auto px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 flex items-center justify-center gap-2"
          disabled={authLoading || !isAuthenticated}
          title={!isAuthenticated ? 'Debe iniciar sesión' : undefined}
        >
          <Plus className="h-5 w-5" />
          Crear Aplicación
        </button>
      </div>

      {/* Indicador de carga */}
      {(isLoading || authLoading) && (
        <div className="flex justify-center items-center py-10">
          <Loader className="animate-spin h-8 w-8 text-indigo-600" />
          <p className="ml-3 text-gray-500 dark:text-gray-400">{authLoading ? 'Verificando sesión...' : 'Cargando aplicaciones...'}</p>
        </div>
      )}

      {/* Error general */}
      {error && !isLoading && !authLoading && (
        <p className="text-center text-red-600 bg-red-100 dark:bg-red-900 dark:text-red-200 p-3 rounded-md">{error}</p>
      )}

      {/* Tabla */}
      {!isLoading && !authLoading && !error && (
        <div className="overflow-x-auto shadow-md rounded-lg border border-gray-200 dark:border-gray-700">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  NOMBRE
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  CÓDIGO
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  DESCRIPCIÓN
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
              {filteredApps.length > 0 ? (
                filteredApps.map((app) => {
                  const id = getAplicacionId(app);
                  return (
                    <tr key={id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">{id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{app.nombre}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{app.codigo}</td>
                      <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-300 max-w-md truncate" title={app.descripcion || ''}>
                        {app.descripcion || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            app.es_activo
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          }`}
                        >
                          {app.es_activo ? 'Sí' : 'No'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium space-x-2">
                        <button
                          onClick={() => handleOpenEdit(app)}
                          className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                          title="Editar Aplicación"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeactivate(app)}
                          className={`p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 ${
                            !app.es_activo
                              ? 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
                              : 'text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300'
                          }`}
                          title={app.es_activo ? 'Desactivar Aplicación' : 'Aplicación ya inactiva'}
                          disabled={!app.es_activo}
                        >
                          <EyeOff className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
                    {searchTerm ? 'No se encontraron aplicaciones que coincidan con la búsqueda.' : 'No hay aplicaciones para mostrar.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Crear/Editar */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75 overflow-y-auto h-full w-full z-50 flex items-center justify-center px-4">
          <div className="relative mx-auto p-6 border w-full max-w-md shadow-lg rounded-md bg-white dark:bg-gray-800">
            <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white mb-4">
              {modalMode === 'create' ? 'Crear Nueva Aplicación' : 'Editar Aplicación'}
            </h3>
            <form onSubmit={handleSubmit} noValidate>
              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                <div>
                  <label htmlFor="nombre" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Nombre <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="nombre"
                    name="nombre"
                    value={form.nombre}
                    onChange={handleFormChange}
                    className={`mt-1 block w-full px-3 py-2 border ${
                      formErrors.nombre
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                        : 'border-gray-300 dark:border-gray-600 focus:border-indigo-500 focus:ring-indigo-500'
                    } rounded-md shadow-sm focus:outline-none sm:text-sm dark:bg-gray-700 dark:text-white`}
                    disabled={isSubmitting}
                    required
                  />
                  {formErrors.nombre && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{formErrors.nombre}</p>}
                </div>

                <div>
                  <label htmlFor="codigo" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Código <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="codigo"
                    name="codigo"
                    value={form.codigo}
                    onChange={handleFormChange}
                    className={`mt-1 block w-full px-3 py-2 border ${
                      formErrors.codigo
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                        : 'border-gray-300 dark:border-gray-600 focus:border-indigo-500 focus:ring-indigo-500'
                    } rounded-md shadow-sm focus:outline-none sm:text-sm dark:bg-gray-700 dark:text-white`}
                    disabled={isSubmitting}
                    required
                  />
                  {formErrors.codigo && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{formErrors.codigo}</p>}
                </div>

                <div>
                  <label htmlFor="descripcion" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Descripción
                  </label>
                  <input
                    type="text"
                    id="descripcion"
                    name="descripcion"
                    value={form.descripcion || ''}
                    onChange={handleFormChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:text-white"
                    disabled={isSubmitting}
                  />
                </div>

                <div className="flex items-center">
                  <input
                    id="es_activo"
                    name="es_activo"
                    type="checkbox"
                    checked={form.es_activo}
                    onChange={handleFormChange}
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:focus:ring-indigo-600 dark:ring-offset-gray-800"
                    disabled={isSubmitting}
                  />
                  <label htmlFor="es_activo" className="ml-2 block text-sm text-gray-900 dark:text-gray-300">
                    Activo
                  </label>
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 flex items-center justify-center"
                >
                  {isSubmitting && <Loader className="animate-spin h-4 w-4 mr-2" />}
                  {isSubmitting ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AplicacionesManagementPage;

