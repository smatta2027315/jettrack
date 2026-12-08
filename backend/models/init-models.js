// Purpose: Initialize Sequelize models and define the relationships between cadets and their records.
var DataTypes = require("sequelize").DataTypes;
var _award = require("./award");
var _cadet = require("./cadet");
var _event = require("./event");
var _fitnessscore = require("./fitnessscore");
var _promotion = require("./promotion");
var _servicehours = require("./servicehours");
var _user = require("./user");

function initModels(sequelize) {
  // Create each model from its table definition using the shared Sequelize connection.
  var award = _award(sequelize, DataTypes);
  var cadet = _cadet(sequelize, DataTypes);
  var event = _event(sequelize, DataTypes);
  var fitnessscore = _fitnessscore(sequelize, DataTypes);
  var promotion = _promotion(sequelize, DataTypes);
  var servicehours = _servicehours(sequelize, DataTypes);
  var user = _user(sequelize, DataTypes);

  // Connect each cadet to their profile owner and related records or events.
  award.belongsTo(cadet, { as: "cadet", foreignKey: "cadetID"});
  cadet.hasMany(award, { as: "awards", foreignKey: "cadetID"});
  fitnessscore.belongsTo(cadet, { as: "cadet", foreignKey: "cadetID"});
  cadet.hasMany(fitnessscore, { as: "fitnessscores", foreignKey: "cadetID"});
  promotion.belongsTo(cadet, { as: "cadet", foreignKey: "cadetID"});
  cadet.hasMany(promotion, { as: "promotions", foreignKey: "cadetID"});
  servicehours.belongsTo(cadet, { as: "cadet", foreignKey: "cadetID"});
  cadet.hasMany(servicehours, { as: "servicehours", foreignKey: "cadetID"});
  servicehours.belongsTo(event, { as: "event", foreignKey: "eventID"});
  event.hasMany(servicehours, { as: "servicehours", foreignKey: "eventID"});
  cadet.belongsTo(user, { as: "user", foreignKey: "userID"});
  user.hasMany(cadet, { as: "cadets", foreignKey: "userID"});

  return {
    award,
    cadet,
    event,
    fitnessscore,
    promotion,
    servicehours,
    user,
  };
}
module.exports = initModels;
module.exports.initModels = initModels;
module.exports.default = initModels;
