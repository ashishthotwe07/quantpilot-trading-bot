import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: { colors: { ink: "#080d18", panel: "#101827", line: "#202c3e", muted: "#8290a5", mint: "#5eead4" }, boxShadow: { glow: "0 0 35px rgba(94,234,212,.10)" } } },
  plugins: []
};
export default config;