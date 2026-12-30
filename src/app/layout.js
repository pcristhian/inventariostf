import './globals.css'
import NoWheelInput from '@/components/NoWheelInput'

export const metadata = {
  title: 'Inventarios TF',
  description: 'Sistema de inventarios y ventas',
}

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="antialiased">
        <NoWheelInput />
        {children}
      </body>
    </html>
  )
}