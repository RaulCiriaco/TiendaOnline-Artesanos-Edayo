# ============================================
# DOCKERFILE PARA DESPLIEGUE EN RENDER
# ============================================

# Usar imagen oficial de PHP con Apache
FROM php:8.3-apache

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# ============================================
# INSTALAR EXTENSIONES DE PHP
# ============================================
RUN apt-get update \
	&& apt-get install -y --no-install-recommends libcurl4-openssl-dev unzip \
	&& docker-php-ext-install pdo_mysql mysqli curl \
	&& rm -rf /var/lib/apt/lists/*

# Habilitar mod_rewrite para URLs amigables
RUN a2enmod rewrite headers
RUN groupadd --gid 1000 render-secrets && usermod -a -G render-secrets www-data

# ============================================
# CONFIGURAR APACHE
# ============================================
# Configurar ServerName para evitar warning
RUN echo "ServerName localhost" >> /etc/apache2/apache2.conf

# Configurar el archivo de configuración de Apache para permitir .htaccess
RUN sed -i '/<Directory \/var\/www\/>/,/<\/Directory>/ s/AllowOverride None/AllowOverride All/' /etc/apache2/apache2.conf

# ============================================
# COPIAR ARCHIVOS DEL PROYECTO
# ============================================
COPY . /var/www/html/

RUN composer install --no-dev --optimize-autoloader --no-interaction

# ============================================
# CONFIGURAR PERMISOS
# ============================================
RUN chown -R www-data:www-data /var/www/html
RUN chmod -R 755 /var/www/html

# ============================================
# PUERTO DE EXPOSICIÓN
# ============================================
EXPOSE 80

# ============================================
# COMANDO DE INICIO
# ============================================
CMD ["apache2-foreground"]