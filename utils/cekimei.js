const axios = require("axios");

async function cekImei(imei) {
  try {
    const res = await axios.post(
      "https://api.itsrose.art/v2/cekimei",
      { imei },
      { headers: { "x-api-key": "FireFart" } },
    );

    return res.data;
  } catch (err) {
    return { error: err.message };
  }
}

module.exports = { cekImei };
