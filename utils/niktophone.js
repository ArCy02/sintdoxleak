const axios = require("axios");

async function NikToPhone(nik) {
  try {
    const { data } = await axios.get(
      `https://api.itsrose.art/v1/niktophone?apikey=itsroseart&nik=${nik}`,
    );
    return data.data;
  } catch (error) {
    return error;
  }
}

module.exports = { NikToPhone };
