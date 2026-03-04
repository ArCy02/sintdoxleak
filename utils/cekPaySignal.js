const axios = require("axios");

async function cekPaySignal(nama) {
  try {
    const { data } = await axios.get(
      `https://api.itsrose.art/v2/cekpaysignal?apikey=FireFart&nama=${encodeURIComponent(nama)}`,
    );

    return data.data;
  } catch (err) {
    return err;
  }
}

module.exports = { cekPaySignal };
