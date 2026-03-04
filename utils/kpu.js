const axios = require("axios");

async function Kpu(name) {
  try {
    const { data } = await axios.get(
      `https://api.itsrose.art/v1/namakpu?apikey=itsroseart&nama=${name}`,
    );
    return data.data;
  } catch (errror) {
    return error;
  }
}

module.exports = { Kpu };
