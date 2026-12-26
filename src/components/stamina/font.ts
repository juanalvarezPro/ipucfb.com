import { Archivo } from "next/font/google";

/** Letra de los títulos STAMINA. Pon `archivo.variable` en el contenedor y usa `st-title`. */
export const archivo = Archivo({
  subsets: ["latin"],
  style: "italic",
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});
