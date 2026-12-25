require('../config/config');
module.exports = process.env.HMS_DATABASE === 'mysql'
  ? require('./mysqlLocalDb')
  : require('./postgresDb');
