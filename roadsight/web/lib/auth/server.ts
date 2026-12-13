import 'server-only';

/** Adresse du backend, joignable côté serveur uniquement (jamais exposée au navigateur). */
export const API_INTERNAL_URL = process.env.API_INTERNAL_URL || 'http://localhost:8000';
