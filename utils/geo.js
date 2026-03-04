const axios = require("axios");

async function locationToLatLong(location) {
  const url = "https://nominatim.openstreetmap.org/search";
  const { data } = await axios.get(url, {
    params: {
      q: `${location}, Indonesia`,
      format: "json",
      limit: 1,
    },
    headers: {
      "User-Agent": "w00w00-bot/1.0",
    },
  });

  if (!data.length) return null;

  return {
    lat: parseFloat(data[0].lat),
    lon: parseFloat(data[0].lon),
    display_name: data[0].display_name,
  };
}

module.exports = { locationToLatLong };
