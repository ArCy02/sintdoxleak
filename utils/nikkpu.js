const axios = require("axios");

async function NIKKpu(nik) {
  try {
    const { data } = await axios.get(
      `https://api.itsrose.art/v1/nikkpu?apikey=itsroseart&nik=${nik}`,
    );
    return data.data;
  } catch (error) {
    return error;
  }
}

module.exports = { NIKKpu };
