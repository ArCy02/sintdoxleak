const axios = require("axios");

async function Dukcapil(name) {
  try {
    const { data } = await axios.get(
      `https://api.itsrose.art/v1/leakosint?apikey=itsroseart&query=${name}`,
    );
    if (data.data?.List["Dukcapil"]) {
      return {
        status: true,
        data: data.data?.List["Dukcapil"]?.Data,
      };
    } else {
      return {
        status: false,
        msg: "Data not found.",
      };
    }
  } catch (err) {
    return err;
  }
}

module.exports = { Dukcapil };
