const axios = require("axios");

async function TNKB(no) {
  try {
    const { data } = await axios.get(
      `https://api.itsrose.art/v1/tnkb?apikey=itsroseart&query=${no}`,
    );
    return data.data[0];
  } catch (error) {
    return error;
  }
}

module.exports = { TNKB };
