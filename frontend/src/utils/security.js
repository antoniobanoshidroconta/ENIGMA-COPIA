/**
 * Utilidades de seguridad para Frontend - Cumplimiento SonarQube
 * Prevención de XSS, validación de inputs, sanitización
 */

/**
 * Escapar HTML para prevenir XSS
 * @param {string} text - Texto a escapar
 * @returns {string} Texto escapado
 */
export const escapeHtml = (text) => {
  if (!text) return '';
  
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
  };
  
  return String(text).replace(/[&<>"'/]/g, (char) => map[char]);
};

/**
 * Sanitizar string para prevenir inyecciones
 * @param {string} input - Input del usuario
 * @param {number} maxLength - Longitud máxima
 * @returns {string} String sanitizado
 */
export const sanitizeString = (input, maxLength = 255) => {
  if (!input) return '';
  
  let sanitized = String(input).trim();
  
  // Limitar longitud
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }
  
  // Eliminar caracteres de control
  sanitized = sanitized.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, '');
  
  // Escape HTML
  sanitized = escapeHtml(sanitized);
  
  return sanitized;
};

/**
 * Validar formato de email
 * @param {string} email - Email a validar
 * @returns {boolean} True si es válido
 */
export const isValidEmail = (email) => {
  if (!email) return false;
  
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email) && email.length <= 254;
};

/**
 * Validar username
 * @param {string} username - Username a validar
 * @returns {object} {isValid, error}
 */
export const validateUsername = (username) => {
  if (!username) {
    return { isValid: false, error: 'El nombre de usuario es requerido' };
  }
  
  const trimmed = username.trim();
  
  if (trimmed.length < 3) {
    return { isValid: false, error: 'El nombre de usuario debe tener al menos 3 caracteres' };
  }
  
  if (trimmed.length > 50) {
    return { isValid: false, error: 'El nombre de usuario no puede exceder 50 caracteres' };
  }
  
  if (!/^[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return { isValid: false, error: 'El nombre de usuario solo puede contener letras, números, puntos y guiones' };
  }
  
  return { isValid: true, error: null };
};

/**
 * Validar fortaleza de contraseña
 * @param {string} password - Contraseña a validar
 * @returns {object} {isValid, error, strength}
 */
export const validatePassword = (password) => {
  if (!password) {
    return { isValid: false, error: 'La contraseña es requerida', strength: 0 };
  }
  
  let strength = 0;
  const errors = [];
  
  // Longitud
  if (password.length < 8) {
    errors.push('Debe tener al menos 8 caracteres');
  } else {
    strength += 20;
  }
  
  // Mayúsculas
  if (/[A-Z]/.test(password)) {
    strength += 20;
  } else {
    errors.push('Debe contener al menos una mayúscula');
  }
  
  // Minúsculas
  if (/[a-z]/.test(password)) {
    strength += 20;
  } else {
    errors.push('Debe contener al menos una minúscula');
  }
  
  // Números
  if (/\d/.test(password)) {
    strength += 20;
  } else {
    errors.push('Debe contener al menos un número');
  }
  
  // Caracteres especiales
  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    strength += 20;
  } else {
    errors.push('Debe contener al menos un carácter especial');
  }
  
  // Contraseñas comunes
  const commonPasswords = ['password', '12345678', 'qwerty', 'admin123'];
  if (commonPasswords.some(common => password.toLowerCase().includes(common))) {
    errors.push('Contraseña demasiado común');
    strength = Math.max(0, strength - 40);
  }
  
  return {
    isValid: errors.length === 0,
    error: errors.length > 0 ? errors.join('. ') : null,
    strength: Math.min(100, strength)
  };
};

/**
 * Sanitizar query de búsqueda
 * @param {string} query - Query a sanitizar
 * @returns {string} Query sanitizado
 */
export const sanitizeSearchQuery = (query) => {
  if (!query) return '';
  
  let sanitized = String(query).trim();
  
  // Limitar longitud
  if (sanitized.length > 200) {
    sanitized = sanitized.substring(0, 200);
  }
  
  // Eliminar caracteres peligrosos
  sanitized = sanitized.replace(/[${}[\]]/g, '');
  
  // Escape HTML
  sanitized = escapeHtml(sanitized);
  
  return sanitized;
};

/**
 * Validar número en rango
 * @param {any} value - Valor a validar
 * @param {number} min - Valor mínimo
 * @param {number} max - Valor máximo
 * @returns {object} {isValid, error, value}
 */
export const validateNumberRange = (value, min = null, max = null) => {
  const num = parseFloat(value);
  
  if (isNaN(num)) {
    return { isValid: false, error: 'Debe ser un número válido', value: null };
  }
  
  if (min !== null && num < min) {
    return { isValid: false, error: `El valor no puede ser menor a ${min}`, value: null };
  }
  
  if (max !== null && num > max) {
    return { isValid: false, error: `El valor no puede ser mayor a ${max}`, value: null };
  }
  
  return { isValid: true, error: null, value: num };
};

/**
 * Generar token seguro (para CSRF, etc)
 * @returns {string} Token seguro
 */
export const generateSecureToken = () => {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
};

/**
 * Detectar posibles intentos de XSS
 * @param {string} input - Input a verificar
 * @returns {boolean} True si parece malicioso
 */
export const detectXSS = (input) => {
  if (!input) return false;
  
  const xssPatterns = [
    /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /<iframe[\s\S]*?>/gi,
    /eval\(/gi,
    /expression\(/gi
  ];
  
  return xssPatterns.some(pattern => pattern.test(input));
};

/**
 * Sanitizar URL para prevenir inyecciones
 * @param {string} url - URL a sanitizar
 * @returns {string} URL sanitizada o null si es peligrosa
 */
export const sanitizeUrl = (url) => {
  if (!url) return null;
  
  const trimmed = url.trim();
  
  // Solo permitir http, https y rutas relativas
  if (trimmed.startsWith('javascript:') || 
      trimmed.startsWith('data:') || 
      trimmed.startsWith('vbscript:')) {
    return null;
  }
  
  // Validar URLs absolutas
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const urlObj = new URL(trimmed);
      return urlObj.href;
    } catch {
      return null;
    }
  }
  
  // URLs relativas están OK
  return trimmed;
};

/**
 * Limpiar objeto de propiedades peligrosas
 * @param {object} obj - Objeto a limpiar
 * @param {array} allowedKeys - Keys permitidas
 * @returns {object} Objeto limpio
 */
export const sanitizeObject = (obj, allowedKeys = null) => {
  if (!obj || typeof obj !== 'object') return {};
  
  const cleaned = {};
  
  for (const [key, value] of Object.entries(obj)) {
    // Si hay whitelist, verificar
    if (allowedKeys && !allowedKeys.includes(key)) {
      continue;
    }
    
    // Sanitizar strings
    if (typeof value === 'string') {
      cleaned[key] = sanitizeString(value);
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      cleaned[key] = value;
    } else if (Array.isArray(value)) {
      cleaned[key] = value.map(item => 
        typeof item === 'string' ? sanitizeString(item) : item
      );
    } else if (value && typeof value === 'object') {
      cleaned[key] = sanitizeObject(value, null);
    }
  }
  
  return cleaned;
};

/**
 * Debounce function para prevenir spam
 * @param {function} func - Función a ejecutar
 * @param {number} wait - Tiempo de espera en ms
 * @returns {function} Función debounced
 */
export const debounce = (func, wait = 300) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};
