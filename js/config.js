// Conexión con Supabase para las estadísticas (Project Settings → API).
// Solo va la clave pública ("publishable" o "anon"). NUNCA pongas aquí la clave secreta (service_role).
// Si se dejan vacíos, todo funciona en "modo de prueba": las visitas se guardan solo en este navegador.
window.INITOR_CONFIG = {
  supabase: {
    url: '',
    clave: ''
  }
};
