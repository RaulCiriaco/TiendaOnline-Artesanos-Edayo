import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isArtisan, setIsArtisan] = useState(false);
    const [curp, setCurp] = useState('');
    const [curpConsent, setCurpConsent] = useState(false);
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const requiresProductAccess = location.state?.from?.pathname?.startsWith('/product/');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        const result = await register(name, email, password, {
            isArtisan,
            curp: isArtisan ? curp : '',
            curpConsent
        });
        setLoading(false);
        if (result.success) {
            navigate('/login', { state: location.state });
        }
    };

    return (
        <div className="container auth-page">
            <div className="card auth-card shadow-lg">
                <div style={{ width: 50, height: 50, borderRadius: '8px', background: 'var(--artisan-sage)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: '1.5rem', marginBottom: '1rem' }}>
                    <i className="bi bi-people-fill"></i>
                </div>
                <span className="eyebrow">
                    <i className="bi bi-stars"></i> Comunidad Artesanal
                </span>
                <h1 className="mb-2">Crea tu Cuenta</h1>
                <p className="lead">Crea una cuenta para comprar o vender piezas.</p>
                {requiresProductAccess && (
                    <div className="alert alert-info" role="status">
                        Crea tu cuenta e inicia sesión para ver la información de esta pieza.
                    </div>
                )}
                
                <form onSubmit={handleSubmit}>
                    <fieldset className="mb-3">
                        <legend className="form-label">¿Eres artesano?</legend>
                        <div className="form-check">
                            <input
                                className="form-check-input"
                                type="radio"
                                id="artisan-yes"
                                name="artisan"
                                checked={isArtisan}
                                onChange={() => setIsArtisan(true)}
                            />
                            <label className="form-check-label" htmlFor="artisan-yes">Sí</label>
                        </div>
                        <div className="form-check">
                            <input
                                className="form-check-input"
                                type="radio"
                                id="artisan-no"
                                name="artisan"
                                checked={!isArtisan}
                                onChange={() => {
                                    setIsArtisan(false);
                                    setCurpConsent(false);
                                }}
                            />
                            <label className="form-check-label" htmlFor="artisan-no">No, quiero comprar</label>
                        </div>
                    </fieldset>
                    <div className="mb-3">
                        <label className="form-label">Nombre completo</label>
                        <div className="input-group">
                            <span className="input-group-text bg-light border-end-0 text-muted">
                                <i className="bi bi-person"></i>
                            </span>
                            <input
                                type="text"
                                className="form-control border-start-0 ps-0"
                                placeholder="Tu nombre"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    {isArtisan && (
                        <div className="mb-3">
                            <label className="form-label" htmlFor="registration-curp">CURP</label>
                            <input
                                id="registration-curp"
                                type="text"
                                className="form-control text-uppercase"
                                value={curp}
                                onChange={(e) => setCurp(e.target.value.toUpperCase())}
                                maxLength={18}
                                autoComplete="off"
                                required
                            />
                            <small className="text-muted">
                                Si está en el padrón, tu cuenta será de artesano. Si no, se creará como cliente. La CURP se guarda como una huella protegida.
                            </small>
                            <div className="form-check mt-2">
                                <input
                                    className="form-check-input"
                                    type="checkbox"
                                    id="curp-consent"
                                    checked={curpConsent}
                                    onChange={(e) => setCurpConsent(e.target.checked)}
                                    required
                                />
                                <label className="form-check-label" htmlFor="curp-consent">
                                    Acepto el uso de mi CURP para validar mi registro como artesano.
                                </label>
                            </div>
                        </div>
                    )}
                    <div className="mb-3">
                        <label className="form-label">Correo electrónico</label>
                        <div className="input-group">
                            <span className="input-group-text bg-light border-end-0 text-muted">
                                <i className="bi bi-envelope"></i>
                            </span>
                            <input
                                type="email"
                                className="form-control border-start-0 ps-0"
                                placeholder="tu_correo@ejemplo.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    <div className="mb-3">
                        <label className="form-label">Contraseña</label>
                        <div className="input-group">
                            <span className="input-group-text bg-light border-end-0 text-muted">
                                <i className="bi bi-lock"></i>
                            </span>
                            <input
                                type="password"
                                className="form-control border-start-0 ps-0"
                                placeholder="Mínimo 6 caracteres"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    <button type="submit" className="btn btn-primary w-100 py-2 fs-6" disabled={loading}>
                        <i className="bi bi-person-check-fill"></i>
                        {loading ? 'Creando cuenta...' : 'Crear cuenta'}
                    </button>
                </form>
                
                <p className="text-center mt-4 text-muted mb-0 small">
                    ¿Ya tienes cuenta? <Link to="/login" state={location.state} className="fw-bold text-decoration-none" style={{ color: 'var(--artisan-terracotta)' }}>Inicia sesión</Link>
                </p>
            </div>
        </div>
    );
};

export default Register;