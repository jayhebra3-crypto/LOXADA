import { Link } from 'react-router-dom'

export default function AnimeRow({ title, items }) {
  if (items.length === 0) return null

  return (
    <section className="px-6 md:px-10 py-4">
      <h2 className="text-lg md:text-xl font-semibold text-white mb-3">{title}</h2>
      <div className="flex gap-3 overflow-x-auto pb-3">
        {items.map((a) => (
          <Link
            key={a.id}
            to={`/anime/${a.id}`}
            className="shrink-0 w-36 md:w-44 transition-transform hover:scale-105"
          >
            <img
              src={a.poster_url}
              alt={a.title}
              className="rounded-md w-full aspect-[2/3] object-cover bg-neutral-800"
            />
            <p className="text-white text-sm mt-1 truncate">{a.title}</p>
          </Link>
        ))}
      </div>
    </section>
  )
}