-- Ejecutar una vez en la base de datos existente antes de desplegar la API.
ALTER TABLE users
    MODIFY role ENUM('admin', 'registro_artesanos', 'emprendedor', 'empleador', 'cliente')
    NOT NULL DEFAULT 'cliente';

UPDATE users SET role = 'empleador' WHERE role = 'emprendedor';

ALTER TABLE users
    MODIFY role ENUM('admin', 'registro_artesanos', 'empleador', 'cliente')
    NOT NULL DEFAULT 'cliente';

CREATE TABLE IF NOT EXISTS artisan_registry (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    curp_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
    created_by INT UNSIGNED NULL,
    claimed_user_id INT UNSIGNED NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    claimed_at TIMESTAMP NULL DEFAULT NULL,
    CONSTRAINT fk_artisan_registry_creator
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_artisan_registry_user
        FOREIGN KEY (claimed_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_artisan_registry_claimed (claimed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
