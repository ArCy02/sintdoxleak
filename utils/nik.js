const axios = require("axios");

async function NIK(nik) {
  try {
    const { data } = await axios.get(
      `https://api.itsrose.art/v1/ceknik?apikey=itsroseart&nik=${nik}`,
    );
    return data.data;
  } catch (error) {
    return error;
  }
}

module.exports = { NIK };
