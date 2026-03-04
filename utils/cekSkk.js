const axios = require("axios");

async function cekSkk(name) {
  try {
    const { data } = await axios.get(
      `https://api.itsrose.art/v2/cekskk?apikey=FireFart&input=${name}`,
    );
    return data.data;
  } catch (err) {
    return err;
  }
}

module.exports = { cekSkk };
