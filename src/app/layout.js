import './globals.css'

export const metadata = {
  title: 'Inventarios TF',
  description: 'Sistema de inventarios y ventas',
}

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  )
}