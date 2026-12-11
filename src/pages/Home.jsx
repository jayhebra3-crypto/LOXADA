import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import AnimeRow from '../components/AnimeRow'

export default function Home() {
  const [anime, setAnime] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase
      .from('anime')
      .select('*')
      .order('rating', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setAnime(data || [])
        setLoading(false)
      })
  }, [])

  if (loading) {
    return <div className="min-h-screen bg-black text-white flex items-center justify-center">Loading...</div>
  }

  if (error) {
    return <div className="min-h-screen bg-black text-red-500 flex items-center justify-center">Error: {error}</div>
  }

  const hero = anime[0]
  const genres = [...new Set(anime.map((a) => a.genre).filter(Boolean))]

  return (
    <div className="bg-black min-h-screen text-white pb-10">
      {hero && (
        <div
          className="h-[75vh] bg-cover bg-center flex items-end"
          style={{ backgroundImage: `url(${hero.banner_url})` }}
        >
          <div className="w-full px-6 md:px-10 pb-14 bg-gradient-to-t from-black via-black/60 to-transparent pt-32">
            <h1 className="text-4xl md:text-6xl font-extrabold">{hero.title}</h1>
            <p className="max-w-xl mt-3 text-gray-200 line-clamp-3">{hero.description}</p>
            <div className="mt-5 flex gap-3">
              <button className="bg-white text-black font-semibold px-6 py-2 rounded hover:bg-gray-200">
                ▶ Play
              </button>
              <button className="bg-gray-600/70 text-white font-semibold px-6 py-2 rounded hover:bg-gray-600">
                More Info
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="-mt-6 relative">
        <AnimeRow title="Top Rated" items={anime} />
        {genres.map((g) => (
          <AnimeRow key={g} title={g} items={anime.filter((a) => a.genre === g)} />
        ))}
      </div>
    </div>
  )
}