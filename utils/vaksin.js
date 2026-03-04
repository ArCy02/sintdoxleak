const axios = require("axios");

async function Vaksin(nama) {
  try {
    const { data } = await axios.get(
      `https://api.itsrose.art/v1/vaksin?apikey=itsroseart&nama=${nama}`,
    );
    return data.data;
  } catch (err) {
    return err;
  }
}

module.exports = { Vaksin };
