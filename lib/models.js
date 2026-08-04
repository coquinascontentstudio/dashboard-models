// Configuración de los dos modelos IA.
// Todos los valores sensibles (tokens) se leen de variables de entorno
// configuradas en Vercel — nunca se escriben aquí directamente.

export const MODELS = [
  {
    id: "amara",
    name: "Amara Sloan",
    facebookPageId: "1270580646138076",
    facebookPageToken: process.env.META_TOKEN_AMARA,
    instagramBusinessId: "17841442055847993",
  },
  {
    id: "chloe",
    name: "Chloe Carter",
    facebookPageId: "1137464049461244",
    facebookPageToken: process.env.META_TOKEN_CHLOE,
    instagramBusinessId: "17841478697044365",
  },
];
