// Une seule variable bascule toute l'administration entre la démonstration et l'API réelle.
// NEXT_PUBLIC_DATA_SOURCE=api : toutes les requêtes passent par /api/proxy (même origine),
// qui ajoute le jeton JWT stocké dans un cookie httpOnly. Le navigateur ne voit jamais le jeton.
export const IS_MOCK = process.env.NEXT_PUBLIC_DATA_SOURCE !== 'api';
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api/proxy').replace(/\/$/, '');

// L'API n'expose pas encore les métadonnées du modèle. Vides tant qu'elles ne sont pas configurées,
// pour afficher « Non mesuré » plutôt qu'une version inventée.
export const MODEL_VERSION: string | null = process.env.NEXT_PUBLIC_MODEL_VERSION || null;
export const MODEL_VALIDATED_AT: string | null = process.env.NEXT_PUBLIC_MODEL_VALIDATED_AT || null;
