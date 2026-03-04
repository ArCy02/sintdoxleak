const axios = require("axios");

/**
 * LeakOSINT API request
 * @param {Object} options
 * @param {string} options.token
 * @param {string} options.query
 * @param {number} options.limit
 * @param {string} options.lang
 */
async function leakOSINT({ token, query, limit = 100, lang = "en" }) {
  try {
    const response = await axios.post(
      "https://leakosintapi.com/",
      {
        token: token,
        request: query,
        limit: limit,
        lang: lang,
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 15000,
      },
    );

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(JSON.stringify(error.response.data));
    }
    throw new Error(error.message);
  }
}

module.exports = leakOSINT;
