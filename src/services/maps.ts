// Mock para desenvolvimento (sem API key)
// Em produção, usar Google Maps Distance Matrix API
export async function calculateDistance(
  origin: string,
  destination: string
): Promise<{ distance: number; duration: number }> {
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 800 + Math.random() * 700));

  // Generate a pseudo-random but deterministic distance based on input
  const seed =
    (origin.length * 7 + destination.length * 13) % 100;
  const distance = Math.round((1 + (seed / 100) * 14) * 10) / 10; // 1-15 km
  const duration = Math.ceil(distance * 4); // ~4 min per km on bicycle

  return { distance, duration };
}
