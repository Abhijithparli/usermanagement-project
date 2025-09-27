// const sessionSecret = 'mysitesessionsecret';

// module.exports = {
//     sessionSecret,
// }



// config/config.js
require('dotenv').config();  // This loads the .env file

module.exports = {
    port: process.env.PORT || 3001,
    mongoUri: process.env.MONGODB_URI,
    sessionSecret: process.env.SESSION_SECRET,
    uploadPath: process.env.UPLOAD_PATH
};  