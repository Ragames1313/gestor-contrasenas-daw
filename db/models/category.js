'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Category extends Model {
    static associate(models) {
      // Las relaciones se configuran en db/models/index.js
    }
  }

  Category.init({
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    icon: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: '🔐'
    }
  }, {
    sequelize,
    modelName: 'Category'
  });

  return Category;
};