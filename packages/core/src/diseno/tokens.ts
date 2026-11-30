export const tokens = {
  colors: {
    sumi: "#242424",    // negro tinta: texto y fondos oscuros
    washi: "#F4F0E8",   // blanco papel: fondo principal
    stone: "#D7D0C5",   // gris piedra: fondos secundarios
    shu: "#B83A32",     // bermellón: acento (sello hanko, errores)
    indigo: "#343F59",  // índigo: acento secundario
    muted: "#77736D",   // texto atenuado
    border: "#D9D3C8",  // bordes finos
    success: "#4A7C59"  // verde para confirmaciones
  },

  fonts: {
    display: "Shippori Mincho",
    body: "Inter",
    japanese: "Noto Sans JP"
  },

  radius: {
    brand: 4
  }
} as const;