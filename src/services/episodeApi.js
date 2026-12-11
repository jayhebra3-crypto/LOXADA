
const API_URL = "https://zyflixmobileapi.vercel.app/api/v1";

export async function getEpisode(animeId = 21) {
  const url = `${API_URL}/proxyEpisodes?id=${animeId}&chunk1`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Failed to fetch episode");
  }

  return await response.json();
}