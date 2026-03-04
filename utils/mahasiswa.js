const axios = require("axios");

async function Search(nama) {
  try {
    const { data } = await axios.get(
      `https://api.itsrose.art/v1/mahasiswa?apikey=itsroseart&nama=${nama}`,
    );
    return data.data;
  } catch (err) {
    return err;
  }
}

module.exports = { Search };
