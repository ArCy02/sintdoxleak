const axios = require("axios");

async function CPTelkom(no) {
  try {
    const { data } = await axios.get(
      `https://api.itsrose.art/v1/hlr?apikey=itsroseart&msisdn=${no}`,
    );
    return data.data;
  } catch (err) {
    return err;
  }
}

module.exports = { CPTelkom };
