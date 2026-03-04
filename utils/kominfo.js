const leakOSINT = require("./leakosint");

async function Kominfo(no) {
  try {
    const data = await leakOSINT({
      token: "1830480623:7RGu5evw",
      query: no,
      limit: 100,
      lang: "id",
    });
    if (data?.List["KomInfo Indonesia"]) {
      return {
        status: true,
        data: data?.List["KomInfo Indonesia"]?.Data,
      };
    } else {
      return {
        status: false,
        msg: "Data not found.",
      };
    }
  } catch (error) {
    console.log(error);
    return error;
  }
}

module.exports = { Kominfo };
