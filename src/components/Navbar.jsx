import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav
      className={`fixed top-0 left-0 w-full z-50 flex items-center justify-between px-6 md:px-10 py-4 transition-colors duration-300 ${
        scrolled ? 'bg-black' : 'bg-gradient-to-b from-black/90 to-transparent'
      }`}
    >
      <Link to="/" className="text-red-600 text-2xl md:text-3xl font-extrabold tracking-wide">
        LOXADA ANIME
      </Link>
      <div className="flex items-center gap-5 text-sm text-white">
        <Link to="/" className="hover:text-gray-300">Home</Link>
      </div>
    </nav>
  )
}