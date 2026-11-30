
export type SeedInteraction = {
  productId: string;
  weight: number;
};

export type SeedUser = {
  id: string;
  activities: string[];
  interactions: SeedInteraction[];
};

const profiles = [
  ["gym", ["DH001", "DH002", "DH005", "DH007", "DH009"]],
  ["running", ["DH003", "DH007", "DH016", "DH020", "DH024"]],
  ["outdoor", ["DH004", "DH008", "DH011", "DH013", "DH014"]],
  ["urban", ["DH002", "DH009", "DH010", "DH015", "DH023"]],
  ["gym", ["DH001", "DH005", "DH006", "DH016", "DH020"]],
  ["outdoor", ["DH004", "DH011", "DH013", "DH018", "DH022"]],
  ["running", ["DH003", "DH008", "DH016", "DH020", "DH024"]],
  ["urban", ["DH009", "DH010", "DH015", "DH017", "DH021"]]
] as const;

export const seedUsers: SeedUser[] = Array.from(
  { length: 40 },
  (_, index) => {
    const profile = profiles[index % profiles.length];
    if(!profile) {
      throw new Error(`Perfil semilla no encontrado: ${index}`);
    }

    return {
      id: `seed-user-${String(index + 1).padStart(3, "0")}`,
      activities: [profile[0]],
      interactions: profile[1].map((productId, productIndex) => ({
        productId,
        weight: Math.max(1, 5 - productIndex)
      }))
    };
  }
);
