
const API_URL = "https://zyflixmobileapi.vercel.app/api/v1";

export async function getEpisode(animeId = 21) {
  const url = `${API_URL}/proxyEpisodes?id=${animeId}&chunk1`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`);
  }

  const result = await response.json();

  if (!result.success || !result.data) {
    throw new Error("Invalid anime API response");
  }

  return result.data;
}