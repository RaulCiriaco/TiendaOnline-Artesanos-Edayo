import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Loader from '../../components/common/Loader';
import Swal from 'sweetalert2';

const ArtisanRegistry = () => {
    const [entries, setEntries] = useState([]);
    const [fullName, setFullName] = useState('');
    const [curp, setCurp] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const fetchEntries = async () => {
        setLoading(true);
        setError('');
        try {
            const { data } = await api.get('/artisans');
            if (!Array.isArray(data)) {
                throw new Error('El servidor devolvió una respuesta inválida al cargar el padrón.');
            }
            setEntries(data);
        } catch (requestError) {
            setError(requestError.response?.data?.error || requestError.message || 'No se pudo cargar el padrón.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEntries();
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSaving(true);
        try {
            await api.post('/artisans', { full_name: fullName.trim(), curp });
            setFullName('');
            setCurp('');
            await fetchEntries();
            Swal.fire('Registro guardado', 'La CURP quedó autorizada para crear una cuenta de artesano.', 'success');
        } catch (requestError) {
            Swal.fire('No se pudo guardar', requestError.response?.data?.error || 'Intenta de nuevo.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (entry) => {
        const confirmation = await Swal.fire({
            title: '¿Quitar del padrón?',
            text: `Se eliminará la autorización de ${entry.full_name}.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Quitar registro',
            cancelButtonText: 'Cancelar'
        });
        if (!confirmation.isConfirmed) return;

        try {
            await api.delete(`/artisans/${entry.id}`);
            await fetchEntries();
            Swal.fire('Registro eliminado', 'La autorización se quitó del padrón.', 'success');
        } catch (requestError) {
            Swal.fire('No se pudo eliminar', requestError.response?.data?.error || 'Intenta de nuevo.', 'error');
        }
    };

    if (loading) return <Loader />;

    return (
        <div className="container page-shell">
            <div className="page-heading">
                <div>
                    <span className="eyebrow">
                        <i className="bi bi-person-vcard"></i> Acceso de artesanos
                    </span>
                    <h1>Padrón de artesanos</h1>
                    <p>Autoriza a las personas que podrán crear una cuenta de artesano.</p>
                </div>
            </div>

            {error && (
                <div className="alert alert-danger d-flex justify-content-between align-items-center gap-3" role="alert">
                    <span>{error}</span>
                    <button className="btn btn-outline-danger btn-sm" type="button" onClick={fetchEntries}>
                        Reintentar
                    </button>
                </div>
            )}

            <div className="card shadow-sm mb-4">
                <div className="card-body p-4">
                    <h2 className="h4 mb-3">Agregar autorización</h2>
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3 align-items-end">
                            <div className="col-md-5">
                                <label className="form-label" htmlFor="artisan-full-name">Nombre completo</label>
                                <input
                                    id="artisan-full-name"
                                    className="form-control"
                                    value={fullName}
                                    onChange={(event) => setFullName(event.target.value)}
                                    maxLength={100}
                                    required
                                />
                            </div>
                            <div className="col-md-5">
                                <label className="form-label" htmlFor="artisan-curp">CURP</label>
                                <input
                                    id="artisan-curp"
                                    className="form-control text-uppercase"
                                    value={curp}
                                    onChange={(event) => setCurp(event.target.value.toUpperCase())}
                                    maxLength={18}
                                    pattern="[A-Z]{4}[0-9]{6}[HM][A-Z]{5}[A-Z0-9][0-9]"
                                    autoComplete="off"
                                    required
                                />
                            </div>
                            <div className="col-md-2">
                                <button className="btn btn-primary w-100" type="submit" disabled={saving}>
                                    {saving ? 'Guardando...' : 'Agregar'}
                                </button>
                            </div>
                        </div>
                    </form>
                    <p className="small text-muted mt-3 mb-0">
                        La CURP se valida por formato y coincidencia con este padrón; no se consulta un servicio gubernamental. Se almacena como una huella protegida y no se muestra después de guardarla. Solo se pueden quitar autorizaciones que aún no se hayan utilizado.
                    </p>
                </div>
            </div>

            <div className="card shadow-sm">
                <div className="card-body p-4">
                    <h2 className="h4 mb-3">Personas autorizadas</h2>
                    {entries.length === 0 ? (
                        <p className="text-muted mb-0">No hay personas en el padrón.</p>
                    ) : (
                        <div className="table-responsive">
                            <table className="table align-middle mb-0">
                                <thead>
                                    <tr>
                                        <th>Nombre completo</th>
                                        <th>Estado</th>
                                        <th>Cuenta</th>
                                        <th>Fecha de registro</th>
                                        <th>Acción</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {entries.map((entry) => (
                                        <tr key={entry.id}>
                                            <td>{entry.full_name}</td>
                                            <td>
                                                <span className={`badge ${entry.claimed_at ? 'bg-success' : 'bg-secondary'}`}>
                                                    {entry.claimed_at ? 'Cuenta creada' : 'Pendiente'}
                                                </span>
                                            </td>
                                            <td>{entry.account_name || '-'}</td>
                                            <td>{new Date(entry.created_at).toLocaleDateString()}</td>
                                            <td>
                                                {!entry.claimed_at && (
                                                    <button
                                                        className="btn btn-sm btn-outline-danger"
                                                        type="button"
                                                        onClick={() => handleDelete(entry)}
                                                    >
                                                        Quitar
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ArtisanRegistry;
