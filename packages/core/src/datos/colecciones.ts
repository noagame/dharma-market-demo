export type Collection = {
  id: string;
  number: string;
  name: string;
  japaneseTitle: string;
  translation: string;
  story: string;
  activity: string;
  productIds: string[];
};

export const collections: Collection[] = [
  {
    id: "movement",
    number: "01",
    name: "Movement",
    japaneseTitle: "動",
    translation: "Movimiento",
    story:
      "Cada movimiento es una oportunidad para avanzar. Una colección pensada para acompañar la disciplina diaria.",
    activity: "Entrenamiento",
    productIds: ["DH001", "DH002", "DH005", "DH007", "DH009"]
  },
  {
    id: "the-path",
    number: "02",
    name: "The Path",
    japaneseTitle: "道",
    translation: "Camino",
    story:
      "El camino importa tanto como el destino. Prendas para quienes encuentran inspiración en explorar.",
    activity: "Outdoor",
    productIds: ["DH004", "DH008", "DH011", "DH013", "DH014"]
  },
  {
    id: "the-city",
    number: "03",
    name: "Urban Balance",
    japaneseTitle: "調和",
    translation: "Armonía",
    story:
      "La actividad física forma parte de la vida cotidiana. Una colección que conecta movimiento y ciudad.",
    activity: "Urbano",
    productIds: ["DH009", "DH010", "DH015", "DH017", "DH023"]
  }
];
