import "./globals.css";

export const metadata = {
  title: "Dashboard IA Models",
  description: "Estadísticas en vivo de Instagram y Facebook",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
