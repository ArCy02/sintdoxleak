const axios = require("axios");

async function Teacher(nama) {
  try {
    const { data } = await axios.get(
      `https://api.itsrose.art/v1/dataguru?apikey=itsroseart&nama=${nama}`,
    );
    return data.data;
  } catch (err) {
    return err;
  }
}

module.exports = { Teacher };
