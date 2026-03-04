const axios = require("axios");

async function TNKB(query) {
  try {
    const { data } = await axios.get(
      `https://api.itsrose.art/v1/cekesamsat?apikey=itsroseart&query=${query}`,
    );

    return data.data;
  } catch (err) {
    return err;
  }
}

module.exports = { TNKB };
