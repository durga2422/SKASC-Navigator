const { DatabaseSync } = require('node:sqlite');
module.exports = new DatabaseSync(__dirname + '/navigator.db');
