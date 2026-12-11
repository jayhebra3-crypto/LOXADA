import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function Detail() {
  const { id } = useParams()
  const [anime, setAnime] = useState(null)
  const [episodes, setEpisodes] = useState([])
  const [current, setCurrent] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: a } = await supabase.from('anime').select('*').eq('id', id).single()
      const { data: eps } = await supabase
        .from('episodes')
        .select('*')
        .eq('anime_id', id)
        .order('episode_number')
      setAnime(a)
      setEpisodes(eps || [])
      setCurrent(eps?.[0] || null)
      setLoading(false)
    }
    load()
  }, [id])

  if (loading) {
    return <div className="min-h-screen bg-black text-white flex items-center justify-center">Loading...</div>
  }

  if (!anime) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center gap-3">
        <p>Anime not found.</p>
        <Link to="/" className="underline">Back to home</Link>
      </div>
    )
  }

  return (
    <div className="bg-black min-h-screen text-white pt-24 px-6 md:px-10 pb-10">
      <div className="flex flex-col md:flex-row gap-8">
        <img
          src={anime.poster_url}
          alt={anime.title}
          className="w-48 md:w-64 rounded-md self-start bg-neutral-800"
        />
        <div className="flex-1">
          <h1 className="text-3xl md:text-5xl font-extrabold">{anime.title}</h1>
          <p className="text-gray-400 mt-2">
            {anime.year} • {anime.genre} • ⭐ {anime.rating}
          </p>
          <p className="mt-4 max-w-2xl text-gray-200">{anime.description}</p>
          <button className="mt-5 bg-gray-700 hover:bg-gray-600 px-5 py-2 rounded font-semibold">
            + Add to Watchlist
          </button>
        </div>
      </div>

      <div className="mt-10">
        <h2 className="text-xl font-semibold mb-3">Watch</h2>
        {anime.trailer_url && (
  <iframe
    className="w-full max-w-4xl aspect-video rounded-md"
    src={anime.trailer_url}
    title={anime.title}
    allowFullScreen
  />
)}

{current && (
  <video key={current.id} controls className="mt-4 w-full max-w-4xl rounded-md bg-black" src={current.video_url} />
)}

{!anime.trailer_url && !current && (
  <p className="text-gray-400">No video added yet.</p>
)}

        {episodes.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {episodes.map((ep) => (
              <button
                key={ep.id}
                onClick={() => setCurrent(ep)}
                className={`px-4 py-2 rounded ${
                  current?.id === ep.id ? 'bg-red-600' : 'bg-neutral-800 hover:bg-neutral-700'
                }`}
              >
                Ep {ep.episode_number}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}