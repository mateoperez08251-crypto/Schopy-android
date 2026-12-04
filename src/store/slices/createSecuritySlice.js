export const createSecuritySlice = (set, get) => ({
  actionTimestamps: {},

  // Validar cuántas veces se ejecuta una acción (ej. 'place_order')
  // maxAttempts: máximo de veces permitidas.
  // windowMs: ventana de tiempo en milisegundos.
  checkRateLimit: (actionName, maxAttempts = 3, windowMs = 60000) => {
    const { actionTimestamps } = get();
    const now = Date.now();
    const timestamps = actionTimestamps[actionName] || [];

    // Limpiar los timestamps viejos que ya pasaron la ventana de tiempo
    const validTimestamps = timestamps.filter(t => now - t < windowMs);

    if (validTimestamps.length >= maxAttempts) {
      // Bloquear
      return false;
    }

    // Registrar nuevo timestamp
    validTimestamps.push(now);
    
    set({
      actionTimestamps: {
        ...actionTimestamps,
        [actionName]: validTimestamps,
      }
    });

    return true; // Permitido
  },
});
